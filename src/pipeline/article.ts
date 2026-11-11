import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

const USER_AGENT = "IANewsBot/1.0 (+https://www.ianews.cc)";
const TIMEOUT_MS = 20000;
const MAX_HTML_BYTES = 3_000_000;
export const MAX_ARTICLE_CHARS = 20000;
const MIN_ARTICLE_CHARS = 400; // menos que isso costuma ser paywall ou página de consentimento

/** Extrai o texto principal de uma página HTML. Função pura, testável. */
export function extractArticle(html: string): string | null {
  const { document } = parseHTML(html);
  const article = new Readability(document as unknown as Document).parse();
  const text = article?.textContent?.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  if (!text || text.length < MIN_ARTICLE_CHARS) return null;
  return text.length > MAX_ARTICLE_CHARS ? text.slice(0, MAX_ARTICLE_CHARS) : text;
}

export type FetchArticle = (url: string) => Promise<string | null>;

/** Baixa a página e devolve o texto do artigo, ou null se não der para ler. */
export const fetchArticle: FetchArticle = async (url) => {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok || !(response.headers.get("content-type") ?? "").includes("html")) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_HTML_BYTES) return null;
    const charset = /charset=([\w-]+)/i.exec(response.headers.get("content-type") ?? "")?.[1] ?? "utf-8";
    let html: string;
    try {
      html = new TextDecoder(charset).decode(bytes);
    } catch {
      html = bytes.toString("utf8");
    }
    return extractArticle(html);
  } catch {
    return null;
  }
};
