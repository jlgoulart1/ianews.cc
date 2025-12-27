"use client";

import { useState } from "react";
import { RetroGrid } from "@/components/RetroGrid";
import Link from "next/link";

export default function UnsubscribePage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");

    try {
      const response = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus("success");
        setMessage("Inscrição cancelada. Você não receberá mais emails.");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.error || "Erro ao processar.");
      }
    } catch {
      setStatus("error");
      setMessage("Erro de conexão.");
    }
  };

  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex items-center justify-center px-6 py-16 relative z-10">
        <div className="max-w-lg w-full">
          <Link
            href="/"
            className="inline-block px-5 py-2 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in text-amber-400"
            style={{
              background: 'rgba(255, 176, 0, 0.1)',
              border: '1px solid rgba(255, 176, 0, 0.3)',
            }}
          >
            ← voltar
          </Link>

          <div className="text-center mt-10">
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight animate-in text-amber-100"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              CANCELAR INSCRIÇÃO
            </h1>
            <p className="mt-4 text-lg animate-in delay-1 text-amber-200/60">
              Sentiremos sua falta! Confirme seu email para cancelar a newsletter.
            </p>
          </div>

          <div
            className="mt-10 p-8 rounded-3xl backdrop-blur-xl animate-in delay-2"
            style={{
              background: 'rgba(255, 176, 0, 0.05)',
              border: '1px solid rgba(255, 176, 0, 0.2)',
            }}
          >
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  disabled={status === "loading" || status === "success"}
                  className="flex-1 px-5 py-3.5 text-base rounded-full outline-none transition-all disabled:opacity-50 placeholder:text-amber-400/50 text-amber-400 backdrop-blur-xl"
                  style={{
                    border: '1px solid rgba(255, 176, 0, 0.3)',
                    background: 'rgba(255, 176, 0, 0.05)',
                  }}
                />
                <button
                  type="submit"
                  disabled={status === "loading" || status === "success"}
                  className="px-7 py-3.5 text-base font-medium rounded-full transition-all duration-200 hover:bg-red-500/30 hover:scale-105 disabled:opacity-50 backdrop-blur-xl text-red-400"
                  style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                  }}
                >
                  {status === "loading" ? "..." : "cancelar"}
                </button>
              </div>

              {message && (
                <p
                  className="text-sm text-center mt-2"
                  style={{ color: status === "success" ? "#4ade80" : "#f87171" }}
                >
                  {message}
                </p>
              )}
            </form>
          </div>

          <p className="mt-8 text-center text-xs animate-in delay-3 text-amber-200/40">
            curadoria feita por humanos
          </p>
        </div>
      </main>
    </>
  );
}
