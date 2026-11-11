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

const FONT = "Menlo, Monaco, 'Courier New', monospace";
const DIVIDER = `<div style="border-top: 1px solid #3d3820; margin: 20px 0;"></div>`;
const P_STYLE = "color: #e8e0c8; font-size: 15px; line-height: 1.7;";
const SMALL = `color: #a89870; font-size: 11px; font-family: ${FONT};`;

function paragraphs(text: string): string {
  return escapeHtml(text)
    .split(/\n+/)
    .filter((line) => line.trim().length > 0)
    .map((line, i) => `<p style="${P_STYLE} margin: ${i === 0 ? "0" : "12px 0 0 0"};">${line}</p>`)
    .join("");
}

function button(label: string, url: string, primary: boolean): string {
  const style = primary
    ? "background-color: #ffb000; color: #0f0f0a; border: 1px solid #ffb000;"
    : "background-color: #0f0f0a; color: #a89870; border: 1px solid #3d3820;";
  return `<a href="${escapeHtml(url)}" style="display: inline-block; padding: 14px 24px; margin: 6px 4px; font-size: 14px; font-weight: bold; text-decoration: none; border-radius: 6px; font-family: ${FONT}; ${style}">${escapeHtml(label)}</a>`;
}

/**
 * Moldura comum de todos os emails: cabeçalho, corpo e rodapé.
 * `preheader` é o texto que aparece ao lado do assunto na caixa de entrada.
 */
function layout(params: {
  title: string;
  tagline: string;
  preheader: string;
  body: string;
  footer: string;
}): string {
  return `<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="dark">
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
  <title>IA News</title>
  <style>
    * { box-sizing: border-box; }
    body, table, td, p, a, h1, h2 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .email-content { padding: 24px 16px !important; }
      .footer-content { padding: 24px 16px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #0f0f0a; font-family: ${FONT};">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #0f0f0a;">
    <tr>
      <td align="center" style="padding: 0;">
        <table role="presentation" class="email-container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%; background-color: #0f0f0a;">
          <tr>
            <td class="email-content" style="padding: 40px 24px;">
              <div style="text-align: center; margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid #3d3820;">
                <h1 style="font-size: 28px; font-weight: bold; color: #ffd666; margin: 0 0 8px 0; letter-spacing: 4px;">
                  ✉️ ${escapeHtml(params.title)}
                </h1>
                <p style="color: #a89870; font-size: 12px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">
                  ${escapeHtml(params.tagline)}
                </p>
              </div>
              ${params.body}
            </td>
          </tr>
          <tr>
            <td class="footer-content" style="text-align: center; background-color: #1a1a12; padding: 30px 24px;">
              ${params.footer}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderNewsItem(item: EmailNewsItem, index: number, total: number): string {
  const url = escapeHtml(sanitizeUrl(item.originalUrl));
  const why = item.whyItMatters
    ? `<p style="${P_STYLE} font-size: 14px; margin: 0 0 14px 0; padding: 12px 14px; border-left: 3px solid #ffb000; background-color: #1a1a12;">
        <strong style="color: #ffd666;">O que isso muda para você:</strong> ${escapeHtml(item.whyItMatters)}
      </p>`
    : "";

  return `
    <div style="padding: 22px 0; ${index < total - 1 ? "border-bottom: 1px solid #3d3820;" : ""}">
      <p style="color: #ffb000; font-size: 11px; margin: 0 0 10px 0; letter-spacing: 2px; font-weight: bold;">
        ${String(index + 1).padStart(2, "0")} <span style="color: #a89870; font-weight: normal;">· ${escapeHtml(item.source).toUpperCase()}</span>
      </p>
      <h2 style="font-size: 19px; margin: 0 0 12px 0; line-height: 1.4;">
        <a href="${url}" style="color: #ffd666; text-decoration: none;">${escapeHtml(item.title)}</a>
      </h2>
      <p style="${P_STYLE} margin: 0 0 14px 0;">${escapeHtml(item.summary)}</p>
      ${why}
      <a href="${url}" style="color: #ffb000; font-size: 13px; text-decoration: none; font-weight: 500;">
        Ler na fonte →
      </a>
    </div>`;
}

function renderSection(emoji: string, title: string, content?: string | null): string {
  if (!content || !content.trim()) return "";
  return `
    <div style="padding: 24px 0;">
      <h2 style="font-size: 18px; font-weight: bold; color: #ffd666; margin: 0 0 16px 0;">
        ${emoji} ${escapeHtml(title)}
      </h2>
      ${paragraphs(content)}
    </div>
    ${DIVIDER}`;
}

/** Tempo de leitura estimado, em minutos (200 palavras por minuto). */
export function readingMinutes(edition: EmailEdition, news: EmailNewsItem[]): number {
  const text = [
    edition.intro,
    edition.radarContent,
    edition.curiosidadeContent,
    ...news.flatMap((n) => [n.title, n.summary, n.whyItMatters]),
  ].join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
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
  const siteUrl = (params.siteUrl ?? "https://www.ianews.cc").replace(/\/$/, "");
  const date = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Sao_Paulo",
  }).format(params.date ?? new Date());
  const minutes = readingMinutes(edition, news);
  const count = news.length === 1 ? "1 notícia" : `${news.length} notícias`;
  const intro = edition.intro?.trim()
    ? paragraphs(edition.intro)
    : `<p style="${P_STYLE} margin: 0;">O que aconteceu de mais importante em inteligência artificial, sem enrolação.</p>`;

  const body = `
    <p style="color: #a89870; font-size: 12px; margin: 0 0 16px 0; text-transform: uppercase; letter-spacing: 1px;">
      ${escapeHtml(date)} · ${count} · ${minutes} min de leitura
    </p>
    <div style="margin-bottom: 8px;">${intro}</div>
    ${DIVIDER}
    ${news.map((item, i) => renderNewsItem(item, i, news.length)).join("")}
    ${DIVIDER}
    ${renderSection("🔭", edition.radarTitle || "No Meu Radar", edition.radarContent)}
    ${renderSection("💡", edition.curiosidadeTitle || "Curiosidade", edition.curiosidadeContent)}
    <div style="text-align: center; padding: 8px 0 0 0;">
      <p style="${P_STYLE} font-size: 14px; margin: 0 0 6px 0;">Gostou? Encaminhe para alguém que precisa entender IA.</p>
      <p style="margin: 0;">
        <a href="${escapeHtml(siteUrl)}" style="color: #ffb000; font-size: 13px; text-decoration: none;">Recebeu de um amigo? Assine grátis →</a>
      </p>
    </div>`;

  const footer = `
    <p style="${SMALL} font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">
      selecionado e revisado por humanos, com ajuda de IA
    </p>
    <p style="${SMALL} margin: 0 0 12px 0; opacity: 0.8;">
      Você recebe este email porque se inscreveu no IA News.
    </p>
    <a href="${escapeHtml(`${siteUrl}/feedback`)}" style="${SMALL} text-decoration: underline;">Enviar feedback</a>
    <span style="${SMALL}"> · </span>
    <a href="${escapeHtml(unsubscribeUrl)}" style="${SMALL} text-decoration: underline;">Cancelar inscrição</a>`;

  return layout({
    title: `IA NEWS${edition.editionNumber ? ` #${edition.editionNumber}` : ""}`,
    tagline: "O que importa em inteligência artificial hoje",
    preheader: news.map((n) => n.title).join(" · ").slice(0, 140),
    body,
    footer,
  });
}

/** Email de confirmação para quem acabou de se inscrever. */
export function renderConfirmEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    title: "IA NEWS",
    tagline: "Confirme sua inscrição",
    preheader: "Falta um clique para você começar a receber.",
    body: `
      <p style="${P_STYLE} margin: 0 0 16px 0;">Olá!</p>
      <p style="${P_STYLE} margin: 0 0 16px 0;">
        Recebemos seu pedido para assinar o <strong style="color: #ffd666;">IA News</strong>:
        as notícias de inteligência artificial que importam, todo dia, em poucos minutos e em linguagem simples.
      </p>
      <p style="${P_STYLE} margin: 0 0 24px 0;">Para começar a receber, confirme seu email:</p>
      <div style="text-align: center; margin: 0 0 24px 0;">${button("Confirmar inscrição", params.confirmUrl, true)}</div>
      <p style="${P_STYLE} font-size: 13px; color: #a89870; margin: 0;">
        Se você não pediu esta inscrição, é só ignorar este email. Nada será enviado.
      </p>`,
    footer: `<a href="${escapeHtml(params.unsubscribeUrl)}" style="${SMALL} text-decoration: underline;">Não quero receber</a>`,
  });
}

/** Email de retorno: pergunta à base antiga se quer continuar recebendo. */
export function renderReturnEmail(params: { confirmUrl: string; unsubscribeUrl: string }): string {
  return layout({
    title: "IA NEWS",
    tagline: "Estamos de volta",
    preheader: "Você quer continuar recebendo? Leva um clique.",
    body: `
      <p style="${P_STYLE} margin: 0 0 16px 0;">Olá!</p>
      <p style="${P_STYLE} margin: 0 0 16px 0;">
        Você se inscreveu no <strong style="color: #ffd666;">IA News</strong> e ficamos um bom tempo sem aparecer.
        Voltamos, e com uma proposta nova:
      </p>
      <p style="${P_STYLE} margin: 0 0 8px 0;">→ <strong style="color: #ffd666;">Todo dia</strong>, as 3 a 5 notícias de IA que realmente importam.</p>
      <p style="${P_STYLE} margin: 0 0 8px 0;">→ <strong style="color: #ffd666;">Poucos minutos</strong> de leitura, em linguagem simples.</p>
      <p style="${P_STYLE} margin: 0 0 8px 0;">→ Em cada notícia, <strong style="color: #ffd666;">o que isso muda para você</strong> ou para a sua empresa.</p>
      <p style="${P_STYLE} margin: 0 0 24px 0;">→ Continua <strong style="color: #ffd666;">gratuito</strong>.</p>
      <p style="${P_STYLE} margin: 0 0 20px 0;">
        Como passou bastante tempo, não queremos encher sua caixa de entrada sem perguntar.
        <strong style="color: #ffd666;">Você quer continuar recebendo?</strong>
      </p>
      <div style="text-align: center; margin: 0 0 24px 0;">
        ${button("Sim, quero continuar", params.confirmUrl, true)}
        ${button("Não, obrigado", params.unsubscribeUrl, false)}
      </div>
      <p style="${P_STYLE} font-size: 13px; color: #a89870; margin: 0;">
        Se você não responder, não enviaremos mais nada. Sem ressentimentos.
      </p>`,
    footer: `
      <p style="${SMALL} margin: 0 0 12px 0; opacity: 0.8;">
        Você recebe este email porque se inscreveu no IA News em ianews.cc.
      </p>
      <a href="${escapeHtml(params.unsubscribeUrl)}" style="${SMALL} text-decoration: underline;">Cancelar inscrição</a>`,
  });
}
