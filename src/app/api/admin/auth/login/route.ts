import {
  verifyCredentials,
  createSession,
  setSessionCookie,
} from "@/lib/admin-auth";
import { rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

function getClientIP(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp;
  }
  return "unknown";
}

export async function POST(request: Request) {
  try {
    // Rate limiting: 5 tentativas por minuto
    const ip = getClientIP(request);
    const limiter = await rateLimit(`admin:login:${ip}`, {
      limit: 5,
      windowMs: 60 * 1000,
    });

    // Teto global: trocar de IP não dá tentativas ilimitadas contra a senha
    const globalLimiter = await rateLimit("admin:login:global", { limit: 30, windowMs: 15 * 60 * 1000 });

    if (!limiter.success || !globalLimiter.success) {
      return NextResponse.json(
        {
          error: "Muitas tentativas de login. Tente novamente em 1 minuto.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Usuário e senha são obrigatórios" },
        { status: 400 }
      );
    }

    const isValid = await verifyCredentials(username, password);

    if (!isValid) {
      return NextResponse.json(
        { error: "Credenciais inválidas" },
        { status: 401 }
      );
    }

    // Criar sessão e definir cookie
    const token = await createSession();
    await setSessionCookie(token);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
