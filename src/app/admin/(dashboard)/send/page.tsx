"use client";

import { useState } from "react";

export default function SendPage() {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
    data?: { sent?: number; newsCount?: number };
  } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleSend = async () => {
    if (!confirmed) {
      setConfirmed(true);
      return;
    }

    setSending(true);
    setResult(null);

    try {
      const res = await fetch("/api/admin/newsletter/send", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        setResult({
          type: "error",
          message: data.error || "Erro ao enviar newsletter",
        });
        return;
      }

      setResult({
        type: "success",
        message: "Newsletter enviada com sucesso!",
        data: {
          sent: data.sent,
          newsCount: data.newsCount,
        },
      });
    } catch {
      setResult({
        type: "error",
        message: "Erro de conexão. Tente novamente.",
      });
    } finally {
      setSending(false);
      setConfirmed(false);
    }
  };

  const handleCancel = () => {
    setConfirmed(false);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
          Enviar Newsletter
        </h1>
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
          Dispare a newsletter manualmente para todos os subscribers ativos
        </p>
      </div>

      <div
        className="p-8 rounded-2xl"
        style={{
          background: "rgba(255, 176, 0, 0.05)",
          border: "1px solid rgba(255, 176, 0, 0.15)",
        }}
      >
        <div className="text-center space-y-6">
          <div className="text-6xl">📧</div>

          {result && (
            <div
              className="p-4 rounded-xl"
              style={{
                background:
                  result.type === "success"
                    ? "rgba(34, 197, 94, 0.1)"
                    : "rgba(239, 68, 68, 0.1)",
                border: `1px solid ${
                  result.type === "success"
                    ? "rgba(34, 197, 94, 0.3)"
                    : "rgba(239, 68, 68, 0.3)"
                }`,
                color: result.type === "success" ? "#22c55e" : "#ef4444",
              }}
            >
              <p className="font-medium">{result.message}</p>
              {result.data && (
                <p className="text-sm mt-2 opacity-80">
                  {result.data.sent} emails enviados • {result.data.newsCount}{" "}
                  notícias incluídas
                </p>
              )}
            </div>
          )}

          {!confirmed ? (
            <>
              <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
                Isso irá enviar a newsletter com as notícias da última semana
                <br />
                para todos os subscribers ativos.
              </p>
              <button
                onClick={handleSend}
                disabled={sending}
                className="px-8 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
                style={{
                  background: "rgba(255, 176, 0, 0.2)",
                  border: "1px solid rgba(255, 176, 0, 0.4)",
                  color: "#ffb000",
                }}
              >
                Enviar Newsletter
              </button>
            </>
          ) : (
            <>
              <p
                className="font-medium"
                style={{ color: "#ffb000" }}
              >
                Tem certeza que deseja enviar a newsletter agora?
              </p>
              <div className="flex justify-center gap-4">
                <button
                  onClick={handleCancel}
                  className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02]"
                  style={{
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    color: "#ef4444",
                  }}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSend}
                  disabled={sending}
                  className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
                  style={{
                    background: "rgba(34, 197, 94, 0.2)",
                    border: "1px solid rgba(34, 197, 94, 0.4)",
                    color: "#22c55e",
                  }}
                >
                  {sending ? "Enviando..." : "Confirmar Envio"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div
        className="p-4 rounded-xl"
        style={{
          background: "rgba(255, 176, 0, 0.03)",
          border: "1px solid rgba(255, 176, 0, 0.1)",
        }}
      >
        <p className="text-sm" style={{ color: "rgba(232, 224, 200, 0.5)" }}>
          💡 O envio automático está configurado para domingos às 12:00 (BRT).
          Use este botão apenas para envios manuais fora do cronograma.
        </p>
      </div>
    </div>
  );
}
