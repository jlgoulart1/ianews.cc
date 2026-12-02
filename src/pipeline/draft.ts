import type { PrismaClient, RawItem } from "@prisma/client";
import type { FetchArticle } from "./article";
import type { ResolveUrl } from "./google-news";
import { normalizeUrl } from "./normalize";
import { addUsage, NO_USAGE, type CallJson, type LlmUsage } from "./llm";
import { isAggregated, outletName } from "./score";
import { MAX_SELECTED, MIN_RELEVANCE } from "./select";
import {
  findLinks,
  verifyStory,
  writeCuriosity,
  writeOpening,
  writeStory,
  type SourceText,
  type Written,
} from "./write";

const MAX_SOURCES = 3;
const MAX_FETCH_ATTEMPTS = 5;
const MAX_RESERVES = 3;
const DRAFT_CONCURRENCY = 3;

/** Executa tarefas assíncronas com concorrência limitada, mantendo a ordem original. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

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

async function gatherSources(items: RawItem[], fetchArticle: FetchArticle, resolveUrl: ResolveUrl) {
  const sources: (SourceText & { item: RawItem })[] = [];
  const seenOutlets = new Set<string>();
  let attempts = 0;

  // readingOrder já põe as fontes diretas antes das que só vieram pelo agregador
  for (const item of readingOrder(items)) {
    if (sources.length === MAX_SOURCES || attempts === MAX_FETCH_ATTEMPTS) break;
    if (seenOutlets.has(outletName(item.sourceName))) continue;
    attempts++;
    // Link do agregador: primeiro descobre o endereço do veículo
    const url = isAggregated(item.sourceName) ? await resolveUrl(item.url) : item.url;
    if (!url) continue;
    const text = await fetchArticle(url);
    if (!text) continue;
    seenOutlets.add(outletName(item.sourceName));
    sources.push({ name: item.sourceName, url: isAggregated(item.sourceName) ? (normalizeUrl(url) ?? url) : url, text, item });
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
  reserves: number;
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
  fetchArticle: FetchArticle,
  resolveUrl: ResolveUrl = async () => null
): Promise<DraftResult> {
  const { day, start } = brasiliaToday();

  const existing = await prisma.newsletter.findFirst({
    where: { generated: true, createdAt: { gte: start } },
    select: { id: true },
  });
  if (existing) return { status: "exists", editionId: existing.id, news: 0, reserves: 0, flagged: 0, costUsd: 0 };

  const run = await prisma.pipelineRun.create({ data: { stage: "draft" } });
  let usage = NO_USAGE;

  try {
    const selected = await prisma.story.findMany({
      where: { day, status: "selected" },
      orderBy: { score: "desc" },
      include: { items: true },
    });
    // Reservas: as melhores candidatas que ficaram de fora. Já saem escritas,
    // para o editor trocar uma notícia no painel sem esperar nova redação.
    const reserveStories = await prisma.story.findMany({
      where: { day, status: "candidate", relevance: { gte: MIN_RELEVANCE } },
      orderBy: { score: "desc" },
      take: MAX_RESERVES,
      include: { items: true },
    });
    const selectedIds = new Set(selected.map((s) => s.id));
    const stories = [...selected, ...reserveStories];

    // Evita chamar o modelo para URLs que já viraram notícia antes
    const allItemUrls = stories.flatMap((s) => s.items.map((i) => i.url));
    const existingRows =
      allItemUrls.length > 0
        ? await prisma.news.findMany({
            where: { originalUrl: { in: allItemUrls } },
            select: { originalUrl: true },
          })
        : [];
    const existingUrls = new Set(existingRows.map((n) => n.originalUrl));

    type DraftedItem = {
      story: (typeof stories)[number];
      written: Written;
      main: SourceText & { item: RawItem };
      notes: string[];
    };

    const outcomes = await mapLimit(stories, DRAFT_CONCURRENCY, async (story) => {
      let itemUsage: LlmUsage = NO_USAGE;
      const freshItems = story.items.filter((item) => !existingUrls.has(item.url));
      if (freshItems.length === 0) return { item: null as DraftedItem | null, usage: itemUsage };

      const { sources: rawSources, read } = await gatherSources(freshItems, fetchArticle, resolveUrl);
      // URLs resolvidas do Google Notícias também precisam ser conferidas contra o banco antes da redação
      const resolvedUrls = rawSources.map((s) => s.url).filter((u) => !existingUrls.has(u));
      const alreadyStored =
        resolvedUrls.length > 0
          ? new Set(
              (
                await prisma.news.findMany({
                  where: { originalUrl: { in: resolvedUrls } },
                  select: { originalUrl: true },
                })
              ).map((n) => n.originalUrl)
            )
          : new Set<string>();
      const sources = rawSources.filter((s) => !existingUrls.has(s.url) && !alreadyStored.has(s.url));
      if (sources.length === 0) return { item: null as DraftedItem | null, usage: itemUsage };

      const written = await writeStory(call, story.headline, sources);
      itemUsage = addUsage(itemUsage, written.usage);
      const main = sources[written.data.sourceIndex];

      const checked = await verifyStory(call, written.data, sources);
      itemUsage = addUsage(itemUsage, checked.usage);

      const notes = [
        ...(read ? [] : ["As páginas das fontes não puderam ser lidas; o texto foi escrito só com as manchetes."]),
        ...checked.problems,
        ...findLinks(`${written.data.title} ${written.data.summary} ${written.data.whyItMatters}`).map(
          (link) => `O texto contém o endereço "${link}". Confira se ele deve mesmo aparecer: pode ter vindo da página lida.`
        ),
      ];
      return { item: { story, written: written.data, main, notes } as DraftedItem, usage: itemUsage };
    });

    const all: DraftedItem[] = [];
    const seenMainUrls = new Set<string>();
    for (const outcome of outcomes) {
      usage = addUsage(usage, outcome.usage);
      if (!outcome.item) continue;
      if (seenMainUrls.has(outcome.item.main.url)) continue;
      seenMainUrls.add(outcome.item.main.url);
      all.push(outcome.item);
    }

    // Se alguma selecionada não pôde ser escrita, promove reservas para manter a edição completa
    const drafted = all.filter((d) => selectedIds.has(d.story.id));
    const reserves = all.filter((d) => !selectedIds.has(d.story.id));
    while (drafted.length < MAX_SELECTED && reserves.length > 0) {
      const promoted = reserves.shift();
      if (promoted) drafted.push(promoted);
    }

    if (drafted.length === 0) {
      await prisma.pipelineRun.update({
        where: { id: run.id },
        data: { finishedAt: new Date(), itemsIn: stories.length, error: "Nenhuma notícia pôde ser escrita" },
      });
      return { status: "empty", news: 0, reserves: 0, flagged: 0, costUsd: usage.costUsd };
    }

    const recentCuriosities = await prisma.newsletter.findMany({
      where: { curiosidadeTitle: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { curiosidadeTitle: true },
    });
    const recentCuriosityTitles = recentCuriosities
      .map((c) => c.curiosidadeTitle)
      .filter((t): t is string => Boolean(t));

    const writtenList = drafted.map((d) => d.written);
    const [opening, curiosity] = await Promise.all([
      writeOpening(call, writtenList),
      writeCuriosity(call, writtenList, recentCuriosityTitles).catch((err) => {
        console.error("Curiosidade automática falhou (edição continua sem ela):", err);
        return null;
      }),
    ]);
    usage = addUsage(usage, opening.usage);
    if (curiosity) usage = addUsage(usage, curiosity.usage);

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
          curiosidadeTitle: curiosity?.title ?? null,
          curiosidadeContent: curiosity?.content ?? null,
          status: "draft",
          generated: true,
          sentAt: null,
          newsCount: drafted.length,
        },
      });
      const fields = (d: (typeof all)[number]) => ({
        title: d.written.title,
        summary: d.written.summary,
        whyItMatters: d.written.whyItMatters,
        originalUrl: d.main.url,
        source: d.main.item.sourceName.replace(/ \(via .*\)$/, ""),
        publishedAt: d.main.item.publishedAt,
        storyId: d.story.id,
        reviewNotes: d.notes.length > 0 ? d.notes.map((n) => `• ${n}`).join("\n") : null,
      });
      for (const [position, d] of drafted.entries()) {
        await tx.news.create({ data: { ...fields(d), newsletterId: created.id, position } });
      }
      // Reservas ficam sem edição e aparecem em "Reservas de hoje" na tela da edição
      for (const d of reserves) {
        await tx.news.create({ data: fields(d) });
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
      reserves: reserves.length,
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
