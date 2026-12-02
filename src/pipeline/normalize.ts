const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$|ref$|ref_src$|igshid$|cmpid$|origem$)/i;

/** Remove parâmetros de rastreio, fragmento e barra final para deduplicar URLs. */
export function normalizeUrl(raw: string): string | null {
  try {
    // Redirecionadores que carregam o destino depois de "*" (ex.: redir.folha.com.br/.../*https://...)
    const target = /\/\*(https?:\/\/.+)$/.exec(raw.trim());
    const url = new URL(target ? target[1] : raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
    }
    url.hostname = url.hostname.toLowerCase();
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.slice(0, -1);
    }
    return url.toString();
  } catch {
    return null;
  }
}

// Termos que indicam que um item de feed geral é sobre IA.
// "IA" e "AI" só contam como palavra isolada e em maiúsculas.
const AI_TERMS =
  /intelig[êe]ncia artificial|artificial intelligence|machine learning|aprendizado de m[áa]quina|modelos? de linguagem|agentes? de ia|ai agents?|chatbot|chatgpt|openai|anthropic|claude|gemini|copilot|deepmind|deepseek|perplexity|midjourney|\bsora\b|grok|\bxai\b|\bllama\b|mistral|\bllm\b|deepfake|\bgpt\b|generative|generativa|nvidia|rede neural|neural network|rob[ôo]s? humanoide|\banpd\b|pl\s*2338/i;
const AI_ACRONYM = /(^|[^\p{L}\p{N}])(IA|AI|IAs)(?![\p{L}\p{N}])/u;

export function isAboutAI(text: string): boolean {
  return AI_TERMS.test(text) || AI_ACRONYM.test(text);
}

/** Texto limpo e curto a partir do trecho do feed. */
export function cleanSnippet(text: string | undefined, max = 500): string | null {
  if (!text) return null;
  const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return null;
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
