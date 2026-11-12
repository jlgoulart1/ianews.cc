import { confirmSubscriber } from "@/lib/subscriber-email";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { verifyConfirmToken } from "@/lib/unsubscribe-token";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const limiter = await rateLimit(`confirm:${getClientIP(request)}`, { limit: 10, windowMs: 60000 });
    if (!limiter.success) {
      return NextResponse.json({ error: "Muitas tentativas. Tente novamente em instantes." }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const email = verifyConfirmToken(typeof body.token === "string" ? body.token : "");
    if (!email) {
      return NextResponse.json({ error: "Link inválido" }, { status: 400 });
    }

    // Confirma e reativa; não revela se o email existia
    await confirmSubscriber(email);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao confirmar inscrição:", error);
    return NextResponse.json({ error: "Erro ao processar" }, { status: 500 });
  }
}
