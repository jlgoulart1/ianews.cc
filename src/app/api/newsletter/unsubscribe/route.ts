import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // Rate limiting: 5 tentativas por minuto por IP
    const ip = getClientIP(request);
    const limiter = rateLimit(`unsubscribe:${ip}`, { limit: 5, windowMs: 60000 });

    if (!limiter.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns segundos." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawEmail = body.email;

    if (!isValidEmail(rawEmail)) {
      return NextResponse.json({ error: "Email inválido" }, { status: 400 });
    }

    const email = normalizeEmail(rawEmail);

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
