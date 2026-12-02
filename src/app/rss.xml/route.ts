import { prisma } from "@/lib/prisma";
import { escapeHtml } from "@/lib/validation";

export const revalidate = 600;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ianews.cc").replace(/\/$/, "");

/** Feed RSS das edições publicadas. */
export async function GET() {
  const editions = await prisma.newsletter
    .findMany({
      where: { status: "sent", isPublished: true },
      orderBy: { sentAt: "desc" },
      take: 30,
      include: { news: { orderBy: { position: "asc" }, select: { title: true } } },
    })
    .catch(() => []);

  const items = editions
    .map((edition) => {
      const url = `${SITE}/arquivo/${edition.editionNumber ?? edition.id}`;
      const description = edition.intro?.trim() || edition.news.map((n) => n.title).join(". ");
      return `    <item>
      <title>${escapeHtml(edition.subject)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      ${edition.sentAt ? `<pubDate>${edition.sentAt.toUTCString()}</pubDate>` : ""}
      <description>${escapeHtml(description)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>IA News</title>
    <link>${SITE}</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Notícias sobre IA para quem não tem tempo de acompanhar.</description>
    <language>pt-BR</language>
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
