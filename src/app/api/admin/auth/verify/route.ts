import { consumeMagicLinkToken, createSession, setSessionCookie } from "@/lib/admin-auth";
import { getClientIP, rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

/**
 * Valida o link mágico de acesso único, cria a sessão administrativa e redireciona ao painel.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const loginErrorUrl = new URL("/admin/login?erro=link-invalido", url.origin);

  const limiter = await rateLimit(`admin:verify:${getClientIP(request)}`, {
    limit: 15,
    windowMs: 60 * 1000,
  });
  if (!limiter.success) {
    return NextResponse.redirect(loginErrorUrl, 303);
  }

  const token = url.searchParams.get("token") ?? "";
  const ok = await consumeMagicLinkToken(token);
  if (!ok) {
    return NextResponse.redirect(loginErrorUrl, 303);
  }

  const sessionToken = await createSession();
  await setSessionCookie(sessionToken);

  return NextResponse.redirect(new URL("/admin", url.origin), 303);
}
