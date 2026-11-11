import { describe, expect, it } from "vitest";
import { countSources, scoreStory } from "@/pipeline/score";
import { selectStories, type Candidate } from "@/pipeline/select";
import { applyMerges, normalizeBatch, triage, type TriagedStory } from "@/pipeline/triage";
import type { CallJson } from "@/pipeline/llm";

const NOW = new Date("2026-11-11T12:00:00Z");
const item = (sourceName: string, sourceGroup: string, hoursAgo = 1) => ({
  sourceName,
  sourceGroup,
  publishedAt: new Date(NOW.getTime() - hoursAgo * 3_600_000),
});

describe("pontuação", () => {
  it("conta veículos distintos e limita os que só vêm do agregador", () => {
    expect(countSources([item("G1 Tecnologia", "brasil"), item("G1 Tecnologia", "brasil")])).toBe(1);
    const aggregated = ["A", "B", "C", "D", "E"].map((n) => item(`${n} (via Google Notícias)`, "brasil"));
    expect(countSources(aggregated)).toBe(3);
    expect(countSources([item("Folha Tec", "brasil"), ...aggregated])).toBe(4);
  });

  it("não conta duas vezes o veículo que aparece direto e via agregador", () => {
    expect(countSources([item("Exame", "brasil"), item("Exame (via Google Notícias)", "brasil")])).toBe(1);
  });

  it("mais fontes e mais relevância pontuam mais", () => {
    const one = [item("TechCrunch", "internacional")];
    const many = [item("TechCrunch", "internacional"), item("Folha Tec", "brasil"), item("Wired", "internacional")];
    expect(scoreStory(7, many, NOW)).toBeGreaterThan(scoreStory(7, one, NOW));
    expect(scoreStory(9, one, NOW)).toBeGreaterThan(scoreStory(4, one, NOW));
  });

  it("notícia velha perde pontos e a pontuação fica entre 0 e 100", () => {
    const fresh = scoreStory(8, [item("OpenAI", "oficial", 2)], NOW);
    const old = scoreStory(8, [item("OpenAI", "oficial", 40)], NOW);
    expect(fresh).toBeGreaterThan(old);
    expect(scoreStory(0, [], NOW)).toBe(0);
    const max = scoreStory(
      10,
      ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].map((n) => item(n, "oficial", 0)),
      NOW
    );
    expect(max).toBe(100);
  });
});

describe("seleção", () => {
  const c = (id: string, score: number, extra: Partial<Candidate> = {}): Candidate => ({
    id,
    score,
    relevance: 8,
    company: null,
    local: true,
    published: false,
    ...extra,
  });

  it("escolhe as cinco melhores por pontuação", () => {
    const list = [c("a", 10), c("b", 90), c("c", 50), c("d", 70), c("e", 30), c("f", 60)];
    expect(selectStories(list)).toEqual(["b", "d", "f", "c", "e"]);
  });

  it("descarta nota baixa e o que já foi publicado; dia fraco devolve menos", () => {
    const list = [c("a", 90, { relevance: 4 }), c("b", 80, { published: true }), c("c", 70)];
    expect(selectStories(list)).toEqual(["c"]);
    expect(selectStories([])).toEqual([]);
  });

  it("não repete empresa", () => {
    const list = [c("a", 90, { company: "OpenAI" }), c("b", 80, { company: "openai " }), c("c", 70)];
    expect(selectStories(list)).toEqual(["a", "c"]);
  });

  it("garante uma história brasileira quando existe uma boa", () => {
    const foreign = ["a", "b", "c", "d", "e"].map((id, i) => c(id, 90 - i, { local: false }));
    const list = [...foreign, c("br", 20), c("br-fraca", 25, { relevance: 5 })];
    expect(selectStories(list)).toEqual(["a", "b", "c", "d", "br"]);
  });

  it("não troca nada se não houver história brasileira boa", () => {
    const foreign = ["a", "b", "c", "d", "e"].map((id, i) => c(id, 90 - i, { local: false }));
    expect(selectStories([...foreign, c("br", 20, { relevance: 5 })])).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("triagem", () => {
  const items = ["Um", "Dois", "Três", "Quatro"].map((title) => ({ title, sourceName: "Fonte" }));
  const story = (extra: object) => ({
    headline: "Manchete",
    category: "produto" as const,
    company: "",
    relevance: 7,
    items: [0],
    ...extra,
  });

  it("ignora índices inválidos ou repetidos e recupera itens esquecidos", () => {
    const raw = {
      stories: [
        story({ items: [0, 1, 99, -1] }),
        story({ headline: "Outra", items: [1, 2], relevance: 14, company: " Google " }),
        story({ items: [] }),
      ],
    };
    const out = normalizeBatch(raw, 0, 4, items);
    expect(out.map((s) => s.itemIndexes)).toEqual([[0, 1], [2], [3]]);
    expect(out[1].relevance).toBe(10);
    expect(out[1].company).toBe("Google");
    expect(out[2]).toMatchObject({ headline: "Quatro", relevance: 2, category: "outros" });
  });

  it("funde histórias apontadas como o mesmo fato", () => {
    const stories: TriagedStory[] = [0, 1, 2].map((i) => ({
      headline: `H${i}`,
      category: "produto",
      company: null,
      relevance: 5 + i,
      itemIndexes: [i],
    }));
    const out = applyMerges(stories, [[0, 2], [1], [7, 0]]);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ headline: "H2", itemIndexes: [0, 2] });
    expect(out[1].headline).toBe("H1");
  });

  it("chama o modelo uma vez por lote e soma o uso", async () => {
    let calls = 0;
    const fake = (async () => {
      calls++;
      return {
        data: { stories: [story({ items: [0, 1, 2, 3] })] },
        usage: { inputTokens: 100, outputTokens: 20, costUsd: 0.001 },
      };
    }) as unknown as CallJson;
    const out = await triage(items, fake);
    expect(calls).toBe(1);
    expect(out.stories).toHaveLength(1);
    expect(out.usage.inputTokens).toBe(100);
    expect((await triage([], fake)).stories).toEqual([]);
  });
});
