"use client";

import { useCallback, useEffect, useState } from "react";
import {
  amberButton,
  card,
  faint,
  field,
  messageBox,
  muted,
  neutralButton,
  redButton,
  text,
} from "@/components/admin/styles";

interface NewsItem {
  id: string;
  title: string;
  originalUrl: string;
  source: string;
  summary: string;
  whyItMatters: string | null;
  publishedAt: string;
  newsletter: { editionNumber: number | null; status: string } | null;
}

const today = () => new Date().toISOString().slice(0, 10);
const emptyForm = () => ({
  title: "",
  originalUrl: "",
  source: "",
  summary: "",
  whyItMatters: "",
  publishedAt: today(),
});

export default function NewsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/news");
      const data = await res.json();
      setNews(data.news || []);
    } catch {
      setMessage({ type: "error", text: "Erro ao carregar notícias" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Vindo do Radar: preenche o formulário com os dados do item coletado
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get("originalUrl")) return;
    setForm((f) => ({
      ...f,
      title: params.get("title") ?? "",
      originalUrl: params.get("originalUrl") ?? "",
      source: params.get("source") ?? "",
      publishedAt: params.get("publishedAt") ?? f.publishedAt,
    }));
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const set = (key: keyof ReturnType<typeof emptyForm>) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(editingId ? `/api/admin/news/${editingId}` : "/api/admin/news", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erro ao salvar" });
        return;
      }
      setMessage({ type: "success", text: editingId ? "Notícia atualizada." : "Notícia cadastrada." });
      setForm(emptyForm());
      setEditingId(null);
      load();
    } catch {
      setMessage({ type: "error", text: "Erro de conexão" });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: NewsItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      originalUrl: item.originalUrl,
      source: item.source,
      summary: item.summary,
      whyItMatters: item.whyItMatters || "",
      publishedAt: item.publishedAt.slice(0, 10),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (item: NewsItem) => {
    if (!confirm(`Remover "${item.title}"?`)) return;
    const res = await fetch(`/api/admin/news/${item.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage({ type: "error", text: data.error || "Erro ao remover" });
      return;
    }
    load();
  };

  const inputClass = "w-full px-4 py-3 rounded-xl outline-none";

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: text }}>
          Notícias
        </h1>
        <p style={{ color: muted }}>
          Cadastre as notícias curadas. Depois, escolha quais entram em cada edição.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-xl" style={messageBox(message.type)}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 rounded-2xl space-y-4" style={card}>
        <h2 className="text-lg font-semibold" style={{ color: text }}>
          {editingId ? "Editar notícia" : "Nova notícia"}
        </h2>
        <input
          required
          value={form.title}
          onChange={set("title")}
          placeholder="Título em português, linguagem simples"
          className={inputClass}
          style={field}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            required
            value={form.originalUrl}
            onChange={set("originalUrl")}
            placeholder="Link da fonte original"
            className={`${inputClass} md:col-span-2`}
            style={field}
          />
          <input
            required
            value={form.source}
            onChange={set("source")}
            placeholder="Fonte (ex.: Folha)"
            className={inputClass}
            style={field}
          />
        </div>
        <textarea
          required
          value={form.summary}
          onChange={set("summary")}
          rows={4}
          placeholder="Resumo original em 2 ou 3 frases: o que aconteceu"
          className={`${inputClass} resize-none`}
          style={field}
        />
        <textarea
          value={form.whyItMatters}
          onChange={set("whyItMatters")}
          rows={2}
          placeholder="O que isso muda para o leitor ou para a empresa dele (opcional, recomendado)"
          className={`${inputClass} resize-none`}
          style={field}
        />
        <div className="flex flex-wrap items-center gap-4">
          <label className="text-sm" style={{ color: muted }}>
            Publicada em{" "}
            <input
              type="date"
              value={form.publishedAt}
              onChange={set("publishedAt")}
              className="ml-2 px-3 py-2 rounded-xl outline-none"
              style={field}
            />
          </label>
          <div className="flex-1" />
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm());
              }}
              className="px-6 py-3 rounded-xl font-medium"
              style={neutralButton}
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
            style={amberButton}
          >
            {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar notícia"}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {loading ? (
          <p style={{ color: muted }}>Carregando...</p>
        ) : news.length === 0 ? (
          <div className="p-8 rounded-2xl text-center" style={card}>
            <p style={{ color: muted }}>Nenhuma notícia cadastrada ainda.</p>
          </div>
        ) : (
          news.map((item) => {
            const locked = item.newsletter?.status === "sent" || item.newsletter?.status === "sending";
            return (
              <div key={item.id} className="p-6 rounded-2xl" style={card}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-2 text-xs">
                      <span
                        className="font-medium px-2 py-1 rounded"
                        style={{ background: "rgba(255, 176, 0, 0.1)", color: "#ffb000" }}
                      >
                        {item.source}
                      </span>
                      <span style={{ color: faint }}>
                        {new Intl.DateTimeFormat("pt-BR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        }).format(new Date(item.publishedAt))}
                      </span>
                      <span style={{ color: item.newsletter ? "#22c55e" : faint }}>
                        {item.newsletter
                          ? `Edição #${item.newsletter.editionNumber ?? "?"}`
                          : "Sem edição"}
                      </span>
                    </div>
                    <a
                      href={item.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold hover:underline"
                      style={{ color: text }}
                    >
                      {item.title}
                    </a>
                    <p className="mt-2 text-sm line-clamp-2" style={{ color: muted }}>
                      {item.summary}
                    </p>
                  </div>
                  {!locked && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => startEdit(item)}
                        className="px-4 py-2 rounded-xl text-sm"
                        style={amberButton}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="px-4 py-2 rounded-xl text-sm"
                        style={redButton}
                      >
                        Remover
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
