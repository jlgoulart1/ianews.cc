import { prisma } from "@/lib/prisma";
import { sanitizeUrl } from "@/lib/validation";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/Page";
import { NewsletterForm } from "@/components/NewsletterForm";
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
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  })
    .format(newsletter.sentAt)
    .replace("-feira", "");

  const sections = [
    { title: newsletter.radarTitle || "No meu radar", content: newsletter.radarContent },
    { title: newsletter.curiosidadeTitle || "Curiosidade", content: newsletter.curiosidadeContent },
  ].filter((section) => section.content?.trim());

  // Mesma estrutura do email: abertura, notícias, seções
  return (
    <Page>
      <article>
        <p className="mt-12 text-sm text-muted">{formattedDate}</p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight text-balance">{newsletter.subject}</h1>
        {newsletter.intro?.trim() && <p className="mt-5 whitespace-pre-line">{newsletter.intro}</p>}

        {news.length === 0 && <p className="mt-8 text-muted">Nenhuma notícia encontrada para esta edição.</p>}

        {news.map((item) => (
          <section key={item.id} className="mt-9">
            <h2 className="text-[21px] font-bold leading-tight text-balance">{item.title}</h2>
            <p className="mt-2">{item.summary}</p>
            {item.whyItMatters && (
              <p className="mt-2.5">
                <strong>Para você:</strong> {item.whyItMatters}
              </p>
            )}
            <p className="mt-2.5 text-[15px]">
              <a href={sanitizeUrl(item.originalUrl)} target="_blank" rel="noopener noreferrer" className="link">
                Ler no {item.source}
              </a>
            </p>
          </section>
        ))}

        {sections.map((section) => (
          <section key={section.title} className="mt-9">
            <h2 className="text-[21px] font-bold leading-tight">{section.title}</h2>
            <p className="mt-2 whitespace-pre-line">{section.content}</p>
          </section>
        ))}
      </article>

      <aside className="mt-14 border-t border-line pt-8">
        <p className="mb-4 font-semibold">Receba a próxima edição no seu email. Grátis.</p>
        <NewsletterForm />
      </aside>
    </Page>
  );
}
