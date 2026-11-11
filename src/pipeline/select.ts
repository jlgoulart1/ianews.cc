export const MAX_SELECTED = 5;
export const MIN_RELEVANCE = 5; // abaixo disso a história não entra em edição
const MIN_LOCAL_RELEVANCE = 6;

export interface Candidate {
  id: string;
  score: number;
  relevance: number;
  company: string | null;
  /** tem ao menos um item de imprensa brasileira ou de regulação */
  local: boolean;
  /** já saiu em edição recente */
  published: boolean;
}

/**
 * Escolhe as histórias do dia.
 * Regras: nota mínima, nada já publicado, no máximo uma por empresa
 * e, quando existir, ao menos uma história brasileira ou de regulação.
 * Em dia fraco devolve menos de MAX_SELECTED.
 */
export function selectStories(candidates: Candidate[]): string[] {
  const eligible = candidates
    .filter((c) => c.relevance >= MIN_RELEVANCE && !c.published)
    .sort((a, b) => b.score - a.score);

  const selected: Candidate[] = [];
  const companies = new Set<string>();

  for (const candidate of eligible) {
    if (selected.length === MAX_SELECTED) break;
    const company = candidate.company?.trim().toLowerCase();
    if (company && companies.has(company)) continue;
    if (company) companies.add(company);
    selected.push(candidate);
  }

  if (!selected.some((c) => c.local)) {
    const taken = new Set(selected.map((c) => c.id));
    const local = eligible.find((c) => {
      if (!c.local || c.relevance < MIN_LOCAL_RELEVANCE || taken.has(c.id)) return false;
      const company = c.company?.trim().toLowerCase();
      // pode repetir a empresa da história que vai sair, não das que ficam
      const kept = selected.slice(0, selected.length === MAX_SELECTED ? -1 : undefined);
      return !company || !kept.some((s) => s.company?.trim().toLowerCase() === company);
    });
    if (local) {
      if (selected.length === MAX_SELECTED) selected.pop();
      selected.push(local);
    }
  }

  return selected.map((c) => c.id);
}
