import { prisma } from "@/lib/prisma";
import { NewsCard } from "@/components/NewsCard";
import { NewsletterForm } from "@/components/NewsletterForm";
import Link from "next/link";

export const revalidate = 300; // Revalidar a cada 5 minutos

async function getLatestNews() {
  try {
    const news = await prisma.news.findMany({
      orderBy: { publishedAt: "desc" },
      take: 20,
    });
    return news;
  } catch {
    return [];
  }
}

export default async function Home() {
  const news = await getLatestNews();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      {/* Hero Section */}
      <section className="mb-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Notícias de IA,{" "}
          <span className="text-zinc-500">resumidas por IA</span>
        </h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
          Acompanhe as principais novidades do mundo da inteligência artificial.
          <br />
          Resumos gerados automaticamente para leitura rápida.
        </p>

        <div className="mt-8 mx-auto max-w-md">
          <p className="mb-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Receba um resumo semanal no seu email:
          </p>
          <NewsletterForm />
        </div>
      </section>

      {/* News Section */}
      <section>
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Últimas Notícias</h2>
          <Link
            href="/arquivo"
            className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            Ver arquivo →
          </Link>
        </div>

        {news.length > 0 ? (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {news.map((item) => (
              <NewsCard key={item.id} news={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-700">
            <p className="text-zinc-500">
              Nenhuma notícia disponível ainda.
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              As notícias serão agregadas automaticamente em breve.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
