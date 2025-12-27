import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { generateNewsletterIntro } from "@/lib/gemini";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // Verificar secret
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

    // Gerar introdução com IA
    const intro = await generateNewsletterIntro(news.length);

    // Montar HTML do email
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1a1a1a;">
  <h1 style="font-size: 24px; margin-bottom: 8px;">IA News</h1>
  <p style="color: #666; margin-bottom: 24px;">Seu resumo semanal de inteligência artificial</p>

  <p style="font-size: 16px; line-height: 1.6; color: #333;">${intro}</p>

  <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">

  ${news
    .map(
      (item, index) => `
    <div style="margin-bottom: 24px;">
      <p style="color: #666; font-size: 12px; margin-bottom: 4px;">
        ${item.source} · ${new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(item.publishedAt))}
      </p>
      <h2 style="font-size: 18px; margin: 0 0 8px 0;">
        <a href="${item.originalUrl}" style="color: #1a1a1a; text-decoration: none;">${index + 1}. ${item.title}</a>
      </h2>
      <p style="color: #444; font-size: 14px; line-height: 1.5; margin: 0;">${item.summary}</p>
      <a href="${item.originalUrl}" style="color: #666; font-size: 13px; text-decoration: underline;">Ler mais →</a>
    </div>
  `
    )
    .join("")}

  <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">

  <p style="color: #999; font-size: 12px; text-align: center;">
    Recebeu este email porque se inscreveu no IA News.<br>
    <a href="${process.env.NEXT_PUBLIC_SITE_URL}/unsubscribe" style="color: #999;">Cancelar inscrição</a>
  </p>
</body>
</html>
    `;

    const today = new Intl.DateTimeFormat("pt-BR", {
      day: "numeric",
      month: "long",
    }).format(new Date());

    const subject = `IA News - ${today}: ${news.length} notícias da semana`;

    // Enviar emails
    const emails = subscribers.map((s) => s.email);

    await getResend().emails.send({
      from: "IA News <onboarding@resend.dev>",
      to: emails,
      subject,
      html: htmlContent,
    });

    // Registrar envio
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
