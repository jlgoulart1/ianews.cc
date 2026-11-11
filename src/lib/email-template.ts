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
}

// Modelo "Direto": prioridade total à leitura.
// Fonte do próprio aparelho (nada para baixar), fundo claro, uma coluna, alinhado à esquerda,
// sem caixa alta, numeração, emojis, divisórias ou caixas. Só os links têm cor.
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
    .map((line, i) => `<p style="${P} margin-top: ${i === 0 ? first : "12px"};">${line}</p>`)
    .join("");
}

function button(label: string, url: string): string {
  return `<a href="${escapeHtml(url)}" style="display: inline-block; padding: 14px 26px; font-family: ${FONT}; font-size: 17px; font-weight: 600; color: #ffffff; background-color: ${TEXT}; text-decoration: none; border-radius: 8px;">${escapeHtml(label)}</a>`;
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
    body, table, td, p, a, h2 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse; }
    @media only screen and (max-width: 620px) {
      .email-content { padding: 24px 20px 32px 20px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #ffffff;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff;">
    <tr>
      <td align="center" style="padding: 0;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%;">
          <tr>
            <td class="email-content" style="padding: 32px 24px 40px 24px; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-family: ${FONT}; font-size: 16px; font-weight: 700; color: ${TEXT};">IA News</td>
                  <td align="right" style="font-family: ${FONT}; font-size: 14px; color: ${MUTED};">${escapeHtml(params.date ?? "")}</td>
                </tr>
              </table>
              ${params.body}
              <p style="${P} font-size: 14px; color: ${MUTED}; margin-top: 44px;">${params.footer}</p>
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
    ? `<p style="${P} margin-top: 10px;"><strong>Para você:</strong> ${escapeHtml(item.whyItMatters)}</p>`
    : "";
  return `
    <h2 style="margin: 34px 0 8px 0; font-family: ${FONT}; font-size: 21px; line-height: 1.25; font-weight: 700; color: ${TEXT};">${escapeHtml(item.title)}</h2>
    <p style="${P}">${escapeHtml(item.summary)}</p>
    ${why}
    <p style="${P} font-size: 15px; margin-top: 10px;"><a href="${url}" style="${A}">Ler no ${escapeHtml(item.source)}</a></p>`;
}

function renderSection(title: string, content?: string | null): string {
  if (!content || !content.trim()) return "";
  return `
    <h2 style="margin: 34px 0 8px 0; font-family: ${FONT}; font-size: 21px; line-height: 1.25; font-weight: 700; color: ${TEXT};">${escapeHtml(title)}</h2>
    ${paragraphs(content)}`;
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
}): string {
  const { edition, news, unsubscribeUrl } = params;
  const date = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Sao_Paulo",
  })
    .format(params.date ?? new Date())
    .replace("-feira", "");

  const body = `
    ${edition.intro?.trim() ? paragraphs(edition.intro, "22px") : ""}
    ${news.map(renderNewsItem).join("")}
    ${renderSection(edition.radarTitle || "No meu radar", edition.radarContent)}
    ${renderSection(edition.curiosidadeTitle || "Curiosidade", edition.curiosidadeContent)}`;

  return layout({
    date,
    preheader: news.map((n) => n.title).join(" · ").slice(0, 140),
    body,
    footer: `Selecionado e revisado por humanos, com ajuda de IA. Você assinou em ianews.cc. <a href="${escapeHtml(unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Cancelar inscrição</a>`,
  });
}

/** Email de confirmação para quem acabou de se inscrever. */
export function renderConfirmEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    preheader: "Falta um clique para você começar a receber.",
    body: `
      <p style="${P} margin-top: 22px;">Falta um clique para você começar a receber o IA News: as notícias de inteligência artificial que importam, todo dia, em poucos minutos e em linguagem simples.</p>
      <p style="margin: 24px 0 0 0;">${button("Confirmar inscrição", params.confirmUrl)}</p>
      <p style="${P} font-size: 15px; color: ${MUTED}; margin-top: 24px;">Se você não pediu esta inscrição, ignore este email. Nada será enviado.</p>`,
    footer: `<a href="${escapeHtml(params.unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Não quero receber</a>`,
  });
}

/** Email de retorno: pergunta à base antiga se quer continuar recebendo. */
export function renderReturnEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    preheader: "Você quer continuar recebendo? Leva um clique.",
    body: `
      <p style="${P} margin-top: 22px;">Você se inscreveu no IA News e ficamos um bom tempo sem aparecer. Voltamos, com uma proposta nova.</p>
      <p style="${P} margin-top: 12px;">Todo dia, as 3 a 5 notícias de inteligência artificial que realmente importam. Poucos minutos de leitura, em linguagem simples, e em cada notícia o que ela muda para você ou para a sua empresa. Continua gratuito.</p>
      <p style="${P} margin-top: 12px;">Como passou bastante tempo, não queremos encher sua caixa de entrada sem perguntar. <strong>Você quer continuar recebendo?</strong></p>
      <p style="margin: 24px 0 0 0;">${button("Sim, quero continuar", params.confirmUrl)}</p>
      <p style="${P} font-size: 15px; margin-top: 16px;"><a href="${escapeHtml(params.unsubscribeUrl)}" style="${A}">Não, obrigado</a></p>
      <p style="${P} font-size: 15px; color: ${MUTED}; margin-top: 24px;">Se você não responder, não enviaremos mais nada.</p>`,
    footer: `Você recebe este email porque se inscreveu em ianews.cc. <a href="${escapeHtml(params.unsubscribeUrl)}" style="color: ${MUTED}; text-decoration: underline;">Cancelar inscrição</a>`,
  });
}
