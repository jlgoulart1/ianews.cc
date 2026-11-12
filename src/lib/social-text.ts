interface SocialNews {
  title: string;
  whyItMatters?: string | null;
}

const date = (when: Date) =>
  new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "America/Sao_Paulo" }).format(when);

/** Texto pronto para publicar no LinkedIn. Montado a partir da edição, sem chamada a modelo. */
export function linkedinText(news: SocialNews[], editionUrl: string, when: Date = new Date()): string {
  const items = news
    .map((n, i) => `${i + 1}. ${n.title}${n.whyItMatters?.trim() ? `\n${n.whyItMatters.trim()}` : ""}`)
    .join("\n\n");
  return [
    `As ${news.length} notícias de IA que importam hoje, ${date(when)}:`,
    items,
    `A edição completa, com o que aconteceu em cada uma e o link das fontes:\n${editionUrl}`,
    "Para receber todo dia por email, de graça: ianews.cc",
  ].join("\n\n");
}

/** Texto curto para o canal do WhatsApp (asteriscos viram negrito). */
export function whatsappText(news: SocialNews[], editionUrl: string, when: Date = new Date()): string {
  return [
    `*IA News, ${date(when)}*`,
    news.map((n) => `• ${n.title}`).join("\n"),
    `Leia em poucos minutos:\n${editionUrl}`,
  ].join("\n\n");
}
