import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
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

    // Verificar se já existe
    const existing = await prisma.subscriber.findUnique({
      where: { email },
    });

    if (existing) {
      if (existing.active) {
        return NextResponse.json(
          { error: "Este email já está inscrito" },
          { status: 400 }
        );
      }
      // Reativar inscrição
      await prisma.subscriber.update({
        where: { email },
        data: { active: true },
      });
      return NextResponse.json({ success: true, reactivated: true });
    }

    // Criar nova inscrição
    await prisma.subscriber.create({
      data: { email },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao processar inscrição:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
