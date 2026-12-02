import { escapeHtml, sanitizeUrl } from "@/lib/validation";

export interface EmailNewsItem {
  title: string;
  originalUrl: string;
  source: string;
  summary: string;
  whyItMatters?: string | null;
  publishedAt: Date;
}

export interface EmailEdition {
  editionNumber: number | null;
  intro?: string | null;
  radarTitle?: string | null;
  radarContent?: string | null;
  curiosidadeTitle?: string | null;
  curiosidadeContent?: string | null;
  toolName?: string | null;
  toolText?: string | null;
  toolUrl?: string | null;
  toolAffiliate?: boolean | null;
  sponsorName?: string | null;
  sponsorText?: string | null;
  sponsorUrl?: string | null;
}

// Modelo "Direto": prioridade total à leitura.
// Fonte do próprio aparelho (nada para baixar), uma coluna, alinhado à esquerda,
// sem caixa alta, numeração, emojis, divisórias ou caixas. Só os links têm cor.
// Suporta modo claro e modo escuro com contraste acessível.
const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const TEXT = "#1a1a1a";
const MUTED = "#6b6b6b";
const LINK = "#0b4fb3";
const P = `margin: 0; font-family: ${FONT}; font-size: 17px; line-height: 1.55; color: ${TEXT};`;
const A = `color: ${LINK}; text-decoration: underline;`;

function paragraphs(text: string, first = "0"): string {
  return escapeHtml(text)
    .split(/\n+/)
    .filter((line) => line.trim().length > 0)
    .map((line, i) => `<p class="email-text" style="${P} margin-top: ${i === 0 ? first : "12px"};">${line}</p>`)
    .join("");
}

function button(label: string, url: string): string {
  return `<a class="email-btn" href="${escapeHtml(url)}" style="display: inline-block; padding: 14px 26px; font-family: ${FONT}; font-size: 17px; font-weight: 600; color: #ffffff; background-color: ${TEXT}; text-decoration: none; border-radius: 8px;">${escapeHtml(label)}</a>`;
}

/** Estima o tempo de leitura da edição em minutos (~200 palavras/min, mínimo 1). */
export function estimateReadingMinutes(edition: EmailEdition, news: EmailNewsItem[]): number {
  const parts = [
    edition.intro,
    edition.radarContent,
    edition.curiosidadeContent,
    edition.toolText,
    edition.sponsorText,
    ...news.flatMap((n) => [n.title, n.summary, n.whyItMatters]),
  ];
  const words = parts
    .filter((p): p is string => Boolean(p && p.trim()))
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * Força a aparência do modo escuro na pré-visualização do painel,
 * independente do tema do sistema operacional do editor.
 */
export function applyDarkPreview(html: string): string {
  const darkOverride = `<style>
    body, .email-bg { background-color: #121212 !important; }
    .email-text { color: #ededed !important; }
    .email-muted { color: #a3a3a3 !important; }
    .email-link { color: #7cb3ff !important; }
    .email-btn { background-color: #ededed !important; color: #121212 !important; }
  </style></head>`;
  return html.replace("</head>", darkOverride);
}

/**
 * Moldura comum de todos os emails.
 * `preheader` é o texto que aparece ao lado do assunto na caixa de entrada.
 */
function layout(params: { date?: string; preheader: string; body: string; footer: string }): string {
  return `<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
  <title>IA News</title>
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    body, table, td, p, a, h2 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse; }
    @media only screen and (max-width: 620px) {
      .email-content { padding: 24px 20px 32px 20px !important; }
    }
    @media (prefers-color-scheme: dark) {
      body, .email-bg { background-color: #121212 !important; }
      .email-text { color: #ededed !important; }
      .email-muted { color: #a3a3a3 !important; }
      .email-link { color: #7cb3ff !important; }
      .email-btn { background-color: #ededed !important; color: #121212 !important; }
    }
    [data-ogsb] .email-bg { background-color: #121212 !important; }
    [data-ogsc] .email-text { color: #ededed !important; }
    [data-ogsc] .email-muted { color: #a3a3a3 !important; }
    [data-ogsc] .email-link { color: #7cb3ff !important; }
    [data-ogsc] .email-btn { background-color: #ededed !important; color: #121212 !important; }
  </style>
</head>
<body class="email-bg" style="margin: 0; padding: 0; width: 100%; background-color: #ffffff;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${escapeHtml(params.preheader)}</div>
  <table class="email-bg" role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff;">
    <tr>
      <td align="center" style="padding: 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%;">
          <tr>
            <td class="email-content" style="padding: 32px 24px 40px 24px; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td class="email-text" style="font-family: ${FONT}; font-size: 16px; font-weight: 700; color: ${TEXT};">IA News</td>
                  <td class="email-muted" align="right" style="font-family: ${FONT}; font-size: 14px; color: ${MUTED};">${escapeHtml(params.date ?? "")}</td>
                </tr>
              </table>
              ${params.body}
              <p class="email-muted" style="${P} font-size: 14px; color: ${MUTED}; margin-top: 44px;">${params.footer}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderNewsItem(item: EmailNewsItem): string {
  const url = escapeHtml(sanitizeUrl(item.originalUrl));
  const why = item.whyItMatters?.trim()
    ? `<p class="email-text" style="${P} margin-top: 10px;"><strong>Para você:</strong> ${escapeHtml(item.whyItMatters)}</p>`
    : "";
  return `
    <h2 class="email-text" style="margin: 34px 0 8px 0; font-family: ${FONT}; font-size: 21px; line-height: 1.25; font-weight: 700; color: ${TEXT};">${escapeHtml(item.title)}</h2>
    <p class="email-text" style="${P}">${escapeHtml(item.summary)}</p>
    ${why}
    <p class="email-text" style="${P} font-size: 15px; margin-top: 10px;"><a class="email-link" href="${url}" style="${A}">Ler no ${escapeHtml(item.source)}</a></p>`;
}

function renderSection(title: string, content?: string | null): string {
  if (!content || !content.trim()) return "";
  return `
    <h2 class="email-text" style="margin: 34px 0 8px 0; font-family: ${FONT}; font-size: 21px; line-height: 1.25; font-weight: 700; color: ${TEXT};">${escapeHtml(title)}</h2>
    ${paragraphs(content)}`;
}

/** Ferramenta da semana. Link de afiliado é sempre sinalizado. */
function renderTool(edition: EmailEdition): string {
  if (!edition.toolName?.trim() || !edition.toolText?.trim()) return "";
  const url = edition.toolUrl?.trim() ? escapeHtml(sanitizeUrl(edition.toolUrl)) : "";
  const note = edition.toolAffiliate
    ? ` <span class="email-muted" style="color: ${MUTED};">Link de afiliado: se você assinar, o IA News pode receber uma comissão.</span>`
    : "";
  return `
    <h2 class="email-text" style="margin: 34px 0 8px 0; font-family: ${FONT}; font-size: 21px; line-height: 1.25; font-weight: 700; color: ${TEXT};">Ferramenta da semana: ${escapeHtml(edition.toolName)}</h2>
    ${paragraphs(edition.toolText)}
    ${url ? `<p class="email-text" style="${P} font-size: 15px; margin-top: 10px;"><a class="email-link" href="${url}" style="${A}">Conhecer ${escapeHtml(edition.toolName)}</a>${note}</p>` : ""}`;
}

/** Patrocínio: bloco marcado como publicidade, separado do conteúdo editorial. */
function renderSponsor(edition: EmailEdition): string {
  if (!edition.sponsorName?.trim() || !edition.sponsorText?.trim()) return "";
  const url = edition.sponsorUrl?.trim() ? escapeHtml(sanitizeUrl(edition.sponsorUrl)) : "";
  return `
    <p class="email-muted" style="${P} font-size: 14px; color: ${MUTED}; margin-top: 34px;">Publicidade · ${escapeHtml(edition.sponsorName)}</p>
    ${paragraphs(edition.sponsorText, "6px")}
    ${url ? `<p class="email-text" style="${P} font-size: 15px; margin-top: 10px;"><a class="email-link" href="${url}" style="${A}">Saiba mais</a></p>` : ""}`;
}

function formatEditionDate(date?: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Sao_Paulo",
  })
    .format(date ?? new Date())
    .replace("-feira", "");
}

function webArchiveUrl(edition: EmailEdition, siteUrl?: string): string | null {
  if (!siteUrl || !edition.editionNumber) return null;
  return `${siteUrl.replace(/\/$/, "")}/arquivo/${edition.editionNumber}`;
}

/**
 * Email da edição diária. Único renderizador: usado no envio real,
 * no envio de teste e na pré-visualização do painel.
 */
export function renderEditionEmail(params: {
  edition: EmailEdition;
  news: EmailNewsItem[];
  unsubscribeUrl: string;
  siteUrl?: string;
  date?: Date;
  /** Link pessoal de indicação do assinante */
  referralUrl?: string;
}): string {
  const { edition, news, unsubscribeUrl } = params;
  const minutes = estimateReadingMinutes(edition, news);
  const date = `${formatEditionDate(params.date)} · ${minutes} min`;
  const webUrl = webArchiveUrl(edition, params.siteUrl);

  const body = `
    ${edition.intro?.trim() ? paragraphs(edition.intro, "22px") : ""}
    ${news.slice(0, 2).map(renderNewsItem).join("")}
    ${renderSponsor(edition)}
    ${news.slice(2).map(renderNewsItem).join("")}
    ${renderTool(edition)}
    ${renderSection(edition.radarTitle || "No meu radar", edition.radarContent)}
    ${renderSection(edition.curiosidadeTitle || "Curiosidade", edition.curiosidadeContent)}`;

  const footerLinks = [
    webUrl
      ? `<a class="email-muted" href="${escapeHtml(webUrl)}" style="color: ${MUTED}; text-decoration: underline;">Ler no site</a>`
      : null,
    `<a class="email-muted" href="${escapeHtml(unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Cancelar inscrição</a>`,
  ]
    .filter(Boolean)
    .join(" · ");

  return layout({
    date,
    preheader: news.map((n) => n.title).join(" · ").slice(0, 140),
    body,
    footer: `${params.referralUrl ? `Conhece alguém que gostaria de receber? Envie o seu link: <a class="email-muted" href="${escapeHtml(params.referralUrl)}" style="color: ${MUTED}; text-decoration: underline;">${escapeHtml(params.referralUrl.replace(/^https?:\/\//, ""))}</a><br><br>` : ""}Selecionado e revisado por humanos, com ajuda de IA. Você assinou em ianews.cc. ${footerLinks}`,
  });
}

/** Versão em texto puro da edição diária (melhora entregabilidade e acessibilidade). */
export function renderEditionText(params: {
  edition: EmailEdition;
  news: EmailNewsItem[];
  unsubscribeUrl: string;
  siteUrl?: string;
  date?: Date;
  referralUrl?: string;
}): string {
  const { edition, news, unsubscribeUrl } = params;
  const minutes = estimateReadingMinutes(edition, news);
  const lines: string[] = [`IA News — ${formatEditionDate(params.date)} (${minutes} min)`];

  if (edition.intro?.trim()) lines.push("", edition.intro.trim());

  const formatNews = (item: EmailNewsItem) => {
    const block = [item.title, item.summary];
    if (item.whyItMatters?.trim()) block.push(`Para você: ${item.whyItMatters.trim()}`);
    block.push(`Ler no ${item.source}: ${sanitizeUrl(item.originalUrl)}`);
    return block.join("\n");
  };

  for (const item of news.slice(0, 2)) lines.push("", formatNews(item));

  if (edition.sponsorName?.trim() && edition.sponsorText?.trim()) {
    const sponsor = [`Publicidade · ${edition.sponsorName.trim()}`, edition.sponsorText.trim()];
    if (edition.sponsorUrl?.trim()) sponsor.push(`Saiba mais: ${sanitizeUrl(edition.sponsorUrl)}`);
    lines.push("", sponsor.join("\n"));
  }

  for (const item of news.slice(2)) lines.push("", formatNews(item));

  if (edition.toolName?.trim() && edition.toolText?.trim()) {
    const tool = [`Ferramenta da semana: ${edition.toolName.trim()}`, edition.toolText.trim()];
    if (edition.toolUrl?.trim()) {
      tool.push(
        `Conhecer ${edition.toolName.trim()}: ${sanitizeUrl(edition.toolUrl)}` +
          (edition.toolAffiliate ? " (link de afiliado)" : "")
      );
    }
    lines.push("", tool.join("\n"));
  }

  if (edition.radarContent?.trim()) {
    lines.push("", `${edition.radarTitle || "No meu radar"}\n${edition.radarContent.trim()}`);
  }
  if (edition.curiosidadeContent?.trim()) {
    lines.push("", `${edition.curiosidadeTitle || "Curiosidade"}\n${edition.curiosidadeContent.trim()}`);
  }

  lines.push("", "---");
  if (params.referralUrl) lines.push(`Indique o IA News: ${params.referralUrl}`);
  const webUrl = webArchiveUrl(edition, params.siteUrl);
  if (webUrl) lines.push(`Ler no site: ${webUrl}`);
  lines.push("Selecionado e revisado por humanos, com ajuda de IA.");
  lines.push(`Cancelar inscrição: ${unsubscribeUrl}`);

  return lines.join("\n");
}

/** Email de confirmação para quem acabou de se inscrever. */
export function renderConfirmEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    preheader: "Falta um clique para você começar a receber.",
    body: `
      <p class="email-text" style="${P} margin-top: 22px;">Falta um clique para você começar a receber o IA News: as notícias de inteligência artificial que importam, todo dia, em poucos minutos e em linguagem simples.</p>
      <p style="margin: 24px 0 0 0;">${button("Confirmar inscrição", params.confirmUrl)}</p>
      <p class="email-muted" style="${P} font-size: 15px; color: ${MUTED}; margin-top: 24px;">Se você não pediu esta inscrição, ignore este email. Nada será enviado.</p>`,
    footer: `<a class="email-muted" href="${escapeHtml(params.unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Não quero receber</a>`,
  });
}

export function renderConfirmText(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return [
    "IA News",
    "",
    "Falta um clique para você começar a receber o IA News: as notícias de inteligência artificial que importam, todo dia, em poucos minutos e em linguagem simples.",
    "",
    `Confirmar inscrição: ${params.confirmUrl}`,
    "",
    "Se você não pediu esta inscrição, ignore este email. Nada será enviado.",
    `Não quero receber: ${params.unsubscribeUrl}`,
  ].join("\n");
}

/** Boas-vindas, enviado uma vez depois da confirmação. */
export function renderWelcomeEmail(params: {
  unsubscribeUrl: string;
  archiveUrl: string;
  referralUrl?: string;
}): string {
  return layout({
    preheader: "Sua inscrição está confirmada. Veja o que esperar.",
    body: `
      <p class="email-text" style="${P} margin-top: 22px;">Sua inscrição está confirmada. Obrigado por assinar.</p>
      <p class="email-text" style="${P} margin-top: 12px;"><strong>O que você vai receber:</strong> todo dia, as 3 a 5 notícias de inteligência artificial que importam. Cada uma com o que aconteceu e o que muda para você ou para a sua empresa. Leva poucos minutos.</p>
      <p class="email-text" style="${P} margin-top: 12px;"><strong>Para não perder:</strong> adicione newsletter@ianews.cc aos seus contatos. Se o email cair em Promoções ou Spam, arraste para a caixa principal.</p>
      <p class="email-text" style="${P} margin-top: 12px;">Enquanto a próxima edição não chega, <a class="email-link" href="${escapeHtml(params.archiveUrl)}" style="${A}">leia as edições anteriores</a>.</p>
      ${params.referralUrl ? `<p class="email-text" style="${P} margin-top: 12px;">Se conhecer alguém que gostaria de receber, envie o seu link: <a class="email-link" href="${escapeHtml(params.referralUrl)}" style="${A}">${escapeHtml(params.referralUrl.replace(/^https?:\/\//, ""))}</a></p>` : ""}
      <p class="email-text" style="${P} margin-top: 12px;">Você pode responder a qualquer email com dúvidas ou sugestões.</p>`,
    footer: `Você assinou em ianews.cc. <a class="email-muted" href="${escapeHtml(params.unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Cancelar inscrição</a>`,
  });
}

export function renderWelcomeText(params: {
  unsubscribeUrl: string;
  archiveUrl: string;
  referralUrl?: string;
}): string {
  return [
    "IA News",
    "",
    "Sua inscrição está confirmada. Obrigado por assinar.",
    "",
    "O que você vai receber: todo dia, as 3 a 5 notícias de inteligência artificial que importam. Cada uma com o que aconteceu e o que muda para você ou para a sua empresa. Leva poucos minutos.",
    "",
    "Para não perder: adicione newsletter@ianews.cc aos seus contatos. Se o email cair em Promoções ou Spam, arraste para a caixa principal.",
    "",
    `Edições anteriores: ${params.archiveUrl}`,
    ...(params.referralUrl ? ["", `Seu link de indicação: ${params.referralUrl}`] : []),
    "",
    "Você pode responder a qualquer email com dúvidas ou sugestões.",
    `Cancelar inscrição: ${params.unsubscribeUrl}`,
  ].join("\n");
}

/** Email de retorno: pergunta à base antiga se quer continuar recebendo. */
export function renderReturnEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    preheader: "Você quer continuar recebendo? Leva um clique.",
    body: `
      <p class="email-text" style="${P} margin-top: 22px;">Você se inscreveu no IA News e ficamos um bom tempo sem aparecer. Voltamos, com uma proposta nova.</p>
      <p class="email-text" style="${P} margin-top: 12px;">Todo dia, as 3 a 5 notícias de inteligência artificial que realmente importam. Poucos minutos de leitura, em linguagem simples, e em cada notícia o que ela muda para você ou para a sua empresa. Continua gratuito.</p>
      <p class="email-text" style="${P} margin-top: 12px;">Como passou bastante tempo, não queremos encher sua caixa de entrada sem perguntar. <strong>Você quer continuar recebendo?</strong></p>
      <p style="margin: 24px 0 0 0;">${button("Sim, quero continuar", params.confirmUrl)}</p>
      <p class="email-text" style="${P} font-size: 15px; margin-top: 16px;"><a class="email-link" href="${escapeHtml(params.unsubscribeUrl)}" style="${A}">Não, obrigado</a></p>
      <p class="email-muted" style="${P} font-size: 15px; color: ${MUTED}; margin-top: 24px;">Se você não responder, não enviaremos mais nada.</p>`,
    footer: `Você recebe este email porque se inscreveu em ianews.cc. <a class="email-muted" href="${escapeHtml(params.unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Cancelar inscrição</a>`,
  });
}

export function renderReturnText(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return [
    "IA News",
    "",
    "Você se inscreveu no IA News e ficamos um bom tempo sem aparecer. Voltamos, com uma proposta nova.",
    "",
    "Todo dia, as 3 a 5 notícias de inteligência artificial que realmente importam. Poucos minutos de leitura, em linguagem simples, e em cada notícia o que ela muda para você ou para a sua empresa. Continua gratuito.",
    "",
    "Como passou bastante tempo, não queremos encher sua caixa de entrada sem perguntar. Você quer continuar recebendo?",
    "",
    `Sim, quero continuar: ${params.confirmUrl}`,
    `Não, obrigado: ${params.unsubscribeUrl}`,
    "",
    "Se você não responder, não enviaremos mais nada.",
  ].join("\n");
}

/** Email de reconfirmação para assinantes inativos há 60 dias. */
export function renderReconfirmEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    preheader: "Faz tempo que você não abre o IA News. Quer continuar recebendo?",
    body: `
      <p class="email-text" style="${P} margin-top: 22px;">Notamos que faz algum tempo que você não abre as edições do IA News. Não queremos ocupar sua caixa de entrada se a newsletter deixou de ser útil.</p>
      <p class="email-text" style="${P} margin-top: 12px;">Se ainda quiser receber as 3 a 5 notícias de IA mais importantes do dia, basta confirmar abaixo. Se não responder em 7 dias, pausaremos os envios automaticamente.</p>
      <p style="margin: 24px 0 0 0;">${button("Quero continuar recebendo", params.confirmUrl)}</p>
      <p class="email-text" style="${P} font-size: 15px; margin-top: 16px;"><a class="email-link" href="${escapeHtml(params.unsubscribeUrl)}" style="${A}">Cancelar inscrição agora</a></p>`,
    footer: `Você recebe este email porque assina o IA News em ianews.cc. <a class="email-muted" href="${escapeHtml(params.unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Cancelar inscrição</a>`,
  });
}

export function renderReconfirmText(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return [
    "IA News",
    "",
    "Notamos que faz algum tempo que você não abre as edições do IA News. Não queremos ocupar sua caixa de entrada se a newsletter deixou de ser útil.",
    "",
    "Se ainda quiser receber as notícias diárias, confirme abaixo. Se não responder em 7 dias, pausaremos os envios automaticamente.",
    "",
    `Quero continuar recebendo: ${params.confirmUrl}`,
    `Cancelar inscrição agora: ${params.unsubscribeUrl}`,
  ].join("\n");
}

/** Link mágico de acesso único ao painel administrativo. */
export function renderAdminMagicLinkEmail(params: { loginUrl: string; expiresMinutes: number }): string {
  return layout({
    preheader: `Link de acesso ao painel do IA News (válido por ${params.expiresMinutes} minutos).`,
    body: `
      <p class="email-text" style="${P} margin-top: 22px;">Clique no botão abaixo para entrar no painel do IA News. O link vale por ${params.expiresMinutes} minutos e pode ser usado uma única vez.</p>
      <p style="margin: 24px 0 0 0;">${button("Entrar no painel", params.loginUrl)}</p>
      <p class="email-muted" style="${P} font-size: 15px; color: ${MUTED}; margin-top: 24px;">Se você não pediu este acesso, ignore este email.</p>`,
    footer: "Acesso administrativo · ianews.cc",
  });
}

export function renderAdminMagicLinkText(params: { loginUrl: string; expiresMinutes: number }): string {
  return [
    "IA News · Painel administrativo",
    "",
    `Use o link abaixo para entrar (válido por ${params.expiresMinutes} minutos, uso único):`,
    params.loginUrl,
    "",
    "Se você não pediu este acesso, ignore este email.",
  ].join("\n");
}
