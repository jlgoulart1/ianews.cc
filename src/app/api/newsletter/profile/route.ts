import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { ROLES } from "@/lib/profile";
import { verifyConfirmToken } from "@/lib/unsubscribe-token";
import { NextResponse } from "next/server";


/** Resposta opcional à pergunta de cargo e setor, feita logo depois da confirmação. */
export async function POST(request: Request) {
  try {
    const limiter = await rateLimit(`profile:${getClientIP(request)}`, { limit: 10, windowMs: 60000 });
    if (!limiter.success) {
      return NextResponse.json({ error: "Muitas tentativas. Tente novamente em instantes." }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const email = verifyConfirmToken(typeof body.token === "string" ? body.token : "");
    if (!email) return NextResponse.json({ error: "Link inválido" }, { status: 400 });

    const role = ROLES.includes(body.role) ? (body.role as string) : null;
    const sector = typeof body.sector === "string" ? body.sector.trim().slice(0, 80) || null : null;

    await prisma.subscriber.updateMany({ where: { email }, data: { role, sector } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao salvar perfil:", error);
    return NextResponse.json({ error: "Erro ao processar" }, { status: 500 });
  }
}
