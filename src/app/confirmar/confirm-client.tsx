"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// A confirmação acontece por POST disparado no navegador, e não ao abrir o link:
// assim, leitores de email que pré-carregam links não confirmam ninguém por engano.
export function ConfirmClient({ token }: { token: string | null }) {
  const [status, setStatus] = useState<"loading" | "success" | "error">(token ? "loading" : "error");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch("/api/newsletter/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => !cancelled && setStatus(res.ok ? "success" : "error"))
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const content = {
    loading: { emoji: "⏳", title: "CONFIRMANDO...", text: "Só um instante." },
    success: {
      emoji: "✅",
      title: "TUDO CERTO!",
      text: "Inscrição confirmada. Você vai receber o IA News todas as manhãs.",
    },
    error: {
      emoji: "⚠️",
      title: "LINK INVÁLIDO",
      text: "Não foi possível confirmar. Tente se inscrever de novo na página inicial.",
    },
  }[status];

  return (
    <main className="min-h-screen flex items-center justify-center px-6 relative z-10">
      <div className="max-w-2xl w-full text-center">
        <div className="text-6xl mb-6 animate-in">{content.emoji}</div>
        <h1
          className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight animate-in text-amber-100"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {content.title}
        </h1>
        <p className="mt-4 text-lg sm:text-xl animate-in delay-1 text-amber-200/60">{content.text}</p>
        <Link
          href={status === "success" ? "/arquivo" : "/"}
          className="inline-block mt-8 px-6 py-2.5 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in delay-2 text-amber-400"
          style={{ background: "rgba(255, 176, 0, 0.1)", border: "1px solid rgba(255, 176, 0, 0.3)" }}
        >
          {status === "success" ? "ler edições passadas" : "voltar ao início"}
        </Link>
      </div>
    </main>
  );
}
