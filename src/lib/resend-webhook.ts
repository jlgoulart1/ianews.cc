import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/validation";

const TOLERANCE_SECONDS = 5 * 60;

/**
 * Confere a assinatura do webhook (padrão Svix, usado pelo Resend).
 * O conteúdo assinado é "id.timestamp.corpo"; a chave vem em base64 depois de "whsec_".
 */
export function verifyWebhook(
  secret: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  body: string,
  now: number = Date.now()
): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;

  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(now / 1000 - seconds) > TOLERANCE_SECONDS) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = Buffer.from(
    createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64")
  );

  // O cabeçalho pode trazer várias assinaturas: "v1,abc v1,def"
  return signature.split(" ").some((part) => {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) return false;
    const provided = Buffer.from(value);
    return provided.length === expected.length && timingSafeEqual(provided, expected);
  });
}

export interface ResendEvent {
  type: string;
  created_at?: string;
  data?: {
    email_id?: string;
    to?: string[] | string;
    click?: { link?: string };
  };
}

const FIELD: Record<string, "deliveredAt" | "openedAt" | "clickedAt" | "bouncedAt" | "complainedAt"> = {
  "email.delivered": "deliveredAt",
  "email.opened": "openedAt",
  "email.clicked": "clickedAt",
  "email.bounced": "bouncedAt",
  "email.complained": "complainedAt",
};

/**
 * Registra um evento do Resend no envio correspondente.
 * Devolução definitiva ou denúncia de spam desativa o assinante, mesmo em emails
 * que não são edição (confirmação, retorno): insistir nesses endereços derruba a reputação.
 */
export async function applyResendEvent(event: ResendEvent): Promise<void> {
  const field = FIELD[event.type];
  if (!field) return;

  const when = event.created_at ? new Date(event.created_at) : new Date();
  const at = Number.isNaN(when.getTime()) ? new Date() : when;
  const emailId = event.data?.email_id;

  if (emailId) {
    const delivery = await prisma.delivery.findUnique({ where: { resendId: emailId } });
    if (delivery) {
      // Guarda só a primeira ocorrência de cada tipo
      if (!delivery[field]) {
        await prisma.delivery.update({ where: { id: delivery.id }, data: { [field]: at } });
      }
      const link = event.data?.click?.link;
      if (event.type === "email.clicked" && link) {
        await prisma.click.upsert({
          where: { deliveryId_url: { deliveryId: delivery.id, url: link.slice(0, 2000) } },
          update: {},
          create: { deliveryId: delivery.id, url: link.slice(0, 2000) },
        });
      }
    }
  }

  if (event.type === "email.bounced" || event.type === "email.complained") {
    const to = event.data?.to;
    const emails = (Array.isArray(to) ? to : to ? [to] : []).map(normalizeEmail);
    if (emails.length > 0) {
      await prisma.subscriber.updateMany({ where: { email: { in: emails } }, data: { active: false } });
    }
  }
}
