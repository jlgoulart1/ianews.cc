import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata: Metadata = {
  title: "Edições - IA News",
  description: "Edições anteriores do IA News: as notícias de inteligência artificial que importam, em linguagem simples.",
  alternates: { canonical: "/arquivo", types: { "application/rss+xml": "/rss.xml" } },
};

export const revalidate = 60;

async function getNewsletters() {
  try {
    return await prisma.newsletter.findMany({
      where: { status: "sent", isPublished: true },
      orderBy: { sentAt: "desc" },
      take: 60,
    });
  } catch {
    return [];
  }
}

export default async function ArquivoPage() {
  const newsletters = await getNewsletters();
  const formatDate = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });

  return (
    <Page>
      <h1 className="mt-12 text-[28px] font-bold leading-tight">Edições</h1>
      {newsletters.length === 0 ? (
        <p className="mt-6 text-muted">Nenhuma edição publicada ainda.</p>
      ) : (
        <ul className="mt-6 space-y-5">
          {newsletters.map((edition) => (
            <li key={edition.id}>
              <Link href={`/arquivo/${edition.editionNumber ?? edition.id}`} className="link font-semibold">
                {edition.subject}
              </Link>
              {edition.sentAt && (
                <p className="text-sm text-muted">{formatDate.format(edition.sentAt)}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
