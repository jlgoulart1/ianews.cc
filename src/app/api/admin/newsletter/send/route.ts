import { isAuthenticated } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function POST() {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    // Chamar a rota original de envio internamente
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      return NextResponse.json(
        { error: "CRON_SECRET não configurado" },
        { status: 500 }
      );
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const response = await fetch(
      `${siteUrl}/api/newsletter/send?secret=${cronSecret}`,
      {
        method: "POST",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Erro ao enviar newsletter" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Erro ao enviar newsletter:", error);
    return NextResponse.json(
      { error: "Erro ao enviar newsletter" },
      { status: 500 }
    );
  }
}
