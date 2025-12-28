"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";

interface Edition {
  id: string;
  editionNumber: number;
  subject: string;
  status: string;
  isPublished: boolean;
  sentAt: string | null;
  radarTitle: string | null;
  radarContent: string | null;
  curiosidadeTitle: string | null;
  curiosidadeContent: string | null;
}

interface News {
  id: string;
  title: string;
  summary: string;
  source: string;
  originalUrl: string;
  publishedAt: string;
}

export default function EditEditionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [edition, setEdition] = useState<Edition | null>(null);
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [subject, setSubject] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [radarTitle, setRadarTitle] = useState("");
  const [radarContent, setRadarContent] = useState("");
  const [curiosidadeTitle, setCuriosidadeTitle] = useState("");
  const [curiosidadeContent, setCuriosidadeContent] = useState("");

  useEffect(() => {
    fetchEdition();
  }, [id]);

  const fetchEdition = async () => {
    try {
      const res = await fetch(`/api/admin/editions/${id}`);
      const data = await res.json();

      if (!res.ok) {
        router.push("/admin/editions");
        return;
      }

      const e = data.edition;
      setEdition(e);
      setNews(data.news || []);
      setSubject(e.subject);
      setIsPublished(e.isPublished);
      setRadarTitle(e.radarTitle || "No Meu Radar");
      setRadarContent(e.radarContent || "");
      setCuriosidadeTitle(e.curiosidadeTitle || "Curiosidade");
      setCuriosidadeContent(e.curiosidadeContent || "");
    } catch (error) {
      console.error("Erro ao buscar edição:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/editions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          isPublished,
          radarTitle,
          radarContent,
          curiosidadeTitle,
          curiosidadeContent,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Erro ao salvar" });
        return;
      }

      setMessage({ type: "success", text: "Edição salva com sucesso!" });
      fetchEdition();
    } catch {
      setMessage({ type: "error", text: "Erro de conexão" });
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    if (
      !confirm(
        "Tem certeza que deseja enviar esta edição agora? Esta ação não pode ser desfeita."
      )
    ) {
      return;
    }

    setSending(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/editions/${id}/send`, {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erro ao enviar" });
        return;
      }

      setMessage({
        type: "success",
        text: `Edição enviada! ${data.sent} emails, ${data.newsCount} notícias.`,
      });
      fetchEdition();
    } catch {
      setMessage({ type: "error", text: "Erro de conexão" });
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Tem certeza que deseja deletar esta edição?")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/editions/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Erro ao deletar" });
        return;
      }

      router.push("/admin/editions");
    } catch {
      setMessage({ type: "error", text: "Erro de conexão" });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>Carregando...</p>
      </div>
    );
  }

  if (!edition) {
    return null;
  }

  const isSent = edition.status === "sent";

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
              Edição #{edition.editionNumber}
            </h1>
            {isSent && (
              <span
                className="px-3 py-1 rounded-full text-xs font-medium"
                style={{
                  background: "rgba(34, 197, 94, 0.1)",
                  color: "#22c55e",
                }}
              >
                Enviada
              </span>
            )}
          </div>
          <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
            {isSent
              ? `Enviada em ${new Intl.DateTimeFormat("pt-BR", {
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(edition.sentAt!))}`
              : "Edite os detalhes da edição"}
          </p>
        </div>
        {!isSent && (
          <button
            onClick={handleDelete}
            className="px-4 py-2 rounded-xl text-sm transition-all hover:scale-[1.02]"
            style={{
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#ef4444",
            }}
          >
            Deletar
          </button>
        )}
      </div>

      {message && (
        <div
          className="p-4 rounded-xl"
          style={{
            background:
              message.type === "success"
                ? "rgba(34, 197, 94, 0.1)"
                : "rgba(239, 68, 68, 0.1)",
            border: `1px solid ${
              message.type === "success"
                ? "rgba(34, 197, 94, 0.3)"
                : "rgba(239, 68, 68, 0.3)"
            }`,
            color: message.type === "success" ? "#22c55e" : "#ef4444",
          }}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-6">
        {/* Subject */}
        <div
          className="p-6 rounded-2xl"
          style={{
            background: "rgba(255, 176, 0, 0.05)",
            border: "1px solid rgba(255, 176, 0, 0.15)",
          }}
        >
          <label
            className="block text-sm font-medium mb-2"
            style={{ color: "#e8e0c8" }}
          >
            Assunto do Email
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={isSent}
            className="w-full px-4 py-3 rounded-xl outline-none disabled:opacity-50"
            style={{
              background: "rgba(255, 176, 0, 0.1)",
              border: "1px solid rgba(255, 176, 0, 0.3)",
              color: "#e8e0c8",
            }}
          />
        </div>

        {/* Notícias */}
        <div
          className="p-6 rounded-2xl"
          style={{
            background: "rgba(255, 176, 0, 0.05)",
            border: "1px solid rgba(255, 176, 0, 0.15)",
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📰</span>
              <h3 className="text-lg font-semibold" style={{ color: "#e8e0c8" }}>
                Notícias ({news.length})
              </h3>
            </div>
            {!isSent && (
              <span className="text-xs" style={{ color: "rgba(232, 224, 200, 0.5)" }}>
                Últimos 7 dias
              </span>
            )}
          </div>
          {news.length === 0 ? (
            <p style={{ color: "rgba(232, 224, 200, 0.5)" }}>
              Nenhuma notícia encontrada para este período.
            </p>
          ) : (
            <div className="space-y-3">
              {news.map((item, index) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl"
                  style={{
                    background: "rgba(255, 176, 0, 0.08)",
                    border: "1px solid rgba(255, 176, 0, 0.2)",
                  }}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="text-xs font-bold px-2 py-1 rounded-full shrink-0"
                      style={{
                        background: "rgba(255, 176, 0, 0.2)",
                        color: "#ffb000",
                      }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs mb-1" style={{ color: "rgba(232, 224, 200, 0.5)" }}>
                        <span className="font-medium" style={{ color: "#ffb000" }}>{item.source}</span>
                        <span>•</span>
                        <span>
                          {new Intl.DateTimeFormat("pt-BR", {
                            day: "numeric",
                            month: "short",
                          }).format(new Date(item.publishedAt))}
                        </span>
                      </div>
                      <a
                        href={item.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium hover:underline"
                        style={{ color: "#e8e0c8" }}
                      >
                        {item.title}
                      </a>
                      <p className="mt-1 text-sm line-clamp-2" style={{ color: "rgba(232, 224, 200, 0.6)" }}>
                        {item.summary}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Visibilidade */}
        <div
          className="p-6 rounded-2xl"
          style={{
            background: "rgba(255, 176, 0, 0.05)",
            border: "1px solid rgba(255, 176, 0, 0.15)",
          }}
        >
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-5 h-5 rounded accent-amber-500"
            />
            <div>
              <span className="font-medium" style={{ color: "#e8e0c8" }}>
                Visível no arquivo
              </span>
              <p
                className="text-sm"
                style={{ color: "rgba(232, 224, 200, 0.5)" }}
              >
                Controla se a edição aparece na página de edições passadas.
              </p>
            </div>
          </label>
        </div>

        {/* No Meu Radar */}
        <div
          className="p-6 rounded-2xl"
          style={{
            background: "rgba(255, 176, 0, 0.05)",
            border: "1px solid rgba(255, 176, 0, 0.15)",
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">🔭</span>
            <input
              type="text"
              value={radarTitle}
              onChange={(e) => setRadarTitle(e.target.value)}
              disabled={isSent}
              className="text-lg font-semibold bg-transparent outline-none disabled:opacity-50"
              style={{ color: "#e8e0c8" }}
            />
          </div>
          <textarea
            value={radarContent}
            onChange={(e) => setRadarContent(e.target.value)}
            disabled={isSent}
            rows={6}
            className="w-full px-4 py-3 rounded-xl outline-none resize-none disabled:opacity-50"
            style={{
              background: "rgba(255, 176, 0, 0.1)",
              border: "1px solid rgba(255, 176, 0, 0.3)",
              color: "#e8e0c8",
            }}
          />
        </div>

        {/* Curiosidade */}
        <div
          className="p-6 rounded-2xl"
          style={{
            background: "rgba(255, 176, 0, 0.05)",
            border: "1px solid rgba(255, 176, 0, 0.15)",
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">💡</span>
            <input
              type="text"
              value={curiosidadeTitle}
              onChange={(e) => setCuriosidadeTitle(e.target.value)}
              disabled={isSent}
              className="text-lg font-semibold bg-transparent outline-none disabled:opacity-50"
              style={{ color: "#e8e0c8" }}
            />
          </div>
          <textarea
            value={curiosidadeContent}
            onChange={(e) => setCuriosidadeContent(e.target.value)}
            disabled={isSent}
            rows={6}
            className="w-full px-4 py-3 rounded-xl outline-none resize-none disabled:opacity-50"
            style={{
              background: "rgba(255, 176, 0, 0.1)",
              border: "1px solid rgba(255, 176, 0, 0.3)",
              color: "#e8e0c8",
            }}
          />
        </div>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => router.push("/admin/editions")}
            className="px-6 py-3 rounded-xl font-medium"
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              color: "rgba(232, 224, 200, 0.6)",
            }}
          >
            Voltar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
            style={{
              background: "rgba(255, 176, 0, 0.2)",
              border: "1px solid rgba(255, 176, 0, 0.4)",
              color: "#ffb000",
            }}
          >
            {saving ? "Salvando..." : "Salvar"}
          </button>
          {!isSent && (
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
              {sending ? "Enviando..." : "📧 Enviar Agora"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
