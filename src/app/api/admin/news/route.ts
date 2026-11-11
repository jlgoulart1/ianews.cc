import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { parseNewsInput } from "@/lib/news-input";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const news = await prisma.news.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { newsletter: { select: { editionNumber: true, status: true } } },
    });
    return NextResponse.json({ news });
  } catch (error) {
    console.error("Erro ao buscar notícias:", error);
    return NextResponse.json({ error: "Erro ao buscar notícias" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const input = parseNewsInput(body);
    if (typeof input === "string") {
      return NextResponse.json({ error: input }, { status: 400 });
    }

    const news = await prisma.news.create({ data: input });
    return NextResponse.json({ news }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Já existe uma notícia cadastrada com este link" },
        { status: 409 }
      );
    }
    console.error("Erro ao criar notícia:", error);
    return NextResponse.json({ error: "Erro ao criar notícia" }, { status: 500 });
  }
}
