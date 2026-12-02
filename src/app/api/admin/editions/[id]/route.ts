import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getEditionNews } from "@/lib/send-edition";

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

    // Notícias da edição (ordem do editor) e notícias ainda sem edição
    const [news, available] = await Promise.all([
      getEditionNews(edition),
      edition.status === "sent"
        ? Promise.resolve([])
        : prisma.news.findMany({
            where: { newsletterId: null },
            // Reservas do rascunho automático (têm história de origem) aparecem primeiro
            orderBy: [{ storyId: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
            take: 50,
          }),
    ]);

    return NextResponse.json({ edition, news, available });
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
    const body = await request.json().catch(() => ({}));

    const current = await prisma.newsletter.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!current) {
      return NextResponse.json({ error: "Edição não encontrada" }, { status: 404 });
    }
    if (current.status === "sending") {
      return NextResponse.json({ error: "Edição em envio" }, { status: 409 });
    }

    // Edição enviada: só a visibilidade no arquivo pode mudar
    if (current.status === "sent") {
      const edition = await prisma.newsletter.update({
        where: { id },
        data: { isPublished: Boolean(body.isPublished) },
      });
      revalidatePath("/arquivo");
      return NextResponse.json({ edition });
    }

    const data: Prisma.NewsletterUpdateInput = {};
    for (const field of [
      "subject",
      "intro",
      "radarTitle",
      "radarContent",
      "curiosidadeTitle",
      "curiosidadeContent",
      "toolName",
      "toolText",
      "toolUrl",
      "sponsorName",
      "sponsorText",
      "sponsorUrl",
    ] as const) {
      if (typeof body[field] === "string") data[field] = body[field];
    }
    if (typeof body.toolAffiliate === "boolean") data.toolAffiliate = body.toolAffiliate;
    if (data.subject !== undefined && !String(data.subject).trim()) {
      return NextResponse.json({ error: "O assunto não pode ficar vazio" }, { status: 400 });
    }

    // Agendamento: "scheduled" exige data; "draft" cancela o agendamento
    if (body.status === "scheduled") {
      const scheduledFor = new Date(String(body.scheduledFor));
      if (!body.scheduledFor || Number.isNaN(scheduledFor.getTime())) {
        return NextResponse.json({ error: "Informe a data do agendamento" }, { status: 400 });
      }
      data.status = "scheduled";
      data.scheduledFor = scheduledFor;
    } else if (body.status === "draft") {
      data.status = "draft";
      data.scheduledFor = null;
    }

    const newsIds: string[] | null = Array.isArray(body.newsIds)
      ? body.newsIds.filter((v: unknown): v is string => typeof v === "string")
      : null;

    const edition = await prisma.$transaction(async (tx) => {
      if (newsIds) {
        // Só aceita notícias livres ou já desta edição
        const allowed = await tx.news.findMany({
          where: { id: { in: newsIds }, OR: [{ newsletterId: null }, { newsletterId: id }] },
          select: { id: true },
        });
        const allowedIds = new Set(allowed.map((n) => n.id));
        const ordered = newsIds.filter((newsId) => allowedIds.has(newsId));

        await tx.news.updateMany({
          where: { newsletterId: id, id: { notIn: ordered } },
          data: { newsletterId: null, position: 0 },
        });
        for (const [position, newsId] of ordered.entries()) {
          await tx.news.update({
            where: { id: newsId },
            data: { newsletterId: id, position },
          });
        }
        data.newsCount = ordered.length;
      }

      return tx.newsletter.update({ where: { id }, data });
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

    if (edition?.status === "sent" || edition?.status === "sending") {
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
