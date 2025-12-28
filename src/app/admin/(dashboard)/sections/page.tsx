"use client";

import { useState, useEffect } from "react";

interface Section {
  id: string;
  type: string;
  title: string;
  content: string;
  active: boolean;
  updatedAt: string;
}

export default function SectionsPage() {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Estado para edição
  const [radarContent, setRadarContent] = useState("");
  const [curiosidadeContent, setCuriosidadeContent] = useState("");

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    try {
      const res = await fetch("/api/admin/sections");
      const data = await res.json();
      setSections(data.sections || []);

      // Preencher campos com seções ativas
      const radar = data.sections?.find(
        (s: Section) => s.type === "radar" && s.active
      );
      const curiosidade = data.sections?.find(
        (s: Section) => s.type === "curiosidade" && s.active
      );

      if (radar) setRadarContent(radar.content);
      if (curiosidade) setCuriosidadeContent(curiosidade.content);
    } catch (error) {
      console.error("Erro ao buscar seções:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveSection = async (type: string, content: string) => {
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: type === "radar" ? "No Meu Radar" : "Curiosidade",
          content,
        }),
      });

      if (!res.ok) {
        throw new Error("Erro ao salvar");
      }

      setMessage({ type: "success", text: "Seção salva com sucesso!" });
      fetchSections();
    } catch {
      setMessage({ type: "error", text: "Erro ao salvar seção" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>Carregando...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
          Seções da Newsletter
        </h1>
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
          Edite o conteúdo das seções &quot;No Meu Radar&quot; e &quot;Curiosidade&quot;
        </p>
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
          <h2 className="text-lg font-semibold" style={{ color: "#e8e0c8" }}>
            No Meu Radar
          </h2>
        </div>
        <p
          className="text-sm mb-4"
          style={{ color: "rgba(232, 224, 200, 0.5)" }}
        >
          Compartilhe coisas interessantes que você viu na internet sobre IA.
        </p>
        <textarea
          value={radarContent}
          onChange={(e) => setRadarContent(e.target.value)}
          rows={8}
          className="w-full px-4 py-3 rounded-xl outline-none transition-all resize-none"
          style={{
            background: "rgba(255, 176, 0, 0.1)",
            border: "1px solid rgba(255, 176, 0, 0.3)",
            color: "#e8e0c8",
          }}
          placeholder="Digite o conteúdo da seção..."
        />
        <button
          onClick={() => saveSection("radar", radarContent)}
          disabled={saving}
          className="mt-4 px-6 py-2 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
          style={{
            background: "rgba(255, 176, 0, 0.2)",
            border: "1px solid rgba(255, 176, 0, 0.4)",
            color: "#ffb000",
          }}
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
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
          <h2 className="text-lg font-semibold" style={{ color: "#e8e0c8" }}>
            Curiosidade
          </h2>
        </div>
        <p
          className="text-sm mb-4"
          style={{ color: "rgba(232, 224, 200, 0.5)" }}
        >
          Explique conceitos de IA de forma didática para os leitores.
        </p>
        <textarea
          value={curiosidadeContent}
          onChange={(e) => setCuriosidadeContent(e.target.value)}
          rows={8}
          className="w-full px-4 py-3 rounded-xl outline-none transition-all resize-none"
          style={{
            background: "rgba(255, 176, 0, 0.1)",
            border: "1px solid rgba(255, 176, 0, 0.3)",
            color: "#e8e0c8",
          }}
          placeholder="Digite o conteúdo da seção..."
        />
        <button
          onClick={() => saveSection("curiosidade", curiosidadeContent)}
          disabled={saving}
          className="mt-4 px-6 py-2 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
          style={{
            background: "rgba(255, 176, 0, 0.2)",
            border: "1px solid rgba(255, 176, 0, 0.4)",
            color: "#ffb000",
          }}
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </div>
  );
}
