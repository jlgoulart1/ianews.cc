import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

// Preço por milhão de tokens (entrada, saída), em dólar. Atualizar ao trocar de modelo.
const PRICES: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-sonnet-5-5": [2, 10],
  "claude-opus-5-5": [4, 20],
};

const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface JsonCall<T> {
  model: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}

/** Assinatura injetável: os testes passam uma função simulada no lugar da API. */
export type CallJson = <T>(call: JsonCall<T>) => Promise<{ data: T; usage: LlmUsage }>;

let client: Anthropic | null = null;

/**
 * Única porta de saída para a API da Anthropic.
 * Resposta sempre em JSON validado pelo esquema; erros transitórios são repetidos pelo SDK.
 */
export const callJson: CallJson = async <T>({ model, system, user, schema, maxTokens = 32000, effort }: JsonCall<T>) => {
  client ??= new Anthropic({ maxRetries: 3 });

  // Streaming: o SDK recusa respostas longas sem ele, e a triagem de um dia inteiro é longa
  const request = {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user" as const, content: user }],
    output_config: { format: zodOutputFormat(schema), ...(effort ? { effort } : {}) },
  };

  // Streaming: o SDK recusa respostas longas sem ele, e a triagem de um dia inteiro é longa.
  // Nos modelos com classificadores de segurança mais amplos, uma recusa indevida
  // é refeita automaticamente em um modelo alternativo (fallback do lado do servidor).
  const response = FALLBACK_MODELS.has(model)
    ? await client.beta.messages
        .stream({ ...request, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
        .finalMessage()
    : await client.messages.stream(request).finalMessage();

  if (response.stop_reason === "refusal") {
    throw new Error(`O modelo recusou a requisição (${response.stop_details?.category ?? "sem categoria"})`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Resposta cortada pelo limite de tokens");
  }

  let text = "";
  for (const block of response.content) {
    if (block.type === "text") text += block.text;
  }
  let data: T;
  try {
    data = schema.parse(JSON.parse(text));
  } catch {
    throw new Error("Resposta fora do formato esperado");
  }

  const [inPrice, outPrice] = PRICES[model] ?? [0, 0];
  const inputTokens =
    response.usage.input_tokens +
    (response.usage.cache_creation_input_tokens ?? 0) +
    (response.usage.cache_read_input_tokens ?? 0);
  const outputTokens = response.usage.output_tokens;

  return {
    data,
    usage: {
      inputTokens,
      outputTokens,
      costUsd: (inputTokens * inPrice + outputTokens * outPrice) / 1_000_000,
    },
  };
};

export function addUsage(a: LlmUsage, b: LlmUsage): LlmUsage {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    costUsd: a.costUsd + b.costUsd,
  };
}

export const NO_USAGE: LlmUsage = { inputTokens: 0, outputTokens: 0, costUsd: 0 };
