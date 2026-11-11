import { prisma } from "@/lib/prisma";

async function getMetrics() {
  const [
    totalSubscribers,
    activeSubscribers,
    totalNewsletters,
    totalNews,
    recentNewsletters,
  ] = await Promise.all([
    prisma.subscriber.count(),
    prisma.subscriber.count({ where: { active: true } }),
    prisma.newsletter.count({ where: { status: "sent" } }),
    prisma.news.count(),
    prisma.newsletter.findMany({
      where: { status: "sent" },
      orderBy: { sentAt: "desc" },
      take: 5,
      select: {
        id: true,
        subject: true,
        sentAt: true,
        newsCount: true,
      },
    }),
  ]);

  return {
    subscribers: {
      total: totalSubscribers,
      active: activeSubscribers,
      inactive: totalSubscribers - activeSubscribers,
    },
    newsletters: {
      total: totalNewsletters,
      recent: recentNewsletters,
    },
    news: {
      total: totalNews,
    },
  };
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
}) {
  return (
    <div
      className="p-6 rounded-2xl"
      style={{
        background: "rgba(255, 176, 0, 0.05)",
        border: "1px solid rgba(255, 176, 0, 0.15)",
      }}
    >
      <div className="flex items-center gap-3 mb-3">
        <span className="text-2xl">{icon}</span>
        <span
          className="text-sm font-medium"
          style={{ color: "rgba(232, 224, 200, 0.6)" }}
        >
          {title}
        </span>
      </div>
      <p className="text-3xl font-bold" style={{ color: "#ffb000" }}>
        {value}
      </p>
      {subtitle && (
        <p
          className="text-sm mt-1"
          style={{ color: "rgba(232, 224, 200, 0.5)" }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const metrics = await getMetrics();
  // Edição em andamento: o rascunho ou agendamento mais recente
  const [current, confirmed, lastRuns] = await Promise.all([
    prisma.newsletter.findFirst({
      where: { status: { in: ["draft", "scheduled", "sending"] } },
      orderBy: { createdAt: "desc" },
      include: { news: { select: { reviewNotes: true } } },
    }),
    prisma.subscriber.count({ where: { active: true, confirmedAt: { not: null } } }),
    prisma.pipelineRun.findMany({ orderBy: { startedAt: "desc" }, take: 3 }),
  ]);
  const flagged = current?.news.filter((n) => n.reviewNotes).length ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
          Dashboard
        </h1>
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
          Visão geral do IA News
        </p>
      </div>

      <div
        className="p-6 rounded-2xl"
        style={{ background: "rgba(255, 176, 0, 0.08)", border: "1px solid rgba(255, 176, 0, 0.4)" }}
      >
        <h2 className="text-lg font-semibold" style={{ color: "#e8e0c8" }}>
          Edição em andamento
        </h2>
        {current ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium" style={{ color: "#e8e0c8" }}>
                #{current.editionNumber} · {current.subject}
              </p>
              <p className="text-sm mt-1" style={{ color: "rgba(232, 224, 200, 0.6)" }}>
                {current.status === "scheduled" && current.scheduledFor
                  ? `Agendada para ${new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(current.scheduledFor)}`
                  : current.status === "sending"
                    ? "Envio em andamento"
                    : "Rascunho, aguardando sua revisão"}
                {" · "}
                {current.news.length} notícias
                {flagged > 0 && <span style={{ color: "#ef4444" }}> · {flagged} com aviso para conferir</span>}
                {" · "}
                vai para {confirmed} {confirmed === 1 ? "assinante confirmado" : "assinantes confirmados"}
              </p>
            </div>
            <a
              href={`/admin/editions/${current.id}`}
              className="px-6 py-3 rounded-xl font-medium"
              style={{ background: "rgba(255, 176, 0, 0.2)", border: "1px solid rgba(255, 176, 0, 0.4)", color: "#ffb000" }}
            >
              Revisar e corrigir →
            </a>
          </div>
        ) : (
          <p className="mt-2 text-sm" style={{ color: "rgba(232, 224, 200, 0.6)" }}>
            Nenhuma edição em rascunho. O rascunho automático é criado toda manhã, ou crie uma em Edições.
          </p>
        )}
        {lastRuns.length > 0 && (
          <p className="mt-4 text-xs" style={{ color: "rgba(232, 224, 200, 0.4)" }}>
            Últimas execuções:{" "}
            {lastRuns
              .map(
                (r) =>
                  `${r.stage === "rank" ? "triagem" : r.stage === "draft" ? "rascunho" : r.stage} ${new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(r.startedAt)}${r.error ? " (falhou)" : ""}`
              )
              .join(" · ")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon="👥"
          title="Assinantes ativos"
          value={metrics.subscribers.active}
          subtitle={`${metrics.subscribers.inactive} inativos`}
        />
        <MetricCard
          icon="📧"
          title="Edições enviadas"
          value={metrics.newsletters.total}
        />
        <MetricCard
          icon="📰"
          title="Notícias Curadas"
          value={metrics.news.total}
        />
        <MetricCard
          icon="📊"
          title="Total de assinantes"
          value={metrics.subscribers.total}
        />
      </div>

      <div
        className="p-6 rounded-2xl"
        style={{
          background: "rgba(255, 176, 0, 0.05)",
          border: "1px solid rgba(255, 176, 0, 0.15)",
        }}
      >
        <h2 className="text-lg font-semibold mb-4" style={{ color: "#e8e0c8" }}>
          Últimas Newsletters
        </h2>
        {metrics.newsletters.recent.length === 0 ? (
          <p style={{ color: "rgba(232, 224, 200, 0.5)" }}>
            Nenhuma newsletter enviada ainda.
          </p>
        ) : (
          <div className="space-y-3">
            {metrics.newsletters.recent.map((newsletter) => (
              <div
                key={newsletter.id}
                className="flex items-center justify-between p-4 rounded-xl"
                style={{
                  background: "rgba(255, 176, 0, 0.03)",
                  border: "1px solid rgba(255, 176, 0, 0.1)",
                }}
              >
                <div>
                  <p
                    className="font-medium text-sm"
                    style={{ color: "#e8e0c8" }}
                  >
                    {newsletter.subject}
                  </p>
                  <p
                    className="text-xs mt-1"
                    style={{ color: "rgba(232, 224, 200, 0.5)" }}
                  >
                    {newsletter.newsCount} notícias
                  </p>
                </div>
                <p
                  className="text-sm"
                  style={{ color: "rgba(232, 224, 200, 0.5)" }}
                >
                  {newsletter.sentAt && new Intl.DateTimeFormat("pt-BR", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(newsletter.sentAt))}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
