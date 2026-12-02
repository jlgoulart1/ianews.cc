import { createHmac, timingSafeEqual } from "crypto";
import { normalizeEmail } from "@/lib/validation";

const UNSUBSCRIBE_SECRET = process.env.UNSUBSCRIBE_SECRET;

function getSecret(): string {
  if (!UNSUBSCRIBE_SECRET) {
    throw new Error("UNSUBSCRIBE_SECRET não configurada");
  }
  return UNSUBSCRIBE_SECRET;
}

export function signUnsubscribeToken(email: string): string {
  const normalizedEmail = normalizeEmail(email);
  const payload = Buffer.from(normalizedEmail, "utf8").toString("base64url");
  const signature = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (signatureBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return null;
  }

  const email = Buffer.from(payload, "base64url").toString("utf8");
  return normalizeEmail(email);
}

// Token de confirmação de inscrição: mesma chave, com prefixo de propósito na assinatura,
// para que um token de cancelamento não sirva para confirmar (e vice-versa).
function confirmSignature(payload: string): string {
  return createHmac("sha256", getSecret()).update(`confirm:${payload}`).digest("base64url");
}

export function signConfirmToken(email: string): string {
  const payload = Buffer.from(normalizeEmail(email), "utf8").toString("base64url");
  return `${payload}.${confirmSignature(payload)}`;
}

export function verifyConfirmToken(token: string): string | null {
  if (!token || typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const provided = Buffer.from(signature);
  const expected = Buffer.from(confirmSignature(payload));
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  return normalizeEmail(Buffer.from(payload, "base64url").toString("utf8"));
}
