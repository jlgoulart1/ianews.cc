import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { getEditionNews } from "@/lib/send-edition";
import { linkedinText, whatsappText } from "@/lib/social-text";
import { NextResponse } from "next/server";

/** Números de uma edição (entregas, aberturas, cliques por notícia) e textos para redes. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  try {
    const { id } = await params;
    const edition = await prisma.newsletter.findUnique({ where: { id } });
    if (!edition) return NextResponse.json({ error: "Edição não encontrada" }, { status: 404 });

    const [news, sent, delivered, opened, clicked, bounced, complained, clicks] = await Promise.all([
      getEditionNews(edition),
      prisma.delivery.count({ where: { newsletterId: id } }),
      prisma.delivery.count({ where: { newsletterId: id, deliveredAt: { not: null } } }),
      prisma.delivery.count({ where: { newsletterId: id, openedAt: { not: null } } }),
      prisma.delivery.count({ where: { newsletterId: id, clickedAt: { not: null } } }),
      prisma.delivery.count({ where: { newsletterId: id, bouncedAt: { not: null } } }),
      prisma.delivery.count({ where: { newsletterId: id, complainedAt: { not: null } } }),
      prisma.click.groupBy({
        by: ["url"],
        where: { delivery: { newsletterId: id } },
        _count: { url: true },
        orderBy: { _count: { url: "desc" } },
        take: 20,
      }),
    ]);

    const titles = new Map(news.map((n) => [n.originalUrl, n.title]));
    const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ianews.cc").replace(/\/$/, "");
    const editionUrl = `${site}/arquivo/${edition.editionNumber ?? edition.id}`;
    const when = edition.sentAt ?? edition.scheduledFor ?? new Date();

    return NextResponse.json({
      metrics: {
        sent,
        delivered,
        opened,
        clicked,
        bounced,
        complained,
        clicks: clicks.map((c) => ({ url: c.url, title: titles.get(c.url) ?? null, count: c._count.url })),
      },
      social: {
        linkedin: linkedinText(news, editionUrl, when),
        whatsapp: whatsappText(news, editionUrl, when),
      },
    });
  } catch (error) {
    console.error("Erro ao buscar métricas:", error);
    return NextResponse.json({ error: "Erro ao buscar métricas" }, { status: 500 });
  }
}
