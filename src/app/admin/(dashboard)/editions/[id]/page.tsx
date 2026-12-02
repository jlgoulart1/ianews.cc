"use client";

import { useCallback, useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  button,
  card,
  faint,
  field,
  primaryButton,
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
  toolName: string | null;
  toolText: string | null;
  toolUrl: string | null;
  toolAffiliate: boolean;
  sponsorName: string | null;
  sponsorText: string | null;
  sponsorUrl: string | null;
  updatedAt: string;
}

interface Metrics {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  complained: number;
  clicks: { url: string; title: string | null; count: number }[];
}

// O disparo automático roda às 10h UTC (7h de Brasília). Antes disso, aprovar agenda para hoje;
// depois, a edição sairia só amanhã, então aprovar envia na hora.
function beforeTodaysCron(): boolean {
  return new Date().getUTCHours() < 10;
}

// Um envio parado há mais de 10 minutos pode ser retomado
function isStale(updatedAt: string): boolean {
  return Date.now() - new Date(updatedAt).getTime() > 10 * 60 * 1000;
}

interface News {
  id: string;
  title: string;
  summary: string;
  source: string;
  originalUrl: string;
  whyItMatters: string | null;
  reviewNotes: string | null;
  storyId?: string | null;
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
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light");
  const [isPublished, setIsPublished] = useState(false);
  const [radarTitle, setRadarTitle] = useState("");
  const [radarContent, setRadarContent] = useState("");
  const [curiosidadeTitle, setCuriosidadeTitle] = useState("");
  const [curiosidadeContent, setCuriosidadeContent] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [toolName, setToolName] = useState("");
  const [toolText, setToolText] = useState("");
  const [toolUrl, setToolUrl] = useState("");
  const [toolAffiliate, setToolAffiliate] = useState(false);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorText, setSponsorText] = useState("");
  const [sponsorUrl, setSponsorUrl] = useState("");
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [social, setSocial] = useState<{ linkedin: string; whatsapp: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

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
      setToolName(e.toolName || "");
      setToolText(e.toolText || "");
      setToolUrl(e.toolUrl || "");
      setToolAffiliate(e.toolAffiliate);
      setSponsorName(e.sponsorName || "");
      setSponsorText(e.sponsorText || "");
      setSponsorUrl(e.sponsorUrl || "");
      fetch(`/api/admin/editions/${id}/metrics`)
        .then((r) => (r.ok ? r.json() : null))
        .then((extra) => {
          if (!extra) return;
          setMetrics(extra.metrics);
          setSocial(extra.social);
        })
        .catch(() => {});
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
        toolName,
        toolText,
        toolUrl,
        toolAffiliate,
        sponsorName,
        sponsorText,
        sponsorUrl,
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

  // Aprovação em um clique: agenda para o disparo de hoje ou, se ele já passou, envia na hora
  const handleApprove = () => {
    if (selected.length === 0) {
      setMessage({ type: "error", text: "Adicione ao menos uma notícia antes de aprovar." });
      return;
    }
    if (!beforeTodaysCron()) {
      handleSend();
      return;
    }
    run("approve", async () => {
      if (await save({ status: "scheduled", scheduledFor: new Date().toISOString() })) {
        setMessage({ type: "success", text: "Aprovada. Sai hoje no disparo das 7h de Brasília." });
        await fetchEdition();
      }
    });
  };

  const copy = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSend = (resume = false) => {
    const question = resume
      ? "Retomar o envio? Só recebe quem ainda não recebeu esta edição."
      : "Enviar esta edição agora para todos os assinantes? Não dá para desfazer.";
    if (!confirm(question)) return;
    run("send", async () => {
      if (!resume && !(await save())) return;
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
          (data.failed > 0 ? ` ${data.failed} falharam. Use "Retomar envio" para tentar de novo só com eles.` : ""),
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
  const inputClass = "w-full px-4 py-3 rounded-md outline-none disabled:opacity-50";

  const canResume = isSending && isStale(edition.updatedAt);
  const percent = (part: number, total: number) => (total > 0 ? `${Math.round((part / total) * 100)}%` : "0%");

  const statusLabel = isSent
    ? `Enviada em ${formatDateTime(edition.sentAt!)}`
    : isSending
      ? "Envio em andamento"
      : isScheduled && edition.scheduledFor
        ? `Agendada para ${formatDateTime(edition.scheduledFor)}`
        : "Rascunho";

  const section = (
    title: string,
    setTitle: (v: string) => void,
    content: string,
    setContent: (v: string) => void,
    placeholder: string
  ) => (
    <div className="p-6 rounded-lg" style={card}>
      <div className="flex items-center gap-3 mb-4">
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
              <span className="ml-3 text-xs font-normal px-2 py-1 rounded-full align-middle" style={{ background: "rgba(59, 130, 246, 0.15)", color: "#1d4ed8" }}>
                rascunho automático
              </span>
            )}
          </h1>
          <p style={{ color: isSent ? "#15803d" : isScheduled ? "#1d4ed8" : muted }}>{statusLabel}</p>
        </div>
        {!locked && (
          <button onClick={handleDelete} className="px-4 py-2 rounded-md text-sm" style={redButton}>
            Deletar
          </button>
        )}
      </div>

      {message && (
        <div className="p-4 rounded-md" style={messageBox(message.type)}>
          {message.text}
        </div>
      )}

      {canResume && (
        <div className="p-6 rounded-lg space-y-3" style={card}>
          <p style={{ color: text }}>
            O envio desta edição parou antes de terminar. {metrics ? `${metrics.sent} emails já saíram.` : ""} Quem já
            recebeu não recebe de novo.
          </p>
          <button
            onClick={() => handleSend(true)}
            disabled={busy !== null}
            className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
            style={primaryButton}
          >
            {busy === "send" ? "Enviando..." : "Retomar envio"}
          </button>
        </div>
      )}

      {(isSent || isSending) && metrics && metrics.sent > 0 && (
        <div className="p-6 rounded-lg" style={card}>
          <h3 className="text-lg font-semibold mb-4" style={{ color: text }}>
            Resultado
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              ["Enviados", String(metrics.sent)],
              ["Entregues", `${metrics.delivered} (${percent(metrics.delivered, metrics.sent)})`],
              ["Abriram", `${metrics.opened} (${percent(metrics.opened, metrics.sent)})`],
              ["Clicaram", `${metrics.clicked} (${percent(metrics.clicked, metrics.sent)})`],
              ["Devolvidos", String(metrics.bounced)],
              ["Denúncias de spam", String(metrics.complained)],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-sm" style={{ color: muted }}>
                  {label}
                </p>
                <p className="text-xl font-semibold" style={{ color: text }}>
                  {value}
                </p>
              </div>
            ))}
          </div>
          {metrics.clicks.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-medium mb-2" style={{ color: text }}>
                Cliques por link
              </p>
              <ul className="space-y-1">
                {metrics.clicks.map((c) => (
                  <li key={c.url} className="flex gap-3 text-sm" style={{ color: muted }}>
                    <span className="font-semibold shrink-0 w-8 text-right" style={{ color: text }}>
                      {c.count}
                    </span>
                    <span className="truncate">{c.title ?? c.url}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {metrics.delivered === 0 && (
            <p className="mt-4 text-sm" style={{ color: faint }}>
              Entregas, aberturas e cliques chegam pelo webhook do Resend. Se continuarem em zero, confira se o
              webhook está configurado.
            </p>
          )}
        </div>
      )}

      {!locked && (
        <div className="p-6 rounded-lg flex flex-wrap items-center gap-4" style={card}>
          <button
            onClick={handleApprove}
            disabled={busy !== null || isScheduled}
            className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
            style={primaryButton}
          >
            {busy === "approve" || busy === "send"
              ? "Salvando..."
              : isScheduled
                ? "Aprovada"
                : beforeTodaysCron()
                  ? "Aprovar e agendar para hoje"
                  : "Aprovar e enviar agora"}
          </button>
          <p className="text-sm flex-1 min-w-[220px]" style={{ color: faint }}>
            {isScheduled
              ? "Esta edição já está agendada. Você ainda pode corrigir e salvar até o disparo."
              : beforeTodaysCron()
                ? "Salva as correções e deixa a edição pronta para o disparo de hoje, às 7h de Brasília."
                : "O disparo de hoje já passou. Aprovar agora salva as correções e envia na hora, depois de uma confirmação."}
          </p>
        </div>
      )}

      <div className="space-y-6">
        <div className="p-6 rounded-lg" style={card}>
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

        <div className="p-6 rounded-lg" style={card}>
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
        <div className="p-6 rounded-lg" style={card}>
          <h3 className="text-lg font-semibold mb-1" style={{ color: text }}>
            Notícias desta edição ({selected.length})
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
                  className="p-4 rounded-md flex items-start gap-3"
                  style={{ background: "#f6f6f7", border: "1px solid #e5e5e5" }}
                >
                  <span
                    className="text-xs font-bold px-2 py-1 rounded-full shrink-0"
                    style={{ background: "#e5e5e5", color: "#1a1a1a" }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-medium" style={{ color: "#1a1a1a" }}>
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
                            className="px-4 py-2 rounded-md text-sm disabled:opacity-50"
                            style={button}
                          >
                            {busy === "news" ? "Salvando..." : "Salvar correção"}
                          </button>
                          <button
                            onClick={() => setEditing(null)}
                            className="px-4 py-2 rounded-md text-sm"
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
                            <span style={{ color: "#1a1a1a" }}>O que isso muda: </span>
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
                        className="px-3 py-1 rounded-md text-sm"
                        style={button}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        aria-label="Subir"
                        className="px-3 py-1 rounded-md disabled:opacity-30"
                        style={neutralButton}
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => move(index, 1)}
                        disabled={index === selected.length - 1}
                        aria-label="Descer"
                        className="px-3 py-1 rounded-md disabled:opacity-30"
                        style={neutralButton}
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => removeNews(item)}
                        aria-label="Remover da edição"
                        className="px-3 py-1 rounded-md text-sm"
                        style={redButton}
                      >
                        Remover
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
          <div className="p-6 rounded-lg" style={card}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold" style={{ color: text }}>
                Reservas e notícias disponíveis ({available.length})
              </h3>
              <Link href="/admin/news" className="text-sm hover:underline" style={{ color: "#0b4fb3" }}>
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
                    className="p-3 rounded-md flex items-center gap-3"
                    style={{ border: "1px solid #f2f2f3" }}
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-xs" style={{ color: "#1a1a1a" }}>
                        {item.source}
                        {item.storyId && <span style={{ color: muted }}> · reserva de hoje, já escrita</span>}
                      </span>
                      <p className="text-sm truncate" style={{ color: text }}>
                        {item.title}
                      </p>
                      {item.reviewNotes && (
                        <p className="text-xs" style={{ color: "#9b1c1c" }}>
                          Tem avisos da verificação
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => addNews(item)}
                      className="shrink-0 px-4 py-2 rounded-md text-sm"
                      style={button}
                    >
                      + Adicionar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section(radarTitle, setRadarTitle, radarContent, setRadarContent, "Opinião ou observação do editor (opcional)")}
        {section(curiosidadeTitle, setCuriosidadeTitle, curiosidadeContent, setCuriosidadeContent, "Um conceito de IA explicado de forma simples (opcional)")}

        {/* Blocos comerciais: opcionais e sempre sinalizados no email */}
        <div className="p-6 rounded-lg space-y-3" style={card}>
          <h3 className="text-lg font-semibold" style={{ color: text }}>
            Ferramenta da semana
          </h3>
          <p className="text-sm" style={{ color: faint }}>
            Opcional. Só aparece no email se tiver nome e texto. Entra depois das notícias.
          </p>
          <input
            value={toolName}
            onChange={(e) => setToolName(e.target.value)}
            disabled={locked}
            placeholder="Nome da ferramenta"
            className={inputClass}
            style={field}
          />
          <textarea
            value={toolText}
            onChange={(e) => setToolText(e.target.value)}
            disabled={locked}
            rows={3}
            placeholder="Para que serve e para quem vale a pena, em linguagem simples"
            className={`${inputClass} resize-none`}
            style={field}
          />
          <input
            value={toolUrl}
            onChange={(e) => setToolUrl(e.target.value)}
            disabled={locked}
            placeholder="https://..."
            className={inputClass}
            style={field}
          />
          <label className="flex items-center gap-3 cursor-pointer text-sm" style={{ color: text }}>
            <input
              type="checkbox"
              checked={toolAffiliate}
              onChange={(e) => setToolAffiliate(e.target.checked)}
              disabled={locked}
              className="w-5 h-5 rounded accent-neutral-800"
            />
            É link de afiliado (o email avisa o leitor)
          </label>
        </div>

        <div className="p-6 rounded-lg space-y-3" style={card}>
          <h3 className="text-lg font-semibold" style={{ color: text }}>
            Patrocínio
          </h3>
          <p className="text-sm" style={{ color: faint }}>
            Opcional. Sai marcado como &quot;Publicidade&quot;, depois da segunda notícia.
          </p>
          <input
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            disabled={locked}
            placeholder="Nome do patrocinador"
            className={inputClass}
            style={field}
          />
          <textarea
            value={sponsorText}
            onChange={(e) => setSponsorText(e.target.value)}
            disabled={locked}
            rows={3}
            placeholder="Texto do anúncio"
            className={`${inputClass} resize-none`}
            style={field}
          />
          <input
            value={sponsorUrl}
            onChange={(e) => setSponsorUrl(e.target.value)}
            disabled={locked}
            placeholder="https://..."
            className={inputClass}
            style={field}
          />
        </div>

        {social && selected.length > 0 && (
          <div className="p-6 rounded-lg space-y-4" style={card}>
            <h3 className="text-lg font-semibold" style={{ color: text }}>
              Texto para redes
            </h3>
            <p className="text-sm" style={{ color: faint }}>
              Montado a partir da edição salva. O link só funciona depois do envio.
            </p>
            {(
              [
                ["linkedin", "LinkedIn", social.linkedin],
                ["whatsapp", "Canal do WhatsApp", social.whatsapp],
              ] as const
            ).map(([key, label, value]) => (
              <div key={key}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium" style={{ color: text }}>
                    {label}
                  </span>
                  <button onClick={() => copy(key, value)} className="px-3 py-1 rounded-md text-sm" style={button}>
                    {copied === key ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <pre
                  className="p-4 rounded-md text-sm whitespace-pre-wrap font-sans"
                  style={{ background: "#f6f6f7", color: text }}
                >
                  {value}
                </pre>
              </div>
            ))}
          </div>
        )}

        <div className="p-6 rounded-lg" style={card}>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-5 h-5 rounded accent-neutral-800"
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
          <div className="p-6 rounded-lg space-y-4" style={card}>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="seu@email.com"
                className="flex-1 min-w-[200px] px-4 py-3 rounded-md outline-none"
                style={field}
              />
              <button
                onClick={handleTest}
                disabled={busy !== null || !testEmail}
                className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
                style={button}
              >
                {busy === "test" ? "Enviando..." : "Enviar teste para mim"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="flex-1 min-w-[200px] px-4 py-3 rounded-md outline-none"
                style={field}
              />
              <button
                onClick={handleSchedule}
                disabled={busy !== null || !scheduledFor}
                className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
                style={button}
              >
                {busy === "schedule" ? "Salvando..." : isScheduled ? "Reagendar" : "Agendar envio"}
              </button>
              {isScheduled && (
                <button
                  onClick={handleUnschedule}
                  disabled={busy !== null}
                  className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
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
        <div className="rounded-lg overflow-hidden" style={card}>
          <div className="px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" style={{ color: muted }}>
              Pré-visualização do email (atualiza ao salvar)
            </p>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewTheme("light")}
                  className="px-2.5 py-1 rounded-md"
                  style={previewTheme === "light" ? primaryButton : neutralButton}
                >
                  Claro
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTheme("dark")}
                  className="px-2.5 py-1 rounded-md"
                  style={previewTheme === "dark" ? primaryButton : neutralButton}
                >
                  Escuro
                </button>
              </div>
              <a
                href={`/api/admin/editions/${id}/preview${previewTheme === "dark" ? "?theme=dark" : ""}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm hover:underline"
                style={{ color: "#0b4fb3" }}
              >
                Abrir em nova aba →
              </a>
            </div>
          </div>
          <iframe
            key={`${previewKey}-${previewTheme}`}
            src={`/api/admin/editions/${id}/preview${previewTheme === "dark" ? "?theme=dark" : ""}`}
            title="Pré-visualização do email"
            className="w-full"
            style={{ height: 900, border: 0, background: previewTheme === "dark" ? "#121212" : "#ffffff" }}
          />
        </div>

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => router.push("/admin/editions")}
            className="px-6 py-3 rounded-md font-medium"
            style={neutralButton}
          >
            Voltar
          </button>
          {!isSending && (
            <button
              onClick={handleSave}
              disabled={busy !== null}
              className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
              style={button}
            >
              {busy === "save" ? "Salvando..." : "Salvar"}
            </button>
          )}
          {!locked && (
            <button
              onClick={() => handleSend()}
              disabled={busy !== null}
              className="px-6 py-3 rounded-md font-medium disabled:opacity-50"
              style={button}
            >
              {busy === "send" ? "Enviando..." : "Enviar agora"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
