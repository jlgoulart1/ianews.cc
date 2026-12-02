import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
import { sendConfirmEmail } from "@/lib/subscriber-email";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // Rate limiting: 5 tentativas por minuto por IP
    const ip = getClientIP(request);
    const limiter = await rateLimit(`subscribe:${ip}`, { limit: 5, windowMs: 60000 });

    if (!limiter.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns segundos." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawEmail = body.email;

    // Campo-isca: pessoas não o veem; robôs que preenchem tudo caem aqui.
    // A resposta é de sucesso, para o robô não tentar de outro jeito.
    if (typeof body.website === "string" && body.website.trim() !== "") {
      return NextResponse.json({ success: true });
    }

    if (!isValidEmail(rawEmail)) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    const email = normalizeEmail(rawEmail);

    // Indicação: vale só para inscrição nova, e ninguém indica a si mesmo
    const ref = typeof body.ref === "string" && /^[a-z0-9]{4,16}$/.test(body.ref) ? body.ref : null;
    const referrer = ref
      ? await prisma.subscriber.findUnique({ where: { referralCode: ref }, select: { id: true, email: true } })
      : null;

    const subscriber = await prisma.subscriber.upsert({
      where: { email },
      update: {},
      create: { email, referredById: referrer && referrer.email !== email ? referrer.id : null },
    });

    // Quem já confirmou e está ativo não recebe outro email.
    // A resposta é sempre a mesma, para não revelar quem já está inscrito.
    if (!subscriber.active || !subscriber.confirmedAt) {
      // No máximo 3 emails de confirmação por endereço a cada 24 horas: sem isso,
      // o formulário serviria para bombardear a caixa de terceiros usando o nosso domínio.
      const perEmail = await rateLimit(`confirm-email:${email}`, { limit: 3, windowMs: 24 * 60 * 60 * 1000 });
      if (perEmail.success) await sendConfirmEmail(email);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao processar inscrição:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
