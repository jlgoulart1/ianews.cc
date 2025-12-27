import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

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
