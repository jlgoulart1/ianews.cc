"use client";

import { useState } from "react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus("success");
        setMessage("Quase lá! Enviamos um email para você confirmar a inscrição.");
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu@email.com"
          required
          disabled={status === "loading"}
          className="flex-1 px-5 py-3.5 text-base rounded-full outline-none transition-all disabled:opacity-50 placeholder:text-amber-400/50 text-amber-400 backdrop-blur-xl"
          style={{
            border: '1px solid rgba(255, 176, 0, 0.3)',
            background: 'rgba(255, 176, 0, 0.05)',
          }}
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="px-7 py-3.5 text-base font-medium rounded-full transition-all duration-200 hover:bg-amber-500/30 hover:scale-105 disabled:opacity-50 backdrop-blur-xl text-amber-400"
          style={{
            background: 'rgba(255, 176, 0, 0.15)',
            border: '1px solid rgba(255, 176, 0, 0.4)',
          }}
        >
          {status === "loading" ? "..." : "quero ler"}
        </button>
      </div>

      {message && (
        <p
          className="text-sm"
          style={{ color: status === "success" ? "#16a34a" : "#dc2626" }}
        >
          {message}
        </p>
      )}
    </form>
  );
}
