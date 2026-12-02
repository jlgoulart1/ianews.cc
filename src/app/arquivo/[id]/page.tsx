import { prisma } from "@/lib/prisma";
import { sanitizeUrl } from "@/lib/validation";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { Page } from "@/components/Page";
import { NewsletterForm } from "@/components/NewsletterForm";
import { estimateReadingMinutes } from "@/lib/email-template";
import { getEditionNews } from "@/lib/send-edition";

export const revalidate = 300;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ianews.cc").replace(/\/$/, "");

// O endereço público usa o número da edição (/arquivo/12). O id antigo continua valendo.
const getNewsletter = cache(async (id: string) => {
  try {
    // Só edições enviadas e marcadas como públicas aparecem no arquivo
    return await prisma.newsletter.findFirst({
      where: {
        ...(/^\d{1,6}$/.test(id) ? { editionNumber: Number(id) } : { id }),
        status: "sent",
        isPublished: true,
      },
    });
  } catch {
    return null;
  }
});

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

  const news = await getEditionNews(newsletter).catch(() => []);
  const description = (
    newsletter.intro?.trim() || news.map((n) => n.title).join(". ") || "Edição do IA News."
  ).slice(0, 160);
  const url = `${SITE}/arquivo/${newsletter.editionNumber ?? newsletter.id}`;

  return {
    title: `${newsletter.subject} - IA News`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: newsletter.subject,
      description,
      url,
      type: "article",
      locale: "pt_BR",
      siteName: "IA News",
      publishedTime: newsletter.sentAt?.toISOString(),
    },
    twitter: { card: "summary_large_image", title: newsletter.subject, description },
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
  // Endereço antigo (pelo id) leva ao novo, para os buscadores verem uma página só
  if (newsletter.editionNumber && id !== String(newsletter.editionNumber)) {
    permanentRedirect(`/arquivo/${newsletter.editionNumber}`);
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

  const minutes = estimateReadingMinutes(newsletter, news);
  const canonicalUrl = `${SITE}/arquivo/${newsletter.editionNumber ?? newsletter.id}`;
  const description = (
    newsletter.intro?.trim() || news.map((n) => n.title).join(". ") || "Edição do IA News."
  ).slice(0, 160);
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: newsletter.subject,
    description,
    inLanguage: "pt-BR",
    datePublished: newsletter.sentAt.toISOString(),
    dateModified: newsletter.updatedAt.toISOString(),
    mainEntityOfPage: canonicalUrl,
    publisher: { "@type": "Organization", name: "IA News", url: SITE },
  }).replace(/</g, "\\u003c");

  const renderItem = (item: (typeof news)[number]) => (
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
  );

  // Mesma estrutura do email: abertura, notícias, patrocínio (se houver), ferramenta e seções
  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <article>
        <p className="mt-12 text-sm text-muted">
          {formattedDate} · {minutes} min de leitura
        </p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight text-balance">{newsletter.subject}</h1>
        {newsletter.intro?.trim() && <p className="mt-5 whitespace-pre-line">{newsletter.intro}</p>}

        {news.length === 0 && <p className="mt-8 text-muted">Nenhuma notícia encontrada para esta edição.</p>}

        {news.slice(0, 2).map(renderItem)}

        {newsletter.sponsorName?.trim() && newsletter.sponsorText?.trim() && (
          <section className="mt-9">
            <p className="text-sm text-muted">Publicidade · {newsletter.sponsorName}</p>
            <p className="mt-1.5 whitespace-pre-line">{newsletter.sponsorText}</p>
            {newsletter.sponsorUrl?.trim() && (
              <p className="mt-2.5 text-[15px]">
                <a
                  href={sanitizeUrl(newsletter.sponsorUrl)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="link"
                >
                  Saiba mais
                </a>
              </p>
            )}
          </section>
        )}

        {news.slice(2).map(renderItem)}

        {newsletter.toolName?.trim() && newsletter.toolText?.trim() && (
          <section className="mt-9">
            <h2 className="text-[21px] font-bold leading-tight">Ferramenta da semana: {newsletter.toolName}</h2>
            <p className="mt-2 whitespace-pre-line">{newsletter.toolText}</p>
            {newsletter.toolUrl?.trim() && (
              <p className="mt-2.5 text-[15px]">
                <a
                  href={sanitizeUrl(newsletter.toolUrl)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="link"
                >
                  Conhecer {newsletter.toolName}
                </a>
                {newsletter.toolAffiliate && (
                  <span className="text-muted"> Link de afiliado: o IA News pode receber uma comissão.</span>
                )}
              </p>
            )}
          </section>
        )}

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
