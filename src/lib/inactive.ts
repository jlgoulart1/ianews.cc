import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { renderReconfirmEmail, renderReconfirmText } from "@/lib/email-template";
import { signConfirmToken, signUnsubscribeToken } from "@/lib/unsubscribe-token";

export const INACTIVE_DAYS = 60;
export const RECONFIRM_GRACE_DAYS = 7;
export const MIN_DELIVERIES_FOR_INACTIVITY = 10;

const FROM = "IA News <newsletter@ianews.cc>";
const RECONFIRM_SUBJECT = "Você ainda quer receber o IA News?";
const BATCH_SIZE = 100;
const BATCH_PAUSE_MS = 600;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface InactiveCleanupResult {
  reconfirmSent: number;
  reconfirmFailed: number;
  deactivated: number;
  skippedReason?: string;
}

function siteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SITE_URL não configurada");
  return url;
}

function buildReconfirmMessage(email: string) {
  const base = siteUrl();
  const confirm = new URL("/confirmar", base);
  confirm.searchParams.set("token", signConfirmToken(email));

  const unsubToken = signUnsubscribeToken(email);
  const unsubscribe = new URL("/unsubscribe", base);
  unsubscribe.searchParams.set("token", unsubToken);
  const oneClick = new URL("/api/newsletter/unsubscribe", base);
  oneClick.searchParams.set("token", unsubToken);

  const urls = { confirmUrl: confirm.toString(), unsubscribeUrl: unsubscribe.toString() };
  return {
    from: FROM,
    to: email,
    ...(process.env.EDITOR_EMAIL ? { replyTo: process.env.EDITOR_EMAIL } : {}),
    subject: RECONFIRM_SUBJECT,
    html: renderReconfirmEmail(urls),
    text: renderReconfirmText(urls),
    headers: {
      "List-Unsubscribe": `<${oneClick.toString()}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/**
 * Seleciona emails inativos: receberam pelo menos MIN_DELIVERIES_FOR_INACTIVITY edições
 * na janela de 60 dias e não registraram nenhuma abertura nem clique.
 * Função pura para facilitar testes.
 */
export function findInactiveEmails(
  eligibleEmails: string[],
  deliveries: { email: string; openedAt: Date | null; clickedAt: Date | null }[],
  minDeliveries: number = MIN_DELIVERIES_FOR_INACTIVITY
): string[] {
  const eligible = new Set(eligibleEmails);
  const stats = new Map<string, { sent: number; engaged: boolean }>();

  for (const d of deliveries) {
    if (!eligible.has(d.email)) continue;
    const entry = stats.get(d.email) ?? { sent: 0, engaged: false };
    entry.sent++;
    if (d.openedAt || d.clickedAt) entry.engaged = true;
    stats.set(d.email, entry);
  }

  return [...stats.entries()]
    .filter(([, s]) => s.sent >= minDeliveries && !s.engaged)
    .map(([email]) => email);
}

/**
 * Limpeza automática de inativos para manter a entregabilidade em envios diários:
 * 1. Desativa quem recebeu o email de reconfirmação há >7 dias e não respondeu nem abriu nada.
 * 2. Envia o email de reconfirmação para quem não abre há 60 dias (com pelo menos 10 envios).
 *
 * Salvaguarda: se não houver nenhum registro de abertura/clique nos últimos 60 dias
 * (webhook do Resend desligado), não faz nada para nunca desativar a base por engano.
 */
export async function cleanupInactiveSubscribers(now: Date = new Date()): Promise<InactiveCleanupResult> {
  const windowStart = new Date(now.getTime() - INACTIVE_DAYS * DAY_MS);
  const graceCutoff = new Date(now.getTime() - RECONFIRM_GRACE_DAYS * DAY_MS);

  const trackedOpens = await prisma.delivery.count({
    where: {
      sentAt: { gte: windowStart },
      OR: [{ openedAt: { not: null } }, { clickedAt: { not: null } }],
    },
  });
  if (trackedOpens === 0) {
    return {
      reconfirmSent: 0,
      reconfirmFailed: 0,
      deactivated: 0,
      skippedReason: "Sem dados de abertura registrados nos últimos 60 dias",
    };
  }

  // 1. Desativar quem recebeu reconfirmação há mais de 7 dias e continuou sem sinal de vida
  const expired = await prisma.subscriber.findMany({
    where: {
      active: true,
      confirmedAt: { not: null },
      reconfirmSentAt: { lte: graceCutoff },
    },
    select: { id: true, email: true, reconfirmSentAt: true },
  });

  let deactivated = 0;
  if (expired.length > 0) {
    const recentEngagement = await prisma.delivery.findMany({
      where: {
        email: { in: expired.map((s) => s.email) },
        sentAt: { gte: graceCutoff },
        OR: [{ openedAt: { not: null } }, { clickedAt: { not: null } }],
      },
      select: { email: true, openedAt: true, clickedAt: true },
    });
    const engagedEmails = new Set<string>();
    for (const s of expired) {
      const since = s.reconfirmSentAt!.getTime();
      const woke = recentEngagement.some(
        (d) =>
          d.email === s.email &&
          ((d.openedAt && d.openedAt.getTime() >= since) || (d.clickedAt && d.clickedAt.getTime() >= since))
      );
      if (woke) engagedEmails.add(s.email);
    }

    const toReset = expired.filter((s) => engagedEmails.has(s.email)).map((s) => s.id);
    if (toReset.length > 0) {
      await prisma.subscriber.updateMany({ where: { id: { in: toReset } }, data: { reconfirmSentAt: null } });
    }

    const toDeactivate = expired.filter((s) => !engagedEmails.has(s.email)).map((s) => s.id);
    if (toDeactivate.length > 0) {
      const res = await prisma.subscriber.updateMany({
        where: { id: { in: toDeactivate } },
        data: { active: false },
      });
      deactivated = res.count;
    }
  }

  // 2. Identificar inativos há 60 dias que ainda não receberam aviso de reconfirmação
  const candidates = await prisma.subscriber.findMany({
    where: {
      active: true,
      confirmedAt: { lte: windowStart },
      reconfirmSentAt: null,
    },
    select: { id: true, email: true },
  });

  if (candidates.length === 0) {
    return { reconfirmSent: 0, reconfirmFailed: 0, deactivated };
  }

  const deliveries = await prisma.delivery.findMany({
    where: {
      email: { in: candidates.map((c) => c.email) },
      sentAt: { gte: windowStart },
    },
    select: { email: true, openedAt: true, clickedAt: true },
  });

  const inactiveSet = new Set(findInactiveEmails(candidates.map((c) => c.email), deliveries));
  const targets = candidates.filter((c) => inactiveSet.has(c.email));

  let reconfirmSent = 0;
  let reconfirmFailed = 0;
  const dryRun = process.env.EMAIL_DRY_RUN === "1";

  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    const batch = targets.slice(i, i + BATCH_SIZE);
    await prisma.subscriber.updateMany({
      where: { id: { in: batch.map((s) => s.id) } },
      data: { reconfirmSentAt: now },
    });

    if (dryRun) {
      console.log(`[EMAIL_DRY_RUN] reconfirmação para ${batch.length} assinantes inativos`);
      reconfirmSent += batch.length;
      continue;
    }

    const dayKey = now.toISOString().slice(0, 10);
    const idempotencyKey = `reconfirm-${dayKey}-${createHash("sha256")
      .update(batch.map((s) => s.email).join(","))
      .digest("hex")
      .slice(0, 24)}`;

    const { error } = await getResend().batch.send(
      batch.map((s) => buildReconfirmMessage(s.email)),
      { idempotencyKey }
    );
    if (error) {
      console.error("Erro do Resend no aviso de reconfirmação:", error);
      await prisma.subscriber.updateMany({
        where: { id: { in: batch.map((s) => s.id) } },
        data: { reconfirmSentAt: null },
      });
      reconfirmFailed += batch.length;
    } else {
      reconfirmSent += batch.length;
    }

    if (i + BATCH_SIZE < targets.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_PAUSE_MS));
    }
  }

  return { reconfirmSent, reconfirmFailed, deactivated };
}
