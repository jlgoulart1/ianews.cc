import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email é obrigatório" }, { status: 400 });
    }

    const subscriber = await prisma.subscriber.findUnique({
      where: { email },
    });

    if (!subscriber) {
      return NextResponse.json({ error: "Email não encontrado" }, { status: 404 });
    }

    await prisma.subscriber.update({
      where: { email },
      data: { active: false },
    });

    return NextResponse.json({ success: true, message: "Inscrição cancelada com sucesso" });
  } catch (error) {
    console.error("Erro ao cancelar inscrição:", error);
    return NextResponse.json({ error: "Erro ao processar" }, { status: 500 });
  }
}
