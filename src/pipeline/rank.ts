import type { PrismaClient } from "@prisma/client";
import type { CallJson } from "./llm";
import { countSources, scoreStory } from "./score";
import { selectStories } from "./select";
import { triage } from "./triage";

const WINDOW_HOURS = 36;
const RETENTION_DAYS = 30;

/** Data de hoje em Brasília, como meia-noite UTC (formato do campo `day`). */
function todayInBrasilia(): Date {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return new Date(`${date}T00:00:00.000Z`);
}

export async function rankDay(prisma: PrismaClient, call: CallJson) {
  const run = await prisma.pipelineRun.create({ data: { stage: "rank" } });

  try {
    const day = todayInBrasilia();
    const now = new Date();

    // Refaz o dia: as histórias antigas somem e os itens voltam a ficar livres
    await prisma.story.deleteMany({ where: { day } });

    const items = await prisma.rawItem.findMany({
      where: { publishedAt: { gte: new Date(now.getTime() - WINDOW_HOURS * 3_600_000) }, storyId: null },
      orderBy: { publishedAt: "desc" },
    });

    const recentNews = await prisma.news.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 7 * 24 * 3_600_000) } },
      select: { originalUrl: true, title: true, newsletterId: true },
    });
    const publishedUrls = new Set(recentNews.map((n) => n.originalUrl));
    // Manchetes das notícias que de fato entraram em edições recentes evitam repetir o mesmo fato com outra URL
    const recentHeadlines = recentNews.filter((n) => n.newsletterId).map((n) => n.title);

    const { stories, usage } = await triage(items, call, recentHeadlines);

    const candidates = [];
    for (const story of stories) {
      const storyItems = story.itemIndexes.map((i) => items[i]);
      const created = await prisma.story.create({
        data: {
          day,
          headline: story.headline,
          category: story.category,
          company: story.company,
          relevance: story.relevance,
          score: scoreStory(story.relevance, storyItems, now),
          sourceCount: countSources(storyItems),
          items: { connect: storyItems.map((item) => ({ id: item.id })) },
        },
      });
      candidates.push({
        id: created.id,
        score: created.score,
        relevance: created.relevance,
        company: created.company,
        local: storyItems.some((i) => i.sourceGroup === "brasil" || i.sourceGroup === "regulacao"),
        published: story.alreadyCovered || storyItems.some((i) => publishedUrls.has(i.url)),
      });
    }

    const selected = selectStories(candidates);
    await prisma.story.updateMany({ where: { id: { in: selected } }, data: { status: "selected" } });

    await prisma.story.deleteMany({
      where: { day: { lt: new Date(day.getTime() - RETENTION_DAYS * 24 * 3_600_000) } },
    });

    await prisma.pipelineRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        itemsIn: items.length,
        itemsOut: stories.length,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        costUsd: usage.costUsd,
      },
    });
    return { items: items.length, stories: stories.length, selected: selected.length, usage };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await prisma.pipelineRun.update({
      where: { id: run.id },
      data: { finishedAt: new Date(), error: message.slice(0, 2000) },
    });
    throw error;
  }
}
