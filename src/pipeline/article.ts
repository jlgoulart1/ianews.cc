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

/**
 * Só páginas públicas da web: http(s), porta padrão, nada de endereço interno.
 * Os links vêm de feeds de terceiros; sem isso, um item malicioso faria o coletor
 * ler serviços internos da máquina onde roda.
 */
export function isPublicUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.port || url.username || url.password) return false;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!host.includes(".") || host.includes(":")) return false; // localhost, nomes internos, IPv6
    if (/\.(local|internal|localhost|lan|home|corp)$/.test(host)) return false;
    if (/^[\d.]+$/.test(host) || /^0x/i.test(host)) return false; // IP literal
    return true;
  } catch {
    return false;
  }
}

const MAX_REDIRECTS = 5;

/** Segue redirecionamentos um a um, conferindo cada destino. */
async function safeFetch(url: string): Promise<Response | null> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isPublicUrl(current)) return null;
    const response = await fetch(current, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "manual",
    });
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("location");
    if (!location) return null;
    current = new URL(location, current).toString();
  }
  return null;
}

export type FetchArticle = (url: string) => Promise<string | null>;

/** Baixa a página e devolve o texto do artigo, ou null se não der para ler. */
export const fetchArticle: FetchArticle = async (url) => {
  try {
    const response = await safeFetch(url);
    if (!response || !response.ok || !(response.headers.get("content-type") ?? "").includes("html")) return null;
    if (Number(response.headers.get("content-length") ?? 0) > MAX_HTML_BYTES) return null;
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
