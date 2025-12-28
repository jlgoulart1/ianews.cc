import {
  getSessionFromCookies,
  deleteSession,
  clearSessionCookie,
} from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const token = await getSessionFromCookies();

    if (token) {
      await deleteSession(token);
    }

    await clearSessionCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro no logout:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
