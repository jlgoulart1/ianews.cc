import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/validation";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "admin_session";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
export const MAGIC_LINK_TTL_MINUTES = 15;

// Hash da senha do admin (gerado com bcrypt cost 12)
const ADMIN_USERNAME = "admin";
// Legado: só vale enquanto nem ADMIN_EMAILS nem ADMIN_PASSWORD_HASH estiverem definidos.
// Assim que um deles for configurado em produção, o hash fixo deixa de ser aceito.
const LEGACY_PASSWORD_HASH = "$2b$12$HU9cCvXQ4PbGVZHJS5cq/u69mNQT2tnUDtoPqYW5ptLvG5w6jRvEq";

export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => normalizeEmail(e))
    .filter(Boolean);
}

export function isMagicLinkEnabled(): boolean {
  return getAdminEmails().length > 0;
}

export function isLegacyPasswordActive(): boolean {
  return !process.env.ADMIN_PASSWORD_HASH && !isMagicLinkEnabled();
}

export function isPasswordLoginEnabled(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD_HASH) || isLegacyPasswordActive();
}

export async function verifyCredentials(
  username: string,
  password: string
): Promise<boolean> {
  if (username !== ADMIN_USERNAME) {
    return false;
  }
  const hash = process.env.ADMIN_PASSWORD_HASH || (isLegacyPasswordActive() ? LEGACY_PASSWORD_HASH : null);
  if (!hash) return false;
  return bcrypt.compare(password, hash);
}

export function hashLoginToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Cria um token de uso único (15 min) para o email, se ele estiver em ADMIN_EMAILS.
 * Devolve null quando o email não é autorizado; a rota sempre responde igual.
 */
export async function createMagicLinkToken(
  rawEmail: string
): Promise<{ token: string; email: string } | null> {
  const email = normalizeEmail(rawEmail);
  if (!getAdminEmails().includes(email)) return null;

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MINUTES * 60 * 1000);

  await prisma.loginToken.create({
    data: { email, tokenHash: hashLoginToken(token), expiresAt },
  });

  // Limpa tokens vencidos de vez em quando
  if (Math.random() < 0.2) {
    prisma.loginToken.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
  }

  return { token, email };
}

/**
 * Consome um link mágico de forma atômica (uso único e dentro da validade).
 * Retorna true se o token era válido e foi consumido agora.
 */
export async function consumeMagicLinkToken(token: string): Promise<boolean> {
  if (!token || typeof token !== "string" || token.length > 200) return false;
  const now = new Date();
  const result = await prisma.loginToken.updateMany({
    where: {
      tokenHash: hashLoginToken(token),
      usedAt: null,
      expiresAt: { gt: now },
    },
    data: { usedAt: now },
  });
  return result.count === 1;
}

export async function createSession(): Promise<string> {
  // Garantir que o admin user existe no banco
  let adminUser = await prisma.adminUser.findUnique({
    where: { username: ADMIN_USERNAME },
  });

  if (!adminUser) {
    adminUser = await prisma.adminUser.create({
      data: {
        username: ADMIN_USERNAME,
        passwordHash: process.env.ADMIN_PASSWORD_HASH || LEGACY_PASSWORD_HASH,
      },
    });
  }

  // Gerar token de sessão seguro
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  // Criar sessão no banco
  await prisma.adminSession.create({
    data: {
      userId: adminUser.id,
      token,
      expiresAt,
    },
  });

  // Atualizar último login
  await prisma.adminUser.update({
    where: { id: adminUser.id },
    data: { lastLoginAt: new Date() },
  });

  return token;
}

export async function validateSession(token: string): Promise<boolean> {
  const session = await prisma.adminSession.findUnique({
    where: { token },
  });

  if (!session) {
    return false;
  }

  if (session.expiresAt < new Date()) {
    // Sessão expirada, deletar
    await prisma.adminSession.delete({ where: { id: session.id } });
    return false;
  }

  return true;
}

export async function deleteSession(token: string): Promise<void> {
  await prisma.adminSession.deleteMany({
    where: { token },
  });
}

export async function getSessionFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value || null;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000, // em segundos
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getSessionFromCookies();
  if (!token) {
    return false;
  }
  return validateSession(token);
}

// Limpar sessões expiradas (pode ser chamado periodicamente)
export async function cleanupExpiredSessions(): Promise<number> {
  const result = await prisma.adminSession.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  });
  return result.count;
}
