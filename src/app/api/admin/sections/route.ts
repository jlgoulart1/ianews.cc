import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET() {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const sections = await prisma.newsletterSection.findMany({
      orderBy: { type: "asc" },
    });

    return NextResponse.json({ sections });
  } catch (error) {
    console.error("Erro ao buscar seções:", error);
    return NextResponse.json(
      { error: "Erro ao buscar seções" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { type, title, content } = body;

    if (!type || !title || !content) {
      return NextResponse.json(
        { error: "Tipo, título e conteúdo são obrigatórios" },
        { status: 400 }
      );
    }

    // Desativar seção anterior do mesmo tipo
    await prisma.newsletterSection.updateMany({
      where: { type, active: true },
      data: { active: false },
    });

    // Criar nova seção
    const section = await prisma.newsletterSection.create({
      data: {
        type,
        title,
        content,
        active: true,
      },
    });

    return NextResponse.json({ section });
  } catch (error) {
    console.error("Erro ao criar seção:", error);
    return NextResponse.json(
      { error: "Erro ao criar seção" },
      { status: 500 }
    );
  }
}
