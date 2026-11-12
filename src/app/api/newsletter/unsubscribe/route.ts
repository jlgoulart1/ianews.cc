import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe-token";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // Rate limiting: 5 tentativas por minuto por IP
    const ip = getClientIP(request);
    const limiter = await rateLimit(`unsubscribe:${ip}`, { limit: 5, windowMs: 60000 });

    if (!limiter.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns segundos." },
        { status: 429 }
      );
    }

    // O token vem no corpo (página de cancelamento) ou na URL
    // (cancelamento em um clique via cabeçalho List-Unsubscribe).
    const queryToken = new URL(request.url).searchParams.get("token");
    const body = queryToken ? {} : await request.json().catch(() => ({}));
    const token = queryToken ?? (typeof body.token === "string" ? body.token : "");
    const email = verifyUnsubscribeToken(token);

    if (!email) {
      return NextResponse.json({ error: "Link inválido" }, { status: 400 });
    }

    // Tenta atualizar o subscriber se existir
    // Não revelamos se o email existe ou não (prevenção de enumeração)
    await prisma.subscriber.updateMany({
      where: { email, active: true },
      data: { active: false },
    });

    // Sempre retorna sucesso para não revelar se email existe
    return NextResponse.json({
      success: true,
      message: "Se este email estava inscrito, a inscrição foi cancelada."
    });
  } catch (error) {
    console.error("Erro ao cancelar inscrição:", error);
    return NextResponse.json({ error: "Erro ao processar" }, { status: 500 });
  }
}
