import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { renderEditionEmail, renderEditionText } from "@/lib/email-template";
import { signUnsubscribeToken } from "@/lib/unsubscribe-token";
import { createHash } from "crypto";
import type { News, Newsletter } from "@prisma/client";

const FROM = "IA News <newsletter@ianews.cc>";
const BATCH_SIZE = 100; // limite da API de lote do Resend
const BATCH_PAUSE_MS = 600; // respeita o limite padrão de 2 requisições/segundo
/** Um envio parado em "sending" há mais tempo que isso pode ser retomado */
export const STALE_SENDING_MS = 10 * 60 * 1000;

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

function buildEmail(edition: Newsletter, news: News[], email: string, referralCode?: string | null) {
  const siteUrl = getSiteUrl();
  const referralUrl = referralCode ? `${siteUrl.replace(/\/$/, "")}/?ref=${referralCode}` : undefined;
  const token = signUnsubscribeToken(email);

  const pageUrl = new URL("/unsubscribe", siteUrl);
  pageUrl.searchParams.set("token", token);

  // Cancelamento em um clique (exigido por Gmail e Yahoo para envio em massa)
  const oneClickUrl = new URL("/api/newsletter/unsubscribe", siteUrl);
  oneClickUrl.searchParams.set("token", token);

  const templateParams = { edition, news, unsubscribeUrl: pageUrl.toString(), siteUrl, referralUrl };
  const replyTo = process.env.EDITOR_EMAIL || undefined;

  return {
    from: FROM,
    to: email,
    ...(replyTo ? { replyTo } : {}),
    subject: edition.subject,
    html: renderEditionEmail(templateParams),
    text: renderEditionText(templateParams),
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
 * Envia uma edição para todos os assinantes confirmados.
 * - Trava a edição em "sending" de forma atômica: dois disparos simultâneos não duplicam o envio.
 * - Envia em lotes; cada assinante recebe o próprio email (nunca vários em "to").
 * - Cada email enviado vira uma linha em Delivery. Se o envio parar no meio, a edição fica
 *   em "sending" e pode ser retomada: só recebe quem ainda não tem registro.
 * - Cada lote leva uma chave de idempotência: repetir o mesmo lote em até 24 horas
 *   não gera emails duplicados no Resend.
 * - Se nada sair, a edição volta ao status anterior.
 */
export async function sendEdition(id: string): Promise<SendEditionResult> {
  const edition = await prisma.newsletter.findUnique({ where: { id } });
  if (!edition) throw new SendEditionError("Edição não encontrada", 404);
  if (edition.status === "sent") throw new SendEditionError("Esta edição já foi enviada");

  const resuming = edition.status === "sending";
  if (resuming && Date.now() - edition.updatedAt.getTime() < STALE_SENDING_MS) {
    throw new SendEditionError("Esta edição já está sendo enviada", 409);
  }

  const news = await getEditionNews(edition);
  if (news.length === 0) throw new SendEditionError("A edição não tem notícias");

  // Só recebe quem confirmou a inscrição (ou respondeu "sim" ao email de retorno)
  const [confirmed, already] = await Promise.all([
    prisma.subscriber.findMany({
      where: { active: true, confirmedAt: { not: null } },
      select: { email: true, referralCode: true },
    }),
    prisma.delivery.findMany({ where: { newsletterId: id }, select: { email: true } }),
  ]);
  const done = new Set(already.map((d) => d.email));
  const subscribers = confirmed.filter((s) => !done.has(s.email));
  if (confirmed.length === 0) throw new SendEditionError("Nenhum assinante confirmado");

  getSiteUrl(); // falha cedo se a configuração estiver incompleta

  // Na retomada, o status anterior é o próprio "sending"; a trava usa a data da última alteração
  const previousStatus = edition.status;
  const lock = await prisma.newsletter.updateMany({
    where: { id, status: previousStatus, updatedAt: edition.updatedAt },
    data: { status: "sending" },
  });
  if (lock.count === 0) throw new SendEditionError("Esta edição já está sendo enviada", 409);

  let sent = 0;
  let failed = 0;
  const rollback = async () => {
    if (!resuming && done.size === 0) {
      await prisma.newsletter.update({ where: { id }, data: { status: previousStatus } });
    }
  };

  try {
    for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
      const slice = subscribers.slice(i, i + BATCH_SIZE);
      const batch = slice.map((s) => buildEmail(edition, news, s.email, s.referralCode));
      let ids: (string | null)[] = slice.map(() => null);

      if (isDryRun()) {
        console.log(`[EMAIL_DRY_RUN] lote de ${batch.length} emails da edição ${id}`);
      } else {
        const idempotencyKey = `edicao-${id}-${createHash("sha256")
          .update(slice.map((s) => s.email).join(","))
          .digest("hex")
          .slice(0, 32)}`;
        const { data, error } = await getResend().batch.send(batch, { idempotencyKey });
        if (error) {
          console.error("Erro do Resend em um lote:", error);
          failed += batch.length;
          continue;
        }
        ids = slice.map((_, index) => data?.data?.[index]?.id ?? null);
      }

      await prisma.delivery.createMany({
        data: slice.map((s, index) => ({ newsletterId: id, email: s.email, resendId: ids[index] })),
        skipDuplicates: true,
      });
      sent += batch.length;

      if (!isDryRun() && i + BATCH_SIZE < subscribers.length) {
        await new Promise((resolve) => setTimeout(resolve, BATCH_PAUSE_MS));
      }
    }
  } catch (error) {
    if (sent === 0) await rollback();
    throw error;
  }

  if (sent === 0 && subscribers.length > 0) {
    await rollback();
    throw new SendEditionError("O provedor de email recusou todos os envios", 502);
  }

  // Com falha parcial a edição continua em "sending", para o editor retomar pelo painel
  if (failed === 0) {
    await prisma.newsletter.update({
      where: { id },
      data: {
        status: "sent",
        sentAt: edition.sentAt ?? new Date(),
        newsCount: news.length,
        isPublished: true,
      },
    });
  }

  return { sent, failed, newsCount: news.length };
}
