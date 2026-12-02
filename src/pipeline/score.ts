import type { SourceGroup } from "./sources";

// Pesos da pontuação (somam 1). Ajustar aqui quando houver dados de clique.
export const WEIGHTS = {
  sources: 0.35, // fontes independentes cobrindo a história
  relevance: 0.3, // nota do modelo para o nosso público
  sourceQuality: 0.15, // peso da melhor fonte
  recency: 0.1,
  buzz: 0.1, // volume total de itens, incluindo agregadores
};

const GROUP_WEIGHT: Record<SourceGroup, number> = {
  oficial: 1,
  regulacao: 0.95,
  brasil: 0.9,
  internacional: 0.6,
};
const AGGREGATOR_WEIGHT = 0.5;
const AGGREGATOR_SUFFIX = " (via Google Notícias)";
const MAX_AGGREGATOR_OUTLETS = 3; // teto para um agregador sozinho não dominar a contagem
const SOURCES_FOR_FULL_SCORE = 6;
const ITEMS_FOR_FULL_BUZZ = 10;

export interface ScoreItem {
  sourceName: string;
  sourceGroup: string;
  publishedAt: Date;
}

export function isAggregated(sourceName: string): boolean {
  return sourceName.endsWith(AGGREGATOR_SUFFIX);
}

/** Nome do veículo, sem o sufixo do agregador. */
export function outletName(sourceName: string): string {
  return (isAggregated(sourceName) ? sourceName.slice(0, -AGGREGATOR_SUFFIX.length) : sourceName)
    .trim()
    .toLowerCase();
}

/** Veículos distintos; os que só aparecem via agregador contam até o teto. */
export function countSources(items: ScoreItem[]): number {
  const direct = new Set<string>();
  const viaAggregator = new Set<string>();
  for (const item of items) {
    (isAggregated(item.sourceName) ? viaAggregator : direct).add(outletName(item.sourceName));
  }
  const onlyAggregated = [...viaAggregator].filter((name) => !direct.has(name)).length;
  return direct.size + Math.min(onlyAggregated, MAX_AGGREGATOR_OUTLETS);
}

/** Pontuação de 0 a 100 de uma história. */
export function scoreStory(relevance: number, items: ScoreItem[], now: Date = new Date()): number {
  if (items.length === 0) return 0;

  const sources = Math.min(countSources(items), SOURCES_FOR_FULL_SCORE) / SOURCES_FOR_FULL_SCORE;

  const quality = Math.max(
    ...items.map((item) =>
      item.sourceGroup === "oficial"
        ? GROUP_WEIGHT.oficial
        : isAggregated(item.sourceName)
          ? AGGREGATOR_WEIGHT
          : (GROUP_WEIGHT[item.sourceGroup as SourceGroup] ?? AGGREGATOR_WEIGHT)
    )
  );

  const newest = Math.max(...items.map((item) => item.publishedAt.getTime()));
  const ageHours = Math.max(0, (now.getTime() - newest) / 3_600_000);
  const recency = ageHours <= 12 ? 1 : Math.max(0, 1 - (ageHours - 12) / 36);

  const buzz = Math.min(items.length, ITEMS_FOR_FULL_BUZZ) / ITEMS_FOR_FULL_BUZZ;

  const total =
    WEIGHTS.sources * sources +
    WEIGHTS.relevance * (Math.max(0, Math.min(10, relevance)) / 10) +
    WEIGHTS.sourceQuality * quality +
    WEIGHTS.recency * recency +
    WEIGHTS.buzz * buzz;

  return Math.round(total * 1000) / 10;
}
