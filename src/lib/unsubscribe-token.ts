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
