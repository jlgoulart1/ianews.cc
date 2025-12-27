import { prisma } from "@/lib/prisma";
import { NewsCard } from "@/components/NewsCard";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Arquivo - IA News",
  description: "Arquivo de todas as notícias de inteligência artificial.",
};

export const revalidate = 300;

async function getAllNews() {
  try {
    const news = await prisma.news.findMany({
      orderBy: { publishedAt: "desc" },
      take: 100,
    });
    return news;
  } catch {
    return [];
  }
}

async function getNewsletters() {
  try {
    const newsletters = await prisma.newsletter.findMany({
      orderBy: { sentAt: "desc" },
      take: 10,
    });
    return newsletters;
  } catch {
    return [];
  }
}

export default async function ArquivoPage() {
  const [news, newsletters] = await Promise.all([getAllNews(), getNewsletters()]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Arquivo</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Todas as notícias agregadas e edições anteriores da newsletter.
      </p>

      {newsletters.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-6 text-xl font-semibold">Edições da Newsletter</h2>
          <div className="space-y-3">
            {newsletters.map((edition) => (
              <div
                key={edition.id}
                className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div>
                  <p className="font-medium">{edition.subject}</p>
                  <p className="text-sm text-zinc-500">
                    {edition.newsCount} notícias
                  </p>
                </div>
                <time className="text-sm text-zinc-500">
                  {new Intl.DateTimeFormat("pt-BR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }).format(new Date(edition.sentAt))}
                </time>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-6 text-xl font-semibold">Todas as Notícias</h2>
        {news.length > 0 ? (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {news.map((item) => (
              <NewsCard key={item.id} news={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-700">
            <p className="text-zinc-500">Nenhuma notícia no arquivo ainda.</p>
          </div>
        )}
      </section>
    </div>
  );
}
