"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewEditionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [subject, setSubject] = useState("");
  const [radarTitle, setRadarTitle] = useState("No Meu Radar");
  const [radarContent, setRadarContent] = useState("");
  const [curiosidadeTitle, setCuriosidadeTitle] = useState("Curiosidade");
  const [curiosidadeContent, setCuriosidadeContent] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          radarTitle,
          radarContent,
          curiosidadeTitle,
          curiosidadeContent,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erro ao criar edição");
        return;
      }

      router.push(`/admin/editions/${data.edition.id}`);
    } catch {
      setError("Erro de conexão");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
          Nova Edição
        </h1>
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
          Crie uma nova edição da newsletter
        </p>
      </div>

      {error && (
        <div
          className="p-4 rounded-xl"
          style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "#ef4444",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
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
            placeholder="Ex: IA News - 28 de dezembro: 9 notícias da semana"
            className="w-full px-4 py-3 rounded-xl outline-none"
            style={{
              background: "rgba(255, 176, 0, 0.1)",
              border: "1px solid rgba(255, 176, 0, 0.3)",
              color: "#e8e0c8",
            }}
          />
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
              className="text-lg font-semibold bg-transparent outline-none"
              style={{ color: "#e8e0c8" }}
            />
          </div>
          <textarea
            value={radarContent}
            onChange={(e) => setRadarContent(e.target.value)}
            rows={6}
            placeholder="Compartilhe algo interessante que você viu sobre IA..."
            className="w-full px-4 py-3 rounded-xl outline-none resize-none"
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
              className="text-lg font-semibold bg-transparent outline-none"
              style={{ color: "#e8e0c8" }}
            />
          </div>
          <textarea
            value={curiosidadeContent}
            onChange={(e) => setCuriosidadeContent(e.target.value)}
            rows={6}
            placeholder="Explique um conceito de IA de forma didática..."
            className="w-full px-4 py-3 rounded-xl outline-none resize-none"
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
            onClick={() => router.back()}
            className="px-6 py-3 rounded-xl font-medium"
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              color: "rgba(232, 224, 200, 0.6)",
            }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
            style={{
              background: "rgba(255, 176, 0, 0.2)",
              border: "1px solid rgba(255, 176, 0, 0.4)",
              color: "#ffb000",
            }}
          >
            {loading ? "Criando..." : "Criar Edição"}
          </button>
        </div>
      </form>
    </div>
  );
}
