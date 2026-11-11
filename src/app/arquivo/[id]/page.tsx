import { prisma } from "@/lib/prisma";
import { sanitizeUrl } from "@/lib/validation";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RetroGrid } from "@/components/RetroGrid";
import { getEditionNews } from "@/lib/send-edition";

export const revalidate = 300;

async function getNewsletter(id: string) {
  try {
    // Só edições enviadas e marcadas como públicas aparecem no arquivo
    const newsletter = await prisma.newsletter.findFirst({
      where: { id, status: "sent", isPublished: true },
    });
    return newsletter;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const newsletter = await getNewsletter(id);

  if (!newsletter) {
    return { title: "Edição não encontrada - IA News" };
  }

  return {
    title: `${newsletter.subject} - IA News`,
    description: `Edição da newsletter IA News com ${newsletter.newsCount} notícias.`,
  };
}

export default async function EdicaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const newsletter = await getNewsletter(id);

  if (!newsletter || !newsletter.sentAt) {
    notFound();
  }

  const news = await getEditionNews(newsletter).catch(() => []);

  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(newsletter.sentAt);

  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex flex-col items-center px-6 py-16 relative z-10">
        <div className="max-w-2xl w-full">
          <Link
            href="/arquivo"
            className="inline-block px-5 py-2 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in text-amber-400"
            style={{
              background: 'rgba(255, 176, 0, 0.1)',
              border: '1px solid rgba(255, 176, 0, 0.3)',
            }}
          >
            ← voltar
          </Link>

          <h1
            className="mt-8 text-2xl sm:text-3xl font-bold tracking-tight animate-in text-amber-100"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {newsletter.subject}
          </h1>

          <p className="mt-3 text-sm animate-in delay-1 text-amber-200/50">
            {formattedDate} • {newsletter.newsCount} notícias
          </p>

          <div className="mt-10 space-y-6 animate-in delay-2">
            {news.length > 0 ? (
              news.map((item) => (
                <a
                  key={item.id}
                  href={sanitizeUrl(item.originalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-5 rounded-3xl transition-all duration-200 hover:bg-amber-500/10 hover:scale-[1.02] backdrop-blur-xl"
                  style={{
                    background: 'rgba(255, 176, 0, 0.05)',
                    border: '1px solid rgba(255, 176, 0, 0.2)',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs mb-2 text-amber-200/50">
                    <span className="font-medium text-amber-400">{item.source}</span>
                    {item.category && (
                      <>
                        <span>•</span>
                        <span>{item.category}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-semibold leading-snug text-amber-100">{item.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-amber-200/60">
                    {item.summary}
                  </p>
                  {item.whyItMatters && (
                    <p className="mt-3 text-sm leading-relaxed text-amber-200/80 border-l-2 border-amber-500 pl-3">
                      <span className="font-semibold text-amber-400">O que isso muda para você: </span>
                      {item.whyItMatters}
                    </p>
                  )}
                </a>
              ))
            ) : (
              <p className="text-amber-200/50">
                Nenhuma notícia encontrada para esta edição.
              </p>
            )}
          </div>

          {[
            { emoji: "🔭", title: newsletter.radarTitle || "No Meu Radar", content: newsletter.radarContent },
            { emoji: "💡", title: newsletter.curiosidadeTitle || "Curiosidade", content: newsletter.curiosidadeContent },
          ]
            .filter((section) => section.content?.trim())
            .map((section) => (
              <section key={section.title} className="mt-10 animate-in delay-2">
                <h2 className="text-lg font-bold text-amber-100">
                  {section.emoji} {section.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-amber-200/70">
                  {section.content}
                </p>
              </section>
            ))}

          <p className="mt-12 text-xs animate-in delay-3 text-amber-200/40">
            selecionado e revisado por humanos
          </p>
        </div>
      </main>
    </>
  );
}
