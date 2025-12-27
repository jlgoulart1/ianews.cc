import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get("secret");

    if (secret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Buscar notícias da última semana
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const news = await prisma.news.findMany({
      where: {
        publishedAt: { gte: oneWeekAgo },
      },
      orderBy: { publishedAt: "desc" },
      take: 10,
    });

    if (news.length === 0) {
      return NextResponse.json({ message: "Nenhuma notícia para enviar" });
    }

    // Buscar subscribers ativos
    const subscribers = await prisma.subscriber.findMany({
      where: { active: true },
      select: { email: true },
    });

    if (subscribers.length === 0) {
      return NextResponse.json({ message: "Nenhum subscriber ativo" });
    }

    // Montar HTML do email - Estilo Retro Amber
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace; max-width: 600px; margin: 0 auto; padding: 0; background-color: #000000;">
  <div style="padding: 40px 24px; background-color: #000000;">

    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px;">
      <h1 style="font-size: 28px; font-weight: bold; color: #fbbf24; margin: 0 0 8px 0; letter-spacing: 2px;">
        ✉️ IA NEWS
      </h1>
      <p style="color: #b45309; font-size: 14px; margin: 0;">
        Seu resumo semanal de inteligência artificial
      </p>
    </div>

    <!-- Intro -->
    <div style="background-color: #0d0d0d; border: 1px solid #92400e; border-radius: 16px; padding: 20px; margin-bottom: 32px;">
      <p style="font-size: 15px; line-height: 1.6; color: #ca8a04; margin: 0; text-align: center;">
        Confira as <strong style="color: #fbbf24;">${news.length} principais notícias</strong> de IA desta semana.
      </p>
    </div>

    <!-- News Items -->
    ${news
      .map(
        (item, index) => `
    <div style="background-color: #0d0d0d; border: 1px solid #78350f; border-radius: 16px; padding: 20px; margin-bottom: 16px;">
      <p style="color: #b45309; font-size: 11px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">
        ${item.source} · ${new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(item.publishedAt))}
      </p>
      <h2 style="font-size: 17px; margin: 0 0 12px 0; line-height: 1.4;">
        <a href="${item.originalUrl}" style="color: #fbbf24; text-decoration: none;">${index + 1}. ${item.title}</a>
      </h2>
      <p style="color: #a16207; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">${item.summary}</p>
      <a href="${item.originalUrl}" style="color: #d97706; font-size: 13px; text-decoration: none;">
        Ler mais →
      </a>
    </div>
  `
      )
      .join("")}

    <!-- Divider -->
    <div style="border-top: 1px solid #78350f; margin: 32px 0;"></div>

    <!-- Footer -->
    <div style="text-align: center;">
      <p style="color: #92400e; font-size: 11px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">
        curadoria feita por humanos
      </p>
      <p style="color: #78350f; font-size: 11px; margin: 0;">
        Recebeu este email porque se inscreveu no IA News.<br>
        <a href="${process.env.NEXT_PUBLIC_SITE_URL}/unsubscribe" style="color: #92400e;">Cancelar inscrição</a>
      </p>
    </div>

  </div>
</body>
</html>
    `;

    const today = new Intl.DateTimeFormat("pt-BR", {
      day: "numeric",
      month: "long",
    }).format(new Date());

    const subject = `IA News - ${today}: ${news.length} notícias da semana`;

    const emails = subscribers.map((s) => s.email);

    await getResend().emails.send({
      from: "IA News <newsletter@ianews.cc>",
      to: emails,
      subject,
      html: htmlContent,
    });

    await prisma.newsletter.create({
      data: {
        subject,
        newsCount: news.length,
      },
    });

    return NextResponse.json({
      success: true,
      sent: emails.length,
      newsCount: news.length,
    });
  } catch (error) {
    console.error("Erro ao enviar newsletter:", error);
    return NextResponse.json(
      { error: "Erro ao enviar newsletter" },
      { status: 500 }
    );
  }
}
