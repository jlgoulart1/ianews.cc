import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const edition = await prisma.newsletter.findUnique({
      where: { id },
    });

    if (!edition) {
      return NextResponse.json(
        { error: "Edição não encontrada" },
        { status: 404 }
      );
    }

    // Buscar notícias que serão/foram incluídas na edição
    const referenceDate = edition.sentAt || new Date();
    const oneWeekAgo = new Date(referenceDate);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const news = await prisma.news.findMany({
      where: {
        publishedAt: { gte: oneWeekAgo, lte: referenceDate },
      },
      orderBy: { publishedAt: "desc" },
      take: 10,
    });

    return NextResponse.json({ edition, news });
  } catch (error) {
    console.error("Erro ao buscar edição:", error);
    return NextResponse.json(
      { error: "Erro ao buscar edição" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const {
      subject,
      status,
      isPublished,
      radarTitle,
      radarContent,
      curiosidadeTitle,
      curiosidadeContent,
    } = body;

    const edition = await prisma.newsletter.update({
      where: { id },
      data: {
        subject,
        status,
        isPublished,
        radarTitle,
        radarContent,
        curiosidadeTitle,
        curiosidadeContent,
      },
    });

    // Revalidar página de arquivo quando visibilidade mudar
    revalidatePath("/arquivo");

    return NextResponse.json({ edition });
  } catch (error) {
    console.error("Erro ao atualizar edição:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar edição" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;

    // Verificar se a edição já foi enviada
    const edition = await prisma.newsletter.findUnique({
      where: { id },
      select: { status: true },
    });

    if (edition?.status === "sent") {
      return NextResponse.json(
        { error: "Não é possível deletar uma edição já enviada" },
        { status: 400 }
      );
    }

    await prisma.newsletter.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao deletar edição:", error);
    return NextResponse.json(
      { error: "Erro ao deletar edição" },
      { status: 500 }
    );
  }
}
