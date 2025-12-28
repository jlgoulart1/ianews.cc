import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import Link from "next/link";
import { RetroGrid } from "@/components/RetroGrid";

export const metadata: Metadata = {
  title: "Arquivo - IA News",
  description: "Edições anteriores da newsletter IA News.",
};

export const revalidate = 300;

async function getNewsletters() {
  try {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    // Mostrar edições: isPublished = true OU enviadas há mais de 7 dias
    const newsletters = await prisma.newsletter.findMany({
      where: {
        status: "sent",
        OR: [
          { isPublished: true },
          { sentAt: { lte: oneWeekAgo } },
        ],
      },
      orderBy: { editionNumber: "asc" },
      take: 50,
    });

    return newsletters;
  } catch {
    return [];
  }
}

export default async function ArquivoPage() {
  const newsletters = await getNewsletters();

  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex flex-col items-center px-6 py-16 relative z-10">
        <div className="max-w-2xl w-full">
          <Link
            href="/"
            className="inline-block px-5 py-2 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in text-amber-400"
            style={{
              background: 'rgba(255, 176, 0, 0.1)',
              border: '1px solid rgba(255, 176, 0, 0.3)',
            }}
          >
            ← voltar
          </Link>

          <h1
            className="mt-8 text-3xl sm:text-4xl font-bold tracking-tight animate-in text-amber-100"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            EDIÇÕES PASSADAS
          </h1>

          <p className="mt-3 text-lg animate-in delay-1 text-amber-200/60">
            Todas as newsletters enviadas.
          </p>

          <div className="mt-10 animate-in delay-2">
            {newsletters.length > 0 ? (
              <div className="space-y-4">
                {newsletters.map((edition) => (
                  <Link
                    key={edition.id}
                    href={`/arquivo/${edition.id}`}
                    className="block p-5 rounded-3xl transition-all duration-200 hover:bg-amber-500/10 hover:scale-[1.02] backdrop-blur-xl"
                    style={{
                      background: 'rgba(255, 176, 0, 0.05)',
                      border: '1px solid rgba(255, 176, 0, 0.2)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="text-xs font-bold px-2 py-1 rounded-full"
                        style={{
                          background: 'rgba(255, 176, 0, 0.2)',
                          color: '#ffb000',
                        }}
                      >
                        #{edition.editionNumber}
                      </span>
                      <p className="font-medium text-amber-100">{edition.subject}</p>
                    </div>
                    <div className="mt-2 flex gap-3 text-sm text-amber-200/50 ml-10">
                      <span>{edition.newsCount} notícias</span>
                      <span>•</span>
                      {edition.sentAt && (
                        <time>
                          {new Intl.DateTimeFormat("pt-BR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          }).format(new Date(edition.sentAt))}
                        </time>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-amber-200/50">
                Nenhuma edição enviada ainda.
              </p>
            )}
          </div>

          <p className="mt-12 text-xs animate-in delay-3 text-amber-200/40">
            curadoria feita por humanos
          </p>
        </div>
      </main>
    </>
  );
}
