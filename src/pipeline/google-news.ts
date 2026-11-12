// Os links do feed do Google Notícias não levam ao artigo: são um identificador opaco.
// Para chegar ao endereço do veículo é preciso pedir a "assinatura" do artigo à página
// do Google e trocá-la pelo endereço real. É um caminho não documentado, que pode mudar:
// qualquer falha devolve null e a história segue pelo caminho antigo (só manchetes, com aviso).

const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const TIMEOUT_MS = 15000;

export function googleNewsId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "news.google.com") return null;
    return /\/articles\/([\w-]+)/.exec(parsed.pathname)?.[1] ?? null;
  } catch {
    return null;
  }
}

/** Extrai assinatura e carimbo de tempo da página do artigo no Google Notícias. */
export function parseSignature(html: string): { signature: string; timestamp: number } | null {
  const signature = /data-n-a-sg="([^"]+)"/.exec(html)?.[1];
  const timestamp = Number(/data-n-a-ts="(\d+)"/.exec(html)?.[1]);
  return signature && timestamp ? { signature, timestamp } : null;
}

/** Extrai o endereço do veículo da resposta do Google. Só aceita http(s) fora do próprio Google. */
export function parseResolved(body: string): string | null {
  const match = /\[\\"garturlres\\",\\"(.+?)\\"/.exec(body);
  if (!match) return null;
  try {
    const url = new URL(JSON.parse(`"${match[1].replace(/\\\\/g, "\\")}"`));
    if (!/^https?:$/.test(url.protocol) || url.hostname.endsWith("google.com")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export type ResolveUrl = (url: string) => Promise<string | null>;

export const resolveGoogleNewsUrl: ResolveUrl = async (url) => {
  const id = googleNewsId(url);
  if (!id) return null;
  try {
    const page = await fetch(`https://news.google.com/rss/articles/${id}`, {
      headers: { "User-Agent": BROWSER_UA },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!page.ok) return null;
    const signed = parseSignature(await page.text());
    if (!signed) return null;

    const request = [
      "garturlreq",
      [
        ["X", "X", ["X", "X"], null, null, 1, 1, "US:en", null, 1, null, null, null, null, null, 0, 1],
        "X", "X", 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0,
      ],
      id,
      signed.timestamp,
      signed.signature,
    ];
    const response = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "User-Agent": BROWSER_UA,
      },
      body: "f.req=" + encodeURIComponent(JSON.stringify([[["Fbv4je", JSON.stringify(request)]]])),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? parseResolved(await response.text()) : null;
  } catch {
    return null;
  }
};
