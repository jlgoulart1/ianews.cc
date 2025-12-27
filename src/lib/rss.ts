import Parser from "rss-parser";

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent": "IA News Bot/1.0",
  },
});

export interface RSSItem {
  title: string;
  link: string;
  content: string;
  pubDate: Date;
  source: string;
}

export async function fetchRSSFeed(
  url: string,
  sourceName: string
): Promise<RSSItem[]> {
  try {
    const feed = await parser.parseURL(url);

    return feed.items.map((item) => ({
      title: item.title || "Sem título",
      link: item.link || "",
      content:
        item.contentSnippet || item.content || item.description || "",
      pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
      source: sourceName,
    }));
  } catch (error) {
    console.error(`Erro ao buscar RSS de ${sourceName}:`, error);
    return [];
  }
}

export async function fetchAllFeeds(): Promise<RSSItem[]> {
  const { NEWS_SOURCES } = await import("./sources");

  const feedPromises = NEWS_SOURCES.map((source) =>
    fetchRSSFeed(source.url, source.name)
  );

  const results = await Promise.allSettled(feedPromises);

  const allItems: RSSItem[] = [];

  for (const result of results) {
    if (result.status === "fulfilled") {
      allItems.push(...result.value);
    }
  }

  // Ordenar por data de publicação (mais recentes primeiro)
  allItems.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  return allItems;
}
