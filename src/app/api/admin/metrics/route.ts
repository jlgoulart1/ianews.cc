import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET() {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const [
      totalSubscribers,
      activeSubscribers,
      totalNewsletters,
      totalNews,
      recentNewsletters,
    ] = await Promise.all([
      prisma.subscriber.count(),
      prisma.subscriber.count({ where: { active: true } }),
      prisma.newsletter.count(),
      prisma.news.count(),
      prisma.newsletter.findMany({
        orderBy: { sentAt: "desc" },
        take: 5,
        select: {
          id: true,
          subject: true,
          sentAt: true,
          newsCount: true,
        },
      }),
    ]);

    return NextResponse.json({
      subscribers: {
        total: totalSubscribers,
        active: activeSubscribers,
        inactive: totalSubscribers - activeSubscribers,
      },
      newsletters: {
        total: totalNewsletters,
        recent: recentNewsletters,
      },
      news: {
        total: totalNews,
      },
    });
  } catch (error) {
    console.error("Erro ao buscar métricas:", error);
    return NextResponse.json(
      { error: "Erro ao buscar métricas" },
      { status: 500 }
    );
  }
}
