/**
 * Coleta diária (fase 2.1): lê as fontes, filtra o que é sobre IA,
 * deduplica por URL e grava os itens novos em RawItem.
 *
 *   npm run collect            grava no banco
 *   npm run collect -- --dry   só mostra o que seria gravado (não precisa de banco)
 */
import Parser from "rss-parser";
import { SOURCES, type Source } from "../pipeline/sources";
import { cleanSnippet, isAboutAI, normalizeUrl } from "../pipeline/normalize";

const MAX_AGE_HOURS = 72;
const RETENTION_DAYS = 30;
const DRY = process.argv.includes("--dry");

const USER_AGENT = "IANewsBot/1.0 (+https://www.ianews.cc)";
const SOURCE_TIMEOUT_MS = 30000;
const parser = new Parser();

// Baixa com fetch (descompacta gzip/brotli e tem limite de tempo rígido) e só então interpreta.
async function fetchFeed(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  // Alguns feeds (ex.: Folha) usam ISO-8859-1; a codificação vem do cabeçalho ou da declaração XML
  const bytes = Buffer.from(await response.arrayBuffer());
  const declared =
    /charset=([\w-]+)/i.exec(response.headers.get("content-type") ?? "")?.[1] ??
    /encoding=["']([\w-]+)["']/i.exec(bytes.subarray(0, 200).toString("latin1"))?.[1] ??
    "utf-8";
  let text: string;
  try {
    text = new TextDecoder(declared).decode(bytes);
  } catch {
    text = bytes.toString("utf8");
  }
  return parser.parseString(text);
}

interface Collected {
  url: string;
  title: string;
  snippet: string | null;
  sourceName: string;
  sourceGroup: string;
  language: string;
  publishedAt: Date;
}

async function collectSource(source: Source): Promise<Collected[]> {
  const feed = await fetchFeed(source.url);
  const cutoff = Date.now() - MAX_AGE_HOURS * 60 * 60 * 1000;
  const items: Collected[] = [];

  for (const item of feed.items) {
    let title = item.title?.replace(/\s+/g, " ").trim();
    const url = item.link ? normalizeUrl(item.link) : null;
    if (!title || !url) continue;

    const publishedAt = new Date(item.isoDate ?? item.pubDate ?? "");
    if (Number.isNaN(publishedAt.getTime()) || publishedAt.getTime() < cutoff) continue;

    let snippet = cleanSnippet(item.contentSnippet ?? item.content);
    let sourceName = source.name;

    // Google Notícias (BR, EN ou busca por site): o título vem como "Manchete - Veículo"
    // e o sufixo "(via Google Notícias)" sinaliza ao rascunho que o link precisa ser resolvido.
    if (source.url.startsWith("https://news.google.com/")) {
      const cut = title.lastIndexOf(" - ");
      if (cut > 0) {
        sourceName = `${title.slice(cut + 3)} (via Google Notícias)`.slice(0, 100);
        title = title.slice(0, cut);
      } else {
        sourceName = `${source.name} (via Google Notícias)`.slice(0, 100);
      }
      snippet = null;
    }

    if (!source.aiOnly && !isAboutAI(`${title} ${snippet ?? ""}`)) continue;

    items.push({
      url,
      title: title.slice(0, 300),
      snippet,
      sourceName,
      sourceGroup: source.group,
      language: source.language,
      publishedAt,
    });
  }
  return items;
}

async function main() {
  const results = await Promise.allSettled(SOURCES.map(collectSource));
  const collected: Collected[] = [];
  const failed: string[] = [];

  results.forEach((result, i) => {
    const source = SOURCES[i];
    if (result.status === "fulfilled") {
      console.log(`✓ ${source.name}: ${result.value.length}`);
      collected.push(...result.value);
    } else {
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      console.error(`✗ ${source.name}: ${reason.split("\n")[0].slice(0, 120)}`);
      failed.push(source.name);
    }
  });

  // Deduplica dentro da própria execução
  const unique = [...new Map(collected.map((item) => [item.url, item])).values()];
  console.log(`\n${unique.length} itens sobre IA de ${SOURCES.length - failed.length}/${SOURCES.length} fontes.`);

  if (DRY) {
    for (const item of unique.slice(0, 15)) console.log(`  [${item.sourceName}] ${item.title}`);
    return failed;
  }

  const { prisma } = await import("../lib/prisma");
  try {
    const created = await prisma.rawItem.createMany({ data: unique, skipDuplicates: true });
    const purged = await prisma.rawItem.deleteMany({
      where: { fetchedAt: { lt: new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000) } },
    });
    console.log(`${created.count} novos gravados, ${purged.count} antigos removidos.`);
  } finally {
    await prisma.$disconnect();
  }
  return failed;
}

main()
  .then((failed) => {
    // Falha de algumas fontes não derruba a coleta; falha de todas, sim.
    // exit explícito: conexões penduradas não podem segurar o processo
    process.exit(failed.length === SOURCES.length ? 1 : 0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
