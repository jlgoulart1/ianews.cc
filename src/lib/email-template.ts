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
  radarTitle?: string | null;
  radarContent?: string | null;
  curiosidadeTitle?: string | null;
  curiosidadeContent?: string | null;
}

const FONT = "Menlo, Monaco, 'Courier New', monospace";
const DIVIDER = `<div style="border-top: 1px solid #3d3820; margin: 20px 0;"></div>`;
const P_STYLE = "color: #e8e0c8; font-size: 14px; line-height: 1.6;";

function paragraphs(text: string): string {
  return escapeHtml(text)
    .split(/\n+/)
    .filter((line) => line.trim().length > 0)
    .map((line, i) => `<p style="${P_STYLE} margin: ${i === 0 ? "0" : "12px 0 0 0"};">${line}</p>`)
    .join("");
}

function renderNewsItem(item: EmailNewsItem, index: number, total: number): string {
  const url = escapeHtml(sanitizeUrl(item.originalUrl));
  const date = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(item.publishedAt));

  const why = item.whyItMatters
    ? `<p style="${P_STYLE} margin: 0 0 12px 0; padding: 10px 12px; border-left: 3px solid #ffb000; background-color: #1a1a12;">
        <strong style="color: #ffd666;">O que isso muda para você:</strong> ${escapeHtml(item.whyItMatters)}
      </p>`
    : "";

  return `
    <div style="padding: 20px 0; ${index < total - 1 ? "border-bottom: 1px solid #3d3820;" : ""}">
      <p style="color: #ffb000; font-size: 11px; margin: 0 0 8px 0; letter-spacing: 2px; font-weight: bold;">
        ${String(index + 1).padStart(2, "0")}
      </p>
      <p style="color: #a89870; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">
        ${escapeHtml(item.source)} · ${date}
      </p>
      <h2 style="font-size: 18px; margin: 0 0 12px 0; line-height: 1.4;">
        <a href="${url}" style="color: #ffd666; text-decoration: none;">${escapeHtml(item.title)}</a>
      </h2>
      <p style="${P_STYLE} margin: 0 0 12px 0;">${escapeHtml(item.summary)}</p>
      ${why}
      <a href="${url}" style="color: #ffb000; font-size: 13px; text-decoration: none; font-weight: 500;">
        Ler artigo original →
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

/**
 * Único renderizador do email da newsletter.
 * Usado pelo envio real, pelo envio de teste e pelo cron.
 */
export function renderEditionEmail(params: {
  edition: EmailEdition;
  news: EmailNewsItem[];
  unsubscribeUrl: string;
}): string {
  const { edition, news, unsubscribeUrl } = params;
  const editionLabel = edition.editionNumber ? ` #${edition.editionNumber}` : "";
  const count =
    news.length === 1
      ? "a <strong style=\"color: #ffd666;\">principal notícia</strong>"
      : `as <strong style="color: #ffd666;">${news.length} principais notícias</strong>`;

  return `<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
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
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #0f0f0a;">
    <tr>
      <td align="center" style="padding: 0;">
        <table role="presentation" class="email-container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%; background-color: #0f0f0a;">
          <tr>
            <td class="email-content" style="padding: 40px 24px;">
              <div style="text-align: center; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 1px solid #3d3820;">
                <h1 style="font-size: 28px; font-weight: bold; color: #ffd666; margin: 0 0 8px 0; letter-spacing: 4px;">
                  ✉️ IA NEWS${editionLabel}
                </h1>
                <p style="color: #a89870; font-size: 13px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">
                  O que importa em inteligência artificial hoje
                </p>
              </div>

              <div style="margin-bottom: 24px;">
                <p style="font-size: 15px; line-height: 1.7; color: #e8e0c8; margin: 0;">
                  Confira ${count} de IA de hoje, em poucos minutos de leitura.
                </p>
              </div>

              ${DIVIDER}
              ${news.map((item, i) => renderNewsItem(item, i, news.length)).join("")}
              ${DIVIDER}
              ${renderSection("🔭", edition.radarTitle || "No Meu Radar", edition.radarContent)}
              ${renderSection("💡", edition.curiosidadeTitle || "Curiosidade", edition.curiosidadeContent)}
            </td>
          </tr>
          <tr>
            <td class="footer-content" style="text-align: center; background-color: #1a1a12; padding: 30px 24px;">
              <p style="color: #a89870; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px; font-family: ${FONT};">
                curadoria feita por humanos
              </p>
              <p style="color: #a89870; font-size: 11px; margin: 0 0 12px 0; opacity: 0.7; font-family: ${FONT};">
                Recebeu este email porque se inscreveu no IA News.
              </p>
              <a href="${escapeHtml(unsubscribeUrl)}" style="color: #a89870; font-size: 11px; text-decoration: underline; font-family: ${FONT};">
                Cancelar inscrição
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
