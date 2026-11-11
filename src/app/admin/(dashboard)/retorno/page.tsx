"use client";

import { useCallback, useEffect, useState } from "react";
import { amberButton, card, faint, field, greenButton, messageBox, muted, text } from "@/components/admin/styles";

interface Status {
  subject: string;
  pending: number;
  awaitingAnswer: number;
  confirmed: number;
  inactive: number;
}

export default function RetornoPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [testEmail, setTestEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/return");
    if (res.ok) setStatus(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const post = async (action: string, body: object, ok: (data: { sent?: number; failed?: number }) => string) => {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/return", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      setMessage(res.ok ? { type: "success", text: ok(data) } : { type: "error", text: data.error || "Erro" });
      load();
    } catch {
      setMessage({ type: "error", text: "Erro de conexão" });
    } finally {
      setBusy(null);
    }
  };

  const handleSend = () => {
    if (!status || status.pending === 0) return;
    if (!confirm(`Enviar o email de retorno para ${status.pending} assinantes? Cada um recebe uma única vez.`)) return;
    post("send", { confirm: "ENVIAR" }, (d) => `Enviado para ${d.sent} assinantes.${d.failed ? ` ${d.failed} falharam.` : ""}`);
  };

  const stat = (label: string, value: number | undefined, hint: string) => (
    <div className="p-5 rounded-2xl" style={card}>
      <p className="text-sm" style={{ color: muted }}>{label}</p>
      <p className="text-3xl font-bold" style={{ color: "#ffb000" }}>{value ?? "…"}</p>
      <p className="text-xs mt-1" style={{ color: faint }}>{hint}</p>
    </div>
  );

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: text }}>Email de retorno</h1>
        <p style={{ color: muted }}>
          Pergunta à base antiga se quer continuar recebendo. Só quem clicar em &quot;Sim&quot; recebe as edições.
        </p>
      </div>

      {message && <div className="p-4 rounded-xl" style={messageBox(message.type)}>{message.text}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stat("A enviar", status?.pending, "ainda não receberam")}
        {stat("Sem resposta", status?.awaitingAnswer, "receberam e não clicaram")}
        {stat("Confirmados", status?.confirmed, "recebem as edições")}
        {stat("Cancelados", status?.inactive, "não recebem nada")}
      </div>

      <div className="p-6 rounded-2xl space-y-4" style={card}>
        <p className="text-sm" style={{ color: muted }}>
          Assunto: <span style={{ color: text }}>{status?.subject}</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="seu@email.com"
            className="flex-1 min-w-[200px] px-4 py-3 rounded-xl outline-none"
            style={field}
          />
          <button
            onClick={() => post("test", { testEmail }, () => `Teste enviado para ${testEmail}.`)}
            disabled={busy !== null || !testEmail}
            className="px-6 py-3 rounded-xl font-medium disabled:opacity-50"
            style={amberButton}
          >
            {busy === "test" ? "Enviando..." : "Enviar teste para mim"}
          </button>
          <button
            onClick={handleSend}
            disabled={busy !== null || !status || status.pending === 0}
            className="px-6 py-3 rounded-xl font-medium disabled:opacity-50"
            style={greenButton}
          >
            {busy === "send" ? "Enviando..." : `📧 Enviar para ${status?.pending ?? 0}`}
          </button>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden" style={card}>
        <p className="px-6 py-3 text-sm" style={{ color: muted }}>Pré-visualização</p>
        <iframe src="/api/admin/return?preview=1" title="Pré-visualização do email de retorno" className="w-full" style={{ height: 760, border: 0, background: "#0f0f0a" }} />
      </div>
    </div>
  );
}
