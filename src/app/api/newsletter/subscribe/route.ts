import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
import { sendConfirmEmail } from "@/lib/subscriber-email";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // Rate limiting: 5 tentativas por minuto por IP
    const ip = getClientIP(request);
    const limiter = rateLimit(`subscribe:${ip}`, { limit: 5, windowMs: 60000 });

    if (!limiter.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns segundos." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawEmail = body.email;

    if (!isValidEmail(rawEmail)) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    const email = normalizeEmail(rawEmail);

    const subscriber = await prisma.subscriber.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    // Quem já confirmou e está ativo não recebe outro email.
    // A resposta é sempre a mesma, para não revelar quem já está inscrito.
    if (!subscriber.active || !subscriber.confirmedAt) {
      await sendConfirmEmail(email);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao processar inscrição:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
