"use client";

import { useState } from "react";
import Link from "next/link";
import { RetroGrid } from "@/components/RetroGrid";

export default function FeedbackPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus("idle");
    setErrorMessage("");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data.error || "Erro ao enviar feedback");
        return;
      }

      setStatus("success");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMessage("Erro de conexão");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex flex-col items-center px-6 py-16 relative z-10">
        <div className="max-w-lg w-full">
          <Link
            href="/"
            className="inline-block px-5 py-2 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in text-amber-400"
            style={{
              background: "rgba(255, 176, 0, 0.1)",
              border: "1px solid rgba(255, 176, 0, 0.3)",
            }}
          >
            ← voltar
          </Link>

          <h1
            className="mt-8 text-3xl sm:text-4xl font-bold tracking-tight animate-in text-amber-100"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            FEEDBACK
          </h1>

          <p className="mt-3 text-lg animate-in delay-1 text-amber-200/60">
            Sua opinião é importante para nós.
          </p>

          {status === "success" ? (
            <div
              className="mt-8 p-6 rounded-2xl animate-in delay-2"
              style={{
                background: "rgba(34, 197, 94, 0.1)",
                border: "1px solid rgba(34, 197, 94, 0.3)",
              }}
            >
              <p className="text-green-400 font-medium">
                Obrigado pelo seu feedback!
              </p>
              <p className="mt-2 text-green-400/70 text-sm">
                Recebemos sua mensagem e iremos analisá-la com atenção.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-6 animate-in delay-2">
              {status === "error" && (
                <div
                  className="p-4 rounded-xl"
                  style={{
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    color: "#ef4444",
                  }}
                >
                  {errorMessage}
                </div>
              )}

              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium mb-2 text-amber-100"
                >
                  Nome (opcional)
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl outline-none transition-all focus:ring-2 focus:ring-amber-500/50"
                  style={{
                    background: "rgba(255, 176, 0, 0.1)",
                    border: "1px solid rgba(255, 176, 0, 0.3)",
                    color: "#e8e0c8",
                  }}
                  placeholder="Seu nome"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium mb-2 text-amber-100"
                >
                  Email (opcional)
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl outline-none transition-all focus:ring-2 focus:ring-amber-500/50"
                  style={{
                    background: "rgba(255, 176, 0, 0.1)",
                    border: "1px solid rgba(255, 176, 0, 0.3)",
                    color: "#e8e0c8",
                  }}
                  placeholder="seu@email.com"
                />
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-sm font-medium mb-2 text-amber-100"
                >
                  Mensagem *
                </label>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={5}
                  className="w-full px-4 py-3 rounded-xl outline-none resize-none transition-all focus:ring-2 focus:ring-amber-500/50"
                  style={{
                    background: "rgba(255, 176, 0, 0.1)",
                    border: "1px solid rgba(255, 176, 0, 0.3)",
                    color: "#e8e0c8",
                  }}
                  placeholder="Compartilhe suas sugestões, críticas ou elogios..."
                />
              </div>

              <button
                type="submit"
                disabled={loading || !message.trim()}
                className="w-full px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
                style={{
                  background: "rgba(255, 176, 0, 0.2)",
                  border: "1px solid rgba(255, 176, 0, 0.4)",
                  color: "#ffb000",
                }}
              >
                {loading ? "Enviando..." : "Enviar Feedback"}
              </button>
            </form>
          )}

          <p className="mt-12 text-xs animate-in delay-3 text-amber-200/40">
            selecionado e revisado por humanos
          </p>
        </div>
      </main>
    </>
  );
}
