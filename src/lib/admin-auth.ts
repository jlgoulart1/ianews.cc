import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "admin_session";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

// Hash da senha do admin (gerado com bcrypt cost 12)
const ADMIN_USERNAME = "admin";
// ADMIN_PASSWORD_HASH (bcrypt) no ambiente tem prioridade; o valor fixo abaixo é legado
// e deve sair do código assim que a variável estiver configurada em produção.
const ADMIN_PASSWORD_HASH =
  process.env.ADMIN_PASSWORD_HASH ||
  "$2b$12$HU9cCvXQ4PbGVZHJS5cq/u69mNQT2tnUDtoPqYW5ptLvG5w6jRvEq";

export async function verifyCredentials(
  username: string,
  password: string
): Promise<boolean> {
  if (username !== ADMIN_USERNAME) {
    return false;
  }
  return bcrypt.compare(password, ADMIN_PASSWORD_HASH);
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
        passwordHash: ADMIN_PASSWORD_HASH,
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
