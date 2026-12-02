"use client";

import { useState } from "react";
import { Page } from "@/components/Page";

export default function FeedbackPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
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
        body: JSON.stringify({ name, email, message, website }),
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

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 outline-none focus:border-neutral-900";

  return (
    <Page>
      <h1 className="mt-12 text-[28px] font-bold leading-tight">Feedback</h1>
      <p className="mt-2 text-muted">Sugestões, críticas e elogios ajudam a melhorar o IA News.</p>

      {status === "success" ? (
        <p role="status" className="mt-8 text-green-800">
          Recebemos sua mensagem. Obrigado.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          {status === "error" && (
            <p role="alert" className="text-red-700">
              {errorMessage}
            </p>
          )}
          <div>
            <label htmlFor="name" className="mb-1.5 block text-[15px] font-semibold">
              Nome (opcional)
            </label>
            <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[15px] font-semibold">
              Email (opcional, se quiser resposta)
            </label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="message" className="mb-1.5 block text-[15px] font-semibold">
              Mensagem
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              rows={6}
              className={`${inputClass} resize-none`}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !message.trim()}
            className="rounded-lg bg-neutral-900 px-6 py-3 font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Enviando..." : "Enviar"}
          </button>
        </form>
      )}
    </Page>
  );
}
