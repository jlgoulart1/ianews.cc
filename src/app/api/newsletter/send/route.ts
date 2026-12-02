import { prisma } from "@/lib/prisma";
import { sendEdition, SendEditionError } from "@/lib/send-edition";
import { alertEditor } from "@/lib/alert";
import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const maxDuration = 300;

function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;

  // A Vercel envia "Authorization: Bearer <CRON_SECRET>" nas chamadas de cron
  const header = request.headers.get("authorization") ?? "";
  const provided = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${cronSecret}`);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * Cron diário: envia a edição agendada mais antiga cujo horário já chegou.
 * Sem edição agendada, não faz nada. Uma edição por execução.
 */
async function handle(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const edition = await prisma.newsletter.findFirst({
      where: { status: "scheduled", scheduledFor: { lte: new Date() } },
      orderBy: { scheduledFor: "asc" },
      select: { id: true, editionNumber: true },
    });

    if (!edition) {
      // Sem edição agendada o dia passa em branco: o editor precisa saber
      const draft = await prisma.newsletter.findFirst({
        where: { status: "draft" },
        orderBy: { createdAt: "desc" },
        select: { editionNumber: true },
      });
      await alertEditor(
        "Nenhuma edição saiu hoje",
        draft
          ? `Não havia edição agendada no disparo das 7h. A edição #${draft.editionNumber} está em rascunho, esperando revisão. Abra o painel para aprovar e enviar.`
          : "Não havia edição agendada no disparo das 7h, e também não há rascunho. Confira se a coleta e o rascunho automático rodaram no GitHub Actions."
      );
      return NextResponse.json({ message: "Nenhuma edição agendada para agora" });
    }

    const result = await sendEdition(edition.id);
    if (result.failed > 0) {
      await alertEditor(
        `Edição #${edition.editionNumber} enviada com falhas`,
        `${result.sent} emails saíram e ${result.failed} falharam. A edição ficou em envio. Abra o painel e use "Retomar envio": quem já recebeu não recebe de novo.`
      );
    }
    return NextResponse.json({ success: true, editionNumber: edition.editionNumber, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    await alertEditor("O envio automático falhou", `O disparo das 7h terminou com erro: ${message}`);
    if (error instanceof SendEditionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Erro no envio agendado:", error);
    return NextResponse.json({ error: "Erro ao enviar newsletter" }, { status: 500 });
  }
}

// O cron da Vercel chama com GET; POST fica disponível para disparo manual.
export const GET = handle;
export const POST = handle;
