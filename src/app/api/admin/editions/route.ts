import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET() {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const editions = await prisma.newsletter.findMany({
      orderBy: { editionNumber: "desc" },
    });

    return NextResponse.json({ editions });
  } catch (error) {
    console.error("Erro ao buscar edições:", error);
    return NextResponse.json(
      { error: "Erro ao buscar edições" },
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
    const { subject, intro, radarTitle, radarContent, curiosidadeTitle, curiosidadeContent } = body;

    // Buscar próximo número de edição
    const lastEdition = await prisma.newsletter.findFirst({
      orderBy: { editionNumber: "desc" },
      select: { editionNumber: true },
    });

    const nextNumber = (lastEdition?.editionNumber || 0) + 1;

    const edition = await prisma.newsletter.create({
      data: {
        editionNumber: nextNumber,
        subject: subject || `Edição #${nextNumber}`,
        status: "draft",
        intro,
        radarTitle,
        radarContent,
        curiosidadeTitle,
        curiosidadeContent,
      },
    });

    return NextResponse.json({ edition });
  } catch (error) {
    console.error("Erro ao criar edição:", error);
    return NextResponse.json(
      { error: "Erro ao criar edição" },
      { status: 500 }
    );
  }
}
