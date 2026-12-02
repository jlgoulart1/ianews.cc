import { sanitizeUrl } from "@/lib/validation";

export interface NewsInput {
  title: string;
  originalUrl: string;
  source: string;
  summary: string;
  whyItMatters: string | null;
  publishedAt: Date;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Valida o corpo de criação/edição de notícia. Retorna a mensagem de erro ou os dados. */
export function parseNewsInput(body: Record<string, unknown>): NewsInput | string {
  const title = text(body.title, 300);
  const source = text(body.source, 100);
  const summary = text(body.summary, 5000);
  const whyItMatters = text(body.whyItMatters, 2000);
  const rawUrl = text(body.originalUrl, 2000);

  if (!title || !source || !summary || !rawUrl) {
    return "Título, link, fonte e resumo são obrigatórios";
  }

  const originalUrl = sanitizeUrl(rawUrl);
  try {
    new URL(originalUrl);
  } catch {
    return "Link inválido";
  }
  if (originalUrl === "#") return "Link inválido";

  const publishedAt = body.publishedAt ? new Date(String(body.publishedAt)) : new Date();
  if (Number.isNaN(publishedAt.getTime())) return "Data inválida";

  return { title, originalUrl, source, summary, whyItMatters: whyItMatters || null, publishedAt };
}
