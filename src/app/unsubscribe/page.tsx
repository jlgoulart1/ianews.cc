"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RetroGrid } from "@/components/RetroGrid";
import Link from "next/link";

export default function UnsubscribePage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const unsubscribe = async () => {
      if (!token) {
        if (!cancelled) {
          setStatus("error");
          setMessage("Link inválido ou expirado.");
        }
        return;
      }

      try {
        const response = await fetch("/api/newsletter/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await response.json();

        if (cancelled) return;

        if (response.ok) {
          setStatus("success");
          setMessage("Inscrição cancelada. Você não receberá mais emails.");
        } else {
          setStatus("error");
          setMessage(data.error || "Erro ao processar.");
        }
      } catch {
        if (cancelled) return;
        setStatus("error");
        setMessage("Erro de conexão.");
      }
    };

    unsubscribe();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex items-center justify-center px-6 relative z-10">
        <div className="max-w-2xl w-full text-center">
          {status === "success" ? (
            <>
              <div
                className="text-6xl sm:text-7xl mb-6 animate-in"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                👋
              </div>
              <h1
                className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight animate-in text-amber-100"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                ATÉ LOGO!
              </h1>
              <p className="mt-4 text-lg sm:text-xl animate-in delay-1 text-amber-200/60">
                Sua inscrição foi cancelada com sucesso.
              </p>
              <p className="mt-2 text-base animate-in delay-1 text-amber-200/40">
                Sentiremos sua falta. Você sempre pode voltar!
              </p>
              <Link
                href="/"
                className="inline-block mt-8 px-6 py-2.5 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in delay-2 text-amber-400"
                style={{
                  background: 'rgba(255, 176, 0, 0.1)',
                  border: '1px solid rgba(255, 176, 0, 0.3)',
                }}
              >
                voltar ao início
              </Link>
            </>
          ) : (
            <>
              <h1
                className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight animate-in text-amber-100"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                ✉️ CANCELAR INSCRIÇÃO
              </h1>

              <p className="mt-4 text-xl sm:text-2xl animate-in delay-1 text-amber-200/60">
                {status === "loading" ? "Processando seu cancelamento..." : "Sentiremos sua "}
                {status !== "loading" && (
                  <span className="font-semibold text-amber-400">falta</span>
                )}
                {status !== "loading" && "!"}
              </p>

              <div
                className="mt-10 p-8 rounded-3xl backdrop-blur-xl animate-in delay-2 max-w-md mx-auto"
                style={{
                  background: 'rgba(255, 176, 0, 0.05)',
                  border: '1px solid rgba(255, 176, 0, 0.2)',
                }}
              >
                {status === "loading" ? (
                  <p className="text-sm text-amber-200/50">
                    Aguarde um instante...
                  </p>
                ) : (
                  <p className="text-sm text-amber-200/50">
                    {message || "Não foi possível processar seu pedido."}
                  </p>
                )}
              </div>

              <Link
                href="/"
                className="inline-block mt-8 px-6 py-2.5 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in delay-3 text-amber-400"
                style={{
                  background: 'rgba(255, 176, 0, 0.1)',
                  border: '1px solid rgba(255, 176, 0, 0.3)',
                }}
              >
                ← voltar ao início
              </Link>

              <p className="mt-8 text-xs animate-in delay-3 text-amber-200/40">
                curadoria feita por humanos
              </p>
            </>
          )}
        </div>
      </main>
    </>
  );
}
