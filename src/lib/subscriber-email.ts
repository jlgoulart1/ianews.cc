import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { renderConfirmEmail, renderReturnEmail, renderWelcomeEmail } from "@/lib/email-template";
import { randomBytes } from "crypto";
import { signConfirmToken, signUnsubscribeToken } from "@/lib/unsubscribe-token";

const FROM = "IA News <newsletter@ianews.cc>";
export const RETURN_SUBJECT = "IA News voltou. Você quer continuar recebendo?";
const BATCH_SIZE = 100;

// O email de retorno é só para a base antiga: quem se inscreveu antes da retomada.
// Inscrições novas recebem o email de confirmação comum.
const RELAUNCH_DATE = new Date("2026-11-11T00:00:00-03:00");
const OLD_BASE = { active: true, confirmedAt: null, subscribedAt: { lt: RELAUNCH_DATE } };

function siteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SITE_URL não configurada");
  return url;
}

function links(email: string) {
  const confirm = new URL("/confirmar", siteUrl());
  confirm.searchParams.set("token", signConfirmToken(email));

  const token = signUnsubscribeToken(email);
  const unsubscribe = new URL("/unsubscribe", siteUrl());
  unsubscribe.searchParams.set("token", token);
  const oneClick = new URL("/api/newsletter/unsubscribe", siteUrl());
  oneClick.searchParams.set("token", token);

  return {
    confirmUrl: confirm.toString(),
    unsubscribeUrl: unsubscribe.toString(),
    headers: {
      "List-Unsubscribe": `<${oneClick.toString()}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

const dryRun = () => process.env.EMAIL_DRY_RUN === "1";

/** Confirmação para quem acabou de se inscrever no site. */
export async function sendConfirmEmail(email: string): Promise<void> {
  const { headers, ...urls } = links(email);
  if (dryRun()) {
    console.log(`[EMAIL_DRY_RUN] confirmação de inscrição para ${email}`);
    return;
  }
  const { error } = await getResend().emails.send({
    from: FROM,
    to: email,
    subject: "Confirme sua inscrição no IA News",
    html: renderConfirmEmail(urls),
    headers,
  });
  if (error) throw new Error(`Resend recusou a confirmação: ${error.message}`);
}

/** Código curto do link pessoal de indicação. */
export function newReferralCode(): string {
  return randomBytes(6).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x");
}

/**
 * Confirma a inscrição. Na primeira confirmação cria o código de indicação
 * e envia as boas-vindas (uma única vez). Não revela se o email existia.
 */
export async function confirmSubscriber(email: string): Promise<void> {
  const subscriber = await prisma.subscriber.findUnique({ where: { email } });
  if (!subscriber) return;

  const referralCode = subscriber.referralCode ?? newReferralCode();
  await prisma.subscriber.update({
    where: { id: subscriber.id },
    data: { active: true, confirmedAt: subscriber.confirmedAt ?? new Date(), referralCode },
  });

  if (subscriber.welcomeSentAt) return;
  // Marca antes de enviar: um clique duplo não gera dois emails
  const claimed = await prisma.subscriber.updateMany({
    where: { id: subscriber.id, welcomeSentAt: null },
    data: { welcomeSentAt: new Date() },
  });
  if (claimed.count === 0) return;

  try {
    const { headers, unsubscribeUrl } = links(email);
    const base = siteUrl().replace(/\/$/, "");
    if (dryRun()) {
      console.log(`[EMAIL_DRY_RUN] boas-vindas para ${email}`);
      return;
    }
    const { error } = await getResend().emails.send({
      from: FROM,
      to: email,
      subject: "Bem-vindo ao IA News",
      html: renderWelcomeEmail({
        unsubscribeUrl,
        archiveUrl: `${base}/arquivo`,
        referralUrl: `${base}/?ref=${referralCode}`,
      }),
      headers,
    });
    if (error) throw new Error(error.message);
  } catch (error) {
    // A confirmação vale mesmo se as boas-vindas falharem
    console.error("Erro ao enviar boas-vindas:", error);
    await prisma.subscriber.update({ where: { id: subscriber.id }, data: { welcomeSentAt: null } });
  }
}

export function previewReturnEmail(): string {
  return renderReturnEmail({ confirmUrl: "#", unsubscribeUrl: "#" });
}

/** Email de retorno só para um endereço, para conferir antes do disparo. */
export async function sendReturnTest(email: string): Promise<void> {
  const { headers, ...urls } = links(email);
  if (dryRun()) {
    console.log(`[EMAIL_DRY_RUN] teste do email de retorno para ${email}`);
    return;
  }
  const { error } = await getResend().emails.send({
    from: FROM,
    to: email,
    subject: `[TESTE] ${RETURN_SUBJECT}`,
    html: renderReturnEmail(urls),
    headers,
  });
  if (error) throw new Error(`Resend recusou o teste: ${error.message}`);
}

export async function returnCampaignStatus() {
  const [pending, sent, confirmed, inactive] = await Promise.all([
    prisma.subscriber.count({ where: { ...OLD_BASE, returnEmailSentAt: null } }),
    prisma.subscriber.count({ where: { ...OLD_BASE, returnEmailSentAt: { not: null } } }),
    prisma.subscriber.count({ where: { active: true, confirmedAt: { not: null } } }),
    prisma.subscriber.count({ where: { active: false } }),
  ]);
  return { pending, awaitingAnswer: sent, confirmed, inactive };
}

/**
 * Dispara o email de retorno para quem está ativo, ainda não confirmou
 * e ainda não recebeu este email. Cada pessoa recebe no máximo uma vez.
 */
export async function sendReturnCampaign(): Promise<{ sent: number; failed: number }> {
  const subscribers = await prisma.subscriber.findMany({
    where: { ...OLD_BASE, returnEmailSentAt: null },
    select: { id: true, email: true },
  });

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
    const batch = subscribers.slice(i, i + BATCH_SIZE);
    // Marca antes de enviar: se o processo cair no meio, ninguém recebe duas vezes
    await prisma.subscriber.updateMany({
      where: { id: { in: batch.map((s) => s.id) } },
      data: { returnEmailSentAt: new Date() },
    });

    if (dryRun()) {
      console.log(`[EMAIL_DRY_RUN] email de retorno para ${batch.length} assinantes`);
      sent += batch.length;
      continue;
    }

    const { error } = await getResend().batch.send(
      batch.map((s) => {
        const { headers, ...urls } = links(s.email);
        return { from: FROM, to: s.email, subject: RETURN_SUBJECT, html: renderReturnEmail(urls), headers };
      })
    );
    if (error) {
      console.error("Erro do Resend no email de retorno:", error);
      // Desfaz a marca para permitir nova tentativa deste lote
      await prisma.subscriber.updateMany({
        where: { id: { in: batch.map((s) => s.id) } },
        data: { returnEmailSentAt: null },
      });
      failed += batch.length;
    } else {
      sent += batch.length;
    }
  }

  return { sent, failed };
}
