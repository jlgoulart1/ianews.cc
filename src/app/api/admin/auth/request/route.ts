import { createMagicLinkToken, MAGIC_LINK_TTL_MINUTES } from "@/lib/admin-auth";
import { renderAdminMagicLinkEmail, renderAdminMagicLinkText } from "@/lib/email-template";
import { getClientIP, rateLimit } from "@/lib/rate-limit";
import { getResend } from "@/lib/resend";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
import { NextResponse } from "next/server";

const FROM = "IA News <newsletter@ianews.cc>";
const GENERIC_OK = {
  success: true,
  message: `Se este email estiver autorizado, enviamos um link de acesso válido por ${MAGIC_LINK_TTL_MINUTES} minutos.`,
};

/**
 * Solicita um link mágico de login para o painel administrativo.
 * Sempre responde com sucesso genérico para não revelar quais emails são administradores.
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIP(request);
    const perIp = await rateLimit(`admin:magic:ip:${ip}`, { limit: 5, windowMs: 60 * 1000 });
    if (!perIp.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns instantes." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (!isValidEmail(body.email)) {
      return NextResponse.json({ error: "Informe um email válido" }, { status: 400 });
    }

    const email = normalizeEmail(body.email);
    const perEmail = await rateLimit(`admin:magic:email:${email}`, {
      limit: 3,
      windowMs: 15 * 60 * 1000,
    });
    if (!perEmail.success) {
      return NextResponse.json(GENERIC_OK);
    }

    const created = await createMagicLinkToken(email);
    if (!created) {
      return NextResponse.json(GENERIC_OK);
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const verifyUrl = new URL("/api/admin/auth/verify", siteUrl);
    verifyUrl.searchParams.set("token", created.token);

    if (process.env.EMAIL_DRY_RUN === "1") {
      console.log(`[EMAIL_DRY_RUN] link mágico admin para ${created.email}: ${verifyUrl.toString()}`);
      return NextResponse.json(GENERIC_OK);
    }

    const params = { loginUrl: verifyUrl.toString(), expiresMinutes: MAGIC_LINK_TTL_MINUTES };
    const { error } = await getResend().emails.send({
      from: FROM,
      to: created.email,
      subject: "Seu link de acesso ao painel do IA News",
      html: renderAdminMagicLinkEmail(params),
      text: renderAdminMagicLinkText(params),
    });
    if (error) {
      console.error("Erro do Resend ao enviar link mágico:", error);
      return NextResponse.json({ error: "Não foi possível enviar o email agora" }, { status: 502 });
    }

    return NextResponse.json(GENERIC_OK);
  } catch (error) {
    console.error("Erro ao gerar link mágico:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
