import type { PrismaClient, RawItem } from "@prisma/client";
import type { FetchArticle } from "./article";
import { addUsage, NO_USAGE, type CallJson } from "./llm";
import { isAggregated, outletName } from "./score";
import { verifyStory, writeOpening, writeStory, type SourceText, type Written } from "./write";

const MAX_SOURCES = 3;
const MAX_FETCH_ATTEMPTS = 5;

/** Meia-noite de hoje em Brasília, como instante UTC e como data do campo `day`. */
function brasiliaToday() {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return { day: new Date(`${date}T00:00:00.000Z`), start: new Date(`${date}T00:00:00-03:00`) };
}

/** Ordem de leitura: fontes diretas antes do agregador, português antes de inglês, mais recentes antes. */
export function readingOrder(items: RawItem[]): RawItem[] {
  const rank = (item: RawItem) =>
    (isAggregated(item.sourceName) ? 4 : 0) + (item.language === "pt" ? 0 : 2) + (item.sourceGroup === "oficial" ? 0 : 1);
  return [...items].sort((a, b) => rank(a) - rank(b) || b.publishedAt.getTime() - a.publishedAt.getTime());
}

async function gatherSources(items: RawItem[], fetchArticle: FetchArticle) {
  const sources: (SourceText & { item: RawItem })[] = [];
  const seenOutlets = new Set<string>();
  let attempts = 0;

  for (const item of readingOrder(items)) {
    if (sources.length === MAX_SOURCES || attempts === MAX_FETCH_ATTEMPTS) break;
    // Os links do agregador são redirecionamentos que não dão acesso ao texto
    if (isAggregated(item.sourceName) || seenOutlets.has(outletName(item.sourceName))) continue;
    attempts++;
    const text = await fetchArticle(item.url);
    if (!text) continue;
    seenOutlets.add(outletName(item.sourceName));
    sources.push({ name: item.sourceName, url: item.url, text, item });
  }

  if (sources.length > 0) return { sources, read: true };

  // Nenhuma página pôde ser lida: escreve só com as manchetes e avisa o editor
  const fallback = readingOrder(items)
    .slice(0, 8)
    .map((item) => ({
      name: outletName(item.sourceName),
      url: item.url,
      text: [item.title, item.snippet].filter(Boolean).join("\n"),
      item,
    }));
  return { sources: fallback, read: false };
}

export interface DraftResult {
  status: "created" | "exists" | "empty";
  editionId?: string;
  news: number;
  flagged: number;
  costUsd: number;
}

/**
 * Monta o rascunho da edição do dia a partir das histórias selecionadas pela triagem.
 * Nunca agenda nem envia: a edição fica em rascunho para o editor revisar.
 */
export async function draftDay(
  prisma: PrismaClient,
  call: CallJson,
  fetchArticle: FetchArticle
): Promise<DraftResult> {
  const { day, start } = brasiliaToday();

  const existing = await prisma.newsletter.findFirst({
    where: { generated: true, createdAt: { gte: start } },
    select: { id: true },
  });
  if (existing) return { status: "exists", editionId: existing.id, news: 0, flagged: 0, costUsd: 0 };

  const run = await prisma.pipelineRun.create({ data: { stage: "draft" } });
  let usage = NO_USAGE;

  try {
    const stories = await prisma.story.findMany({
      where: { day, status: "selected" },
      orderBy: { score: "desc" },
      include: { items: true },
    });

    const drafted: {
      story: (typeof stories)[number];
      written: Written;
      main: SourceText & { item: RawItem };
      notes: string[];
    }[] = [];
    for (const story of stories) {
      const { sources, read } = await gatherSources(story.items, fetchArticle);
      if (sources.length === 0) continue;

      const written = await writeStory(call, story.headline, sources);
      usage = addUsage(usage, written.usage);
      const main = sources[written.data.sourceIndex];

      // A mesma página não vira notícia duas vezes
      if (await prisma.news.findUnique({ where: { originalUrl: main.url }, select: { id: true } })) continue;

      const checked = await verifyStory(call, written.data, sources);
      usage = addUsage(usage, checked.usage);

      const notes = [
        ...(read ? [] : ["As páginas das fontes não puderam ser lidas; o texto foi escrito só com as manchetes."]),
        ...checked.problems,
      ];
      drafted.push({ story, written: written.data, main, notes });
    }

    if (drafted.length === 0) {
      await prisma.pipelineRun.update({
        where: { id: run.id },
        data: { finishedAt: new Date(), itemsIn: stories.length, error: "Nenhuma notícia pôde ser escrita" },
      });
      return { status: "empty", news: 0, flagged: 0, costUsd: usage.costUsd };
    }

    const opening = await writeOpening(call, drafted.map((d) => d.written));
    usage = addUsage(usage, opening.usage);

    const edition = await prisma.$transaction(async (tx) => {
      const last = await tx.newsletter.findFirst({
        orderBy: { editionNumber: "desc" },
        select: { editionNumber: true },
      });
      const created = await tx.newsletter.create({
        data: {
          editionNumber: (last?.editionNumber ?? 0) + 1,
          subject: opening.subject,
          intro: opening.intro,
          status: "draft",
          generated: true,
          sentAt: null,
          newsCount: drafted.length,
        },
      });
      for (const [position, d] of drafted.entries()) {
        await tx.news.create({
          data: {
            title: d.written.title,
            summary: d.written.summary,
            whyItMatters: d.written.whyItMatters,
            originalUrl: d.main.url,
            source: d.main.item.sourceName.replace(/ \(via .*\)$/, ""),
            publishedAt: d.main.item.publishedAt,
            newsletterId: created.id,
            position,
            storyId: d.story.id,
            reviewNotes: d.notes.length > 0 ? d.notes.map((n) => `• ${n}`).join("\n") : null,
          },
        });
      }
      return created;
    });

    await prisma.pipelineRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        itemsIn: stories.length,
        itemsOut: drafted.length,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        costUsd: usage.costUsd,
      },
    });

    return {
      status: "created",
      editionId: edition.id,
      news: drafted.length,
      flagged: drafted.filter((d) => d.notes.length > 0).length,
      costUsd: usage.costUsd,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await prisma.pipelineRun.update({
      where: { id: run.id },
      data: { finishedAt: new Date(), error: message.slice(0, 2000), costUsd: usage.costUsd },
    });
    throw error;
  }
}
