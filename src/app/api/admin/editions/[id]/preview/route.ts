import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { applyDarkPreview, renderEditionEmail } from "@/lib/email-template";
import { getEditionNews } from "@/lib/send-edition";
import { NextResponse } from "next/server";

// HTML exato do email da edição, para a pré-visualização do painel
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  try {
    const { id } = await params;
    const edition = await prisma.newsletter.findUnique({ where: { id } });
    if (!edition) {
      return NextResponse.json({ error: "Edição não encontrada" }, { status: 404 });
    }
    const news = await getEditionNews(edition);
    const dark = new URL(request.url).searchParams.get("theme") === "dark";
    const rendered = renderEditionEmail({
      edition,
      news,
      unsubscribeUrl: "#",
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
      date: edition.sentAt && edition.status === "sent" ? edition.sentAt : (edition.scheduledFor ?? new Date()),
    });
    const html = dark ? applyDarkPreview(rendered) : rendered;
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  } catch (error) {
    console.error("Erro ao gerar pré-visualização:", error);
    return NextResponse.json({ error: "Erro ao gerar pré-visualização" }, { status: 500 });
  }
}
