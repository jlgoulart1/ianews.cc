import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { renderEditionEmail } from "@/lib/email-template";
import { signUnsubscribeToken } from "@/lib/unsubscribe-token";
import type { News, Newsletter } from "@prisma/client";

const FROM = "IA News <newsletter@ianews.cc>";
const BATCH_SIZE = 100; // limite da API de lote do Resend
const BATCH_PAUSE_MS = 600; // respeita o limite padrão de 2 requisições/segundo

export class SendEditionError extends Error {
  constructor(
    message: string,
    public status: number = 400
  ) {
    super(message);
  }
}

function getSiteUrl(): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) throw new Error("NEXT_PUBLIC_SITE_URL não configurada");
  return siteUrl;
}

function isDryRun(): boolean {
  return process.env.EMAIL_DRY_RUN === "1";
}

/**
 * Notícias de uma edição, na ordem definida pelo editor.
 * Edições antigas (anteriores à relação explícita) não têm notícias vinculadas;
 * para elas vale a regra antiga: notícias dos 7 dias anteriores ao envio.
 */
export async function getEditionNews(
  edition: Pick<Newsletter, "id" | "sentAt" | "status">
): Promise<News[]> {
  const linked = await prisma.news.findMany({
    where: { newsletterId: edition.id },
    orderBy: [{ position: "asc" }, { publishedAt: "desc" }],
  });
  if (linked.length > 0 || edition.status !== "sent" || !edition.sentAt) {
    return linked;
  }

  const weekBefore = new Date(edition.sentAt);
  weekBefore.setDate(weekBefore.getDate() - 7);
  return prisma.news.findMany({
    where: {
      newsletterId: null,
      publishedAt: { gte: weekBefore, lte: edition.sentAt },
    },
    orderBy: { publishedAt: "desc" },
    take: 10,
  });
}

function buildEmail(edition: Newsletter, news: News[], email: string) {
  const siteUrl = getSiteUrl();
  const token = signUnsubscribeToken(email);

  const pageUrl = new URL("/unsubscribe", siteUrl);
  pageUrl.searchParams.set("token", token);

  // Cancelamento em um clique (exigido por Gmail e Yahoo para envio em massa)
  const oneClickUrl = new URL("/api/newsletter/unsubscribe", siteUrl);
  oneClickUrl.searchParams.set("token", token);

  return {
    from: FROM,
    to: email,
    subject: edition.subject,
    html: renderEditionEmail({ edition, news, unsubscribeUrl: pageUrl.toString(), siteUrl }),
    headers: {
      "List-Unsubscribe": `<${oneClickUrl.toString()}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/** Envia a edição só para um endereço, sem alterar o status. */
export async function sendEditionTest(id: string, email: string): Promise<void> {
  const edition = await prisma.newsletter.findUnique({ where: { id } });
  if (!edition) throw new SendEditionError("Edição não encontrada", 404);

  const news = await getEditionNews(edition);
  if (news.length === 0) {
    throw new SendEditionError("A edição não tem notícias");
  }

  const message = buildEmail(edition, news, email);
  message.subject = `[TESTE] ${message.subject}`;

  if (isDryRun()) {
    console.log(`[EMAIL_DRY_RUN] teste da edição ${id} para ${email}`);
    return;
  }

  const { error } = await getResend().emails.send(message);
  if (error) {
    console.error("Erro do Resend no envio de teste:", error);
    throw new SendEditionError("O provedor de email recusou o envio", 502);
  }
}

export interface SendEditionResult {
  sent: number;
  failed: number;
  newsCount: number;
}

/**
 * Envia uma edição para todos os assinantes ativos.
 * - Trava a edição em "sending" de forma atômica: dois disparos simultâneos não duplicam o envio.
 * - Envia em lotes; cada assinante recebe o próprio email (nunca vários em "to").
 * - Se nenhum lote sair, a edição volta ao status anterior.
 */
export async function sendEdition(id: string): Promise<SendEditionResult> {
  const edition = await prisma.newsletter.findUnique({ where: { id } });
  if (!edition) throw new SendEditionError("Edição não encontrada", 404);
  if (edition.status === "sent") throw new SendEditionError("Esta edição já foi enviada");
  if (edition.status === "sending") throw new SendEditionError("Esta edição já está sendo enviada", 409);

  const news = await getEditionNews(edition);
  if (news.length === 0) throw new SendEditionError("A edição não tem notícias");

  // Só recebe quem confirmou a inscrição (ou respondeu "sim" ao email de retorno)
  const subscribers = await prisma.subscriber.findMany({
    where: { active: true, confirmedAt: { not: null } },
    select: { email: true },
  });
  if (subscribers.length === 0) throw new SendEditionError("Nenhum assinante confirmado");

  getSiteUrl(); // falha cedo se a configuração estiver incompleta

  const previousStatus = edition.status;
  const lock = await prisma.newsletter.updateMany({
    where: { id, status: previousStatus },
    data: { status: "sending" },
  });
  if (lock.count === 0) throw new SendEditionError("Esta edição já está sendo enviada", 409);

  let sent = 0;
  let failed = 0;

  try {
    for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
      const batch = subscribers
        .slice(i, i + BATCH_SIZE)
        .map((s) => buildEmail(edition, news, s.email));

      if (isDryRun()) {
        console.log(`[EMAIL_DRY_RUN] lote de ${batch.length} emails da edição ${id}`);
        sent += batch.length;
        continue;
      }

      const { error } = await getResend().batch.send(batch);
      if (error) {
        console.error("Erro do Resend em um lote:", error);
        failed += batch.length;
      } else {
        sent += batch.length;
      }

      if (i + BATCH_SIZE < subscribers.length) {
        await new Promise((resolve) => setTimeout(resolve, BATCH_PAUSE_MS));
      }
    }
  } catch (error) {
    if (sent === 0) {
      await prisma.newsletter.update({ where: { id }, data: { status: previousStatus } });
    }
    throw error;
  }

  if (sent === 0) {
    await prisma.newsletter.update({ where: { id }, data: { status: previousStatus } });
    throw new SendEditionError("O provedor de email recusou todos os envios", 502);
  }

  await prisma.newsletter.update({
    where: { id },
    data: {
      status: "sent",
      sentAt: new Date(),
      newsCount: news.length,
      isPublished: true,
    },
  });

  return { sent, failed, newsCount: news.length };
}
