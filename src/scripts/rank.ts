/**
 * Triagem do dia (pacote B): agrupa os itens coletados em histórias,
 * pontua a importância e marca as selecionadas para a edição.
 *
 *   npm run rank
 *
 * Refaz a triagem das últimas 36 horas a cada execução, então pode rodar várias vezes por dia.
 * Requer DATABASE_URL e credencial da API da Anthropic (ANTHROPIC_API_KEY).
 */
import { prisma } from "../lib/prisma";
import { callJson } from "../pipeline/llm";
import { rankDay } from "../pipeline/rank";

rankDay(prisma, callJson)
  .then((result) => {
    console.log(
      `${result.items} itens, ${result.stories} histórias, ${result.selected} selecionadas. ` +
        `Custo: US$ ${result.usage.costUsd.toFixed(4)}.`
    );
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
