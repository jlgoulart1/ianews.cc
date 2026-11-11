"use client";

import { useCallback, useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  amberButton,
  card,
  faint,
  field,
  greenButton,
  messageBox,
  muted,
  neutralButton,
  redButton,
  text,
} from "@/components/admin/styles";

interface Edition {
  id: string;
  editionNumber: number;
  subject: string;
  status: string;
  generated: boolean;
  intro: string | null;
  isPublished: boolean;
  sentAt: string | null;
  scheduledFor: string | null;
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
  whyItMatters: string | null;
  reviewNotes: string | null;
  publishedAt: string;
}

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

// Valor para <input type="datetime-local"> no fuso do navegador
function toLocalInput(value: string | null): string {
  const date = value ? new Date(value) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (!value) date.setHours(7, 0, 0, 0);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function EditEditionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [edition, setEdition] = useState<Edition | null>(null);
  const [selected, setSelected] = useState<News[]>([]);
  const [available, setAvailable] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [subject, setSubject] = useState("");
  const [intro, setIntro] = useState("");
  const [editing, setEditing] = useState<News | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [isPublished, setIsPublished] = useState(false);
  const [radarTitle, setRadarTitle] = useState("");
  const [radarContent, setRadarContent] = useState("");
  const [curiosidadeTitle, setCuriosidadeTitle] = useState("");
  const [curiosidadeContent, setCuriosidadeContent] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [testEmail, setTestEmail] = useState("");

  const fetchEdition = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/editions/${id}`);
      const data = await res.json();
      if (!res.ok) {
        router.push("/admin/editions");
        return;
      }
      const e: Edition = data.edition;
      setEdition(e);
      setSelected(data.news || []);
      setAvailable(data.available || []);
      setSubject(e.subject);
      setIntro(e.intro || "");
      setPreviewKey((k) => k + 1);
      setIsPublished(e.isPublished);
      setRadarTitle(e.radarTitle || "No Meu Radar");
      setRadarContent(e.radarContent || "");
      setCuriosidadeTitle(e.curiosidadeTitle || "Curiosidade");
      setCuriosidadeContent(e.curiosidadeContent || "");
      setScheduledFor(toLocalInput(e.scheduledFor));
    } catch (error) {
      console.error("Erro ao buscar edição:", error);
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchEdition();
  }, [fetchEdition]);

  // Salva o conteúdo; `extra` permite mudar o status junto (agendar / voltar a rascunho)
  const save = async (extra: Record<string, unknown> = {}): Promise<boolean> => {
    const res = await fetch(`/api/admin/editions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        intro,
        isPublished,
        radarTitle,
        radarContent,
        curiosidadeTitle,
        curiosidadeContent,
        newsIds: selected.map((n) => n.id),
        ...extra,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage({ type: "error", text: data.error || "Erro ao salvar" });
      return false;
    }
    return true;
  };

  const run = async (action: string, fn: () => Promise<void>) => {
    setBusy(action);
    setMessage(null);
    try {
      await fn();
    } catch {
      setMessage({ type: "error", text: "Erro de conexão" });
    } finally {
      setBusy(null);
    }
  };

  const handleSave = () =>
    run("save", async () => {
      if (await save()) {
        setMessage({ type: "success", text: "Edição salva." });
        await fetchEdition();
      }
    });

  const handleSchedule = () =>
    run("schedule", async () => {
      if (selected.length === 0) {
        setMessage({ type: "error", text: "Adicione ao menos uma notícia antes de agendar." });
        return;
      }
      const when = new Date(scheduledFor);
      if (await save({ status: "scheduled", scheduledFor: when.toISOString() })) {
        setMessage({
          type: "success",
          text: `Agendada. Sai no primeiro disparo diário depois de ${formatDateTime(when.toISOString())}.`,
        });
        await fetchEdition();
      }
    });

  const handleUnschedule = () =>
    run("schedule", async () => {
      if (await save({ status: "draft" })) {
        setMessage({ type: "success", text: "Agendamento cancelado." });
        await fetchEdition();
      }
    });

  const handleTest = () =>
    run("test", async () => {
      if (!(await save())) return;
      const res = await fetch(`/api/admin/editions/${id}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testEmail }),
      });
      const data = await res.json();
      setMessage(
        res.ok
          ? { type: "success", text: `Teste enviado para ${testEmail}.` }
          : { type: "error", text: data.error || "Erro ao enviar teste" }
      );
    });

  const handleSend = () => {
    if (!confirm("Enviar esta edição agora para todos os assinantes? Não dá para desfazer.")) return;
    run("send", async () => {
      if (!(await save())) return;
      const res = await fetch(`/api/admin/editions/${id}/send`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erro ao enviar" });
        return;
      }
      setMessage({
        type: data.failed > 0 ? "error" : "success",
        text:
          `Edição enviada: ${data.sent} emails, ${data.newsCount} notícias.` +
          (data.failed > 0 ? ` ${data.failed} falharam; veja os logs.` : ""),
      });
      await fetchEdition();
    });
  };

  const handleDelete = async () => {
    if (!confirm("Deletar esta edição? As notícias voltam a ficar sem edição.")) return;
    const res = await fetch(`/api/admin/editions/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage({ type: "error", text: data.error || "Erro ao deletar" });
      return;
    }
    router.push("/admin/editions");
  };

  // Corrige o texto de uma notícia sem sair da edição
  const saveNews = () =>
    run("news", async () => {
      if (!editing) return;
      const res = await fetch(`/api/admin/news/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erro ao salvar notícia" });
        return;
      }
      setSelected((list) => list.map((n) => (n.id === editing.id ? { ...editing, reviewNotes: null } : n)));
      setEditing(null);
      setPreviewKey((k) => k + 1);
      setMessage({ type: "success", text: "Notícia corrigida." });
    });

  const addNews = (item: News) => {
    setSelected((list) => [...list, item]);
    setAvailable((list) => list.filter((n) => n.id !== item.id));
  };
  const removeNews = (item: News) => {
    setSelected((list) => list.filter((n) => n.id !== item.id));
    setAvailable((list) => [item, ...list]);
  };
  const move = (index: number, delta: number) =>
    setSelected((list) => {
      const target = index + delta;
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p style={{ color: muted }}>Carregando...</p>
      </div>
    );
  }
  if (!edition) return null;

  const isSent = edition.status === "sent";
  const isSending = edition.status === "sending";
  const isScheduled = edition.status === "scheduled";
  const locked = isSent || isSending;
  const inputClass = "w-full px-4 py-3 rounded-xl outline-none disabled:opacity-50";

  const statusLabel = isSent
    ? `Enviada em ${formatDateTime(edition.sentAt!)}`
    : isSending
      ? "Envio em andamento"
      : isScheduled && edition.scheduledFor
        ? `Agendada para ${formatDateTime(edition.scheduledFor)}`
        : "Rascunho";

  const section = (
    emoji: string,
    title: string,
    setTitle: (v: string) => void,
    content: string,
    setContent: (v: string) => void,
    placeholder: string
  ) => (
    <div className="p-6 rounded-2xl" style={card}>
      <div className="flex items-center gap-3 mb-4">
        <span className="text-2xl">{emoji}</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={locked}
          className="text-lg font-semibold bg-transparent outline-none disabled:opacity-50"
          style={{ color: text }}
        />
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        disabled={locked}
        rows={6}
        placeholder={placeholder}
        className={`${inputClass} resize-none`}
        style={field}
      />
    </div>
  );

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: text }}>
            Edição #{edition.editionNumber}
            {edition.generated && (
              <span className="ml-3 text-xs font-normal px-2 py-1 rounded-full align-middle" style={{ background: "rgba(59, 130, 246, 0.15)", color: "#3b82f6" }}>
                rascunho automático
              </span>
            )}
          </h1>
          <p style={{ color: isSent ? "#22c55e" : isScheduled ? "#3b82f6" : muted }}>{statusLabel}</p>
        </div>
        {!locked && (
          <button onClick={handleDelete} className="px-4 py-2 rounded-xl text-sm" style={redButton}>
            Deletar
          </button>
        )}
      </div>

      {message && (
        <div className="p-4 rounded-xl" style={messageBox(message.type)}>
          {message.text}
        </div>
      )}

      <div className="space-y-6">
        <div className="p-6 rounded-2xl" style={card}>
          <label className="block text-sm font-medium mb-2" style={{ color: text }}>
            Assunto do email
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={locked}
            className={inputClass}
            style={field}
          />
        </div>

        <div className="p-6 rounded-2xl" style={card}>
          <label className="block text-sm font-medium mb-2" style={{ color: text }}>
            Abertura
          </label>
          <textarea
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            disabled={locked}
            rows={3}
            placeholder="Uma ou duas frases que resumem o dia. Em branco, entra o texto padrão."
            className={`${inputClass} resize-none`}
            style={field}
          />
        </div>

        {/* Notícias da edição */}
        <div className="p-6 rounded-2xl" style={card}>
          <h3 className="text-lg font-semibold mb-1" style={{ color: text }}>
            📰 Notícias desta edição ({selected.length})
          </h3>
          <p className="text-sm mb-4" style={{ color: faint }}>
            A ordem aqui é a ordem no email. O ideal para leitura rápida são 3 a 5.
          </p>
          {selected.length === 0 ? (
            <p style={{ color: faint }}>Nenhuma notícia escolhida.</p>
          ) : (
            <div className="space-y-3">
              {selected.map((item, index) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl flex items-start gap-3"
                  style={{ background: "rgba(255, 176, 0, 0.08)", border: "1px solid rgba(255, 176, 0, 0.2)" }}
                >
                  <span
                    className="text-xs font-bold px-2 py-1 rounded-full shrink-0"
                    style={{ background: "rgba(255, 176, 0, 0.2)", color: "#ffb000" }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-medium" style={{ color: "#ffb000" }}>
                      {item.source}
                    </span>
                    <a
                      href={item.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block font-medium hover:underline"
                      style={{ color: text }}
                    >
                      {item.title}
                    </a>
                    {editing?.id === item.id ? (
                      <div className="mt-3 space-y-2">
                        <input
                          value={editing.title}
                          onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg outline-none text-sm"
                          style={field}
                          aria-label="Título"
                        />
                        <textarea
                          value={editing.summary}
                          onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                          rows={4}
                          className="w-full px-3 py-2 rounded-lg outline-none text-sm resize-none"
                          style={field}
                          aria-label="Resumo"
                        />
                        <textarea
                          value={editing.whyItMatters ?? ""}
                          onChange={(e) => setEditing({ ...editing, whyItMatters: e.target.value })}
                          rows={2}
                          placeholder="O que isso muda para você"
                          className="w-full px-3 py-2 rounded-lg outline-none text-sm resize-none"
                          style={field}
                          aria-label="O que isso muda para você"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            value={editing.source}
                            onChange={(e) => setEditing({ ...editing, source: e.target.value })}
                            className="px-3 py-2 rounded-lg outline-none text-sm"
                            style={field}
                            aria-label="Fonte"
                          />
                          <input
                            value={editing.originalUrl}
                            onChange={(e) => setEditing({ ...editing, originalUrl: e.target.value })}
                            className="col-span-2 px-3 py-2 rounded-lg outline-none text-sm"
                            style={field}
                            aria-label="Link"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={saveNews}
                            disabled={busy !== null}
                            className="px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                            style={amberButton}
                          >
                            {busy === "news" ? "Salvando..." : "Salvar correção"}
                          </button>
                          <button
                            onClick={() => setEditing(null)}
                            className="px-4 py-2 rounded-lg text-sm"
                            style={neutralButton}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="mt-1 text-sm" style={{ color: muted }}>
                          {item.summary}
                        </p>
                        {item.whyItMatters && (
                          <p className="mt-1 text-sm" style={{ color: muted }}>
                            <span style={{ color: "#ffb000" }}>O que isso muda: </span>
                            {item.whyItMatters}
                          </p>
                        )}
                      </>
                    )}
                    {item.reviewNotes && (
                      <p className="mt-2 text-sm p-3 rounded-lg whitespace-pre-line" style={messageBox("error")}>
                        <strong>Conferir antes de enviar:</strong> {item.reviewNotes}
                      </p>
                    )}
                  </div>
                  {!locked && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => setEditing(item)}
                        aria-label="Corrigir texto"
                        className="px-3 py-1 rounded-lg"
                        style={amberButton}
                      >
                        ✎
                      </button>
                      <button
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        aria-label="Subir"
                        className="px-3 py-1 rounded-lg disabled:opacity-30"
                        style={neutralButton}
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => move(index, 1)}
                        disabled={index === selected.length - 1}
                        aria-label="Descer"
                        className="px-3 py-1 rounded-lg disabled:opacity-30"
                        style={neutralButton}
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => removeNews(item)}
                        aria-label="Remover da edição"
                        className="px-3 py-1 rounded-lg"
                        style={redButton}
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notícias disponíveis */}
        {!locked && (
          <div className="p-6 rounded-2xl" style={card}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold" style={{ color: text }}>
                Notícias disponíveis ({available.length})
              </h3>
              <Link href="/admin/news" className="text-sm hover:underline" style={{ color: "#ffb000" }}>
                Cadastrar notícia →
              </Link>
            </div>
            {available.length === 0 ? (
              <p style={{ color: faint }}>Nenhuma notícia sem edição.</p>
            ) : (
              <div className="space-y-2">
                {available.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl flex items-center gap-3"
                    style={{ border: "1px solid rgba(255, 176, 0, 0.1)" }}
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-xs" style={{ color: "#ffb000" }}>
                        {item.source}
                      </span>
                      <p className="text-sm truncate" style={{ color: text }}>
                        {item.title}
                      </p>
                    </div>
                    <button
                      onClick={() => addNews(item)}
                      className="shrink-0 px-4 py-2 rounded-xl text-sm"
                      style={amberButton}
                    >
                      + Adicionar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section("🔭", radarTitle, setRadarTitle, radarContent, setRadarContent, "Opinião ou observação do editor (opcional)")}
        {section("💡", curiosidadeTitle, setCuriosidadeTitle, curiosidadeContent, setCuriosidadeContent, "Um conceito de IA explicado de forma simples (opcional)")}

        <div className="p-6 rounded-2xl" style={card}>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-5 h-5 rounded accent-amber-500"
            />
            <div>
              <span className="font-medium" style={{ color: text }}>
                Visível no arquivo
              </span>
              <p className="text-sm" style={{ color: faint }}>
                Só vale para edições já enviadas. O envio marca a edição como visível.
              </p>
            </div>
          </label>
        </div>

        {/* Teste e agendamento */}
        {!locked && (
          <div className="p-6 rounded-2xl space-y-4" style={card}>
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
                onClick={handleTest}
                disabled={busy !== null || !testEmail}
                className="px-6 py-3 rounded-xl font-medium disabled:opacity-50"
                style={amberButton}
              >
                {busy === "test" ? "Enviando..." : "Enviar teste para mim"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="flex-1 min-w-[200px] px-4 py-3 rounded-xl outline-none"
                style={field}
              />
              <button
                onClick={handleSchedule}
                disabled={busy !== null || !scheduledFor}
                className="px-6 py-3 rounded-xl font-medium disabled:opacity-50"
                style={amberButton}
              >
                {busy === "schedule" ? "Salvando..." : isScheduled ? "Reagendar" : "Agendar envio"}
              </button>
              {isScheduled && (
                <button
                  onClick={handleUnschedule}
                  disabled={busy !== null}
                  className="px-6 py-3 rounded-xl font-medium disabled:opacity-50"
                  style={neutralButton}
                >
                  Cancelar agendamento
                </button>
              )}
            </div>
            <p className="text-sm" style={{ color: faint }}>
              O disparo automático roda uma vez por dia, por volta das 7h de Brasília, e envia a edição
              agendada mais antiga cujo horário já passou.
            </p>
          </div>
        )}

        {/* Pré-visualização: o HTML exato que vai para a caixa de entrada */}
        <div className="rounded-2xl overflow-hidden" style={card}>
          <div className="px-6 py-3 flex items-center justify-between">
            <p className="text-sm" style={{ color: muted }}>
              Pré-visualização do email (atualiza ao salvar)
            </p>
            <a
              href={`/api/admin/editions/${id}/preview`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm hover:underline"
              style={{ color: "#ffb000" }}
            >
              Abrir em nova aba →
            </a>
          </div>
          <iframe
            key={previewKey}
            src={`/api/admin/editions/${id}/preview`}
            title="Pré-visualização do email"
            className="w-full"
            style={{ height: 900, border: 0, background: "#ffffff" }}
          />
        </div>

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => router.push("/admin/editions")}
            className="px-6 py-3 rounded-xl font-medium"
            style={neutralButton}
          >
            Voltar
          </button>
          {!isSending && (
            <button
              onClick={handleSave}
              disabled={busy !== null}
              className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
              style={amberButton}
            >
              {busy === "save" ? "Salvando..." : "Salvar"}
            </button>
          )}
          {!locked && (
            <button
              onClick={handleSend}
              disabled={busy !== null}
              className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
              style={greenButton}
            >
              {busy === "send" ? "Enviando..." : "📧 Enviar agora"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
