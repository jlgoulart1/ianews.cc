/**
 * Rascunho automático da edição do dia (pacote C).
 *
 *   npm run draft
 *
 * Lê as fontes das histórias selecionadas pela triagem, redige, confere contra as fontes
 * e cria a edição em rascunho. Não agenda nem envia nada.
 * Se EDITOR_EMAIL e RESEND_API_KEY estiverem definidos, avisa o editor por email.
 */
import { prisma } from "../lib/prisma";
import { fetchArticle } from "../pipeline/article";
import { draftDay } from "../pipeline/draft";
import { resolveGoogleNewsUrl } from "../pipeline/google-news";
import { callJson } from "../pipeline/llm";

async function notifyEditor(editionId: string, news: number, flagged: number) {
  const to = process.env.EDITOR_EMAIL;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!to || !site || !process.env.RESEND_API_KEY || process.env.EMAIL_DRY_RUN === "1") return;
  const { getResend } = await import("../lib/resend");
  const link = `${site.replace(/\/$/, "")}/admin/editions/${editionId}`;
  await getResend().emails.send({
    from: "IA News <newsletter@ianews.cc>",
    to,
    subject: `Rascunho de hoje pronto: ${news} notícias${flagged ? `, ${flagged} com aviso` : ""}`,
    text: `O rascunho da edição de hoje está pronto para revisão.\n\n${link}\n\nNada será enviado até você agendar.`,
  });
}

draftDay(prisma, callJson, fetchArticle, resolveGoogleNewsUrl)
  .then(async (result) => {
    if (result.status === "exists") {
      console.log("Já existe um rascunho automático de hoje. Nada a fazer.");
    } else if (result.status === "empty") {
      console.log("Nenhuma notícia pôde ser escrita. Rode a triagem (npm run rank) antes.");
      process.exitCode = 1;
    } else {
      console.log(
        `Rascunho criado: ${result.news} notícias, ${result.reserves} reservas, ${result.flagged} com aviso. Custo: US$ ${result.costUsd.toFixed(4)}.`
      );
      await notifyEditor(result.editionId!, result.news, result.flagged);
    }
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
