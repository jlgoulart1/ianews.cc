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
        setMessage("Quase lá. Enviamos um email para você confirmar a inscrição.");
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
    <form onSubmit={handleSubmit}>
      <label htmlFor="email" className="sr-only">
        Seu email
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu@email.com"
          required
          disabled={status === "loading"}
          className="flex-1 rounded-lg border border-neutral-300 bg-white px-4 py-3 outline-none focus:border-neutral-900 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-lg bg-neutral-900 px-6 py-3 font-semibold text-white disabled:opacity-50"
        >
          {status === "loading" ? "Enviando..." : "Receber grátis"}
        </button>
      </div>
      {message && (
        <p role="status" className={`mt-3 text-[15px] ${status === "success" ? "text-green-800" : "text-red-700"}`}>
          {message}
        </p>
      )}
    </form>
  );
}
