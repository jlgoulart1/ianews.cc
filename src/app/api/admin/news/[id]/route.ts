import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { parseNewsInput } from "@/lib/news-input";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

async function isLockedBySentEdition(id: string): Promise<boolean | null> {
  const news = await prisma.news.findUnique({
    where: { id },
    select: { newsletter: { select: { status: true } } },
  });
  if (!news) return null;
  return news.newsletter?.status === "sent" || news.newsletter?.status === "sending";
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const locked = await isLockedBySentEdition(id);
    if (locked === null) {
      return NextResponse.json({ error: "Notícia não encontrada" }, { status: 404 });
    }
    if (locked) {
      return NextResponse.json(
        { error: "Notícia de edição já enviada não pode ser alterada" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const input = parseNewsInput(body);
    if (typeof input === "string") {
      return NextResponse.json({ error: input }, { status: 400 });
    }

    // Salvar pelo painel conta como revisão: os avisos da verificação automática saem
    const news = await prisma.news.update({ where: { id }, data: { ...input, reviewNotes: null } });
    return NextResponse.json({ news });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Já existe uma notícia cadastrada com este link" },
        { status: 409 }
      );
    }
    console.error("Erro ao atualizar notícia:", error);
    return NextResponse.json({ error: "Erro ao atualizar notícia" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const locked = await isLockedBySentEdition(id);
    if (locked === null) {
      return NextResponse.json({ error: "Notícia não encontrada" }, { status: 404 });
    }
    if (locked) {
      return NextResponse.json(
        { error: "Notícia de edição já enviada não pode ser removida" },
        { status: 400 }
      );
    }

    await prisma.news.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao remover notícia:", error);
    return NextResponse.json({ error: "Erro ao remover notícia" }, { status: 500 });
  }
}
