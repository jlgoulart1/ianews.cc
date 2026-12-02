import { isLegacyPasswordActive } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

async function getMetrics() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [
    totalSubscribers,
    activeSubscribers,
    confirmedSubscribers,
    totalNewsletters,
    recentNewsletters,
    monthlyPipeline,
    recentDeliveries,
    recentOpened,
    recentClicked,
  ] = await Promise.all([
    prisma.subscriber.count(),
    prisma.subscriber.count({ where: { active: true } }),
    prisma.subscriber.count({ where: { active: true, confirmedAt: { not: null } } }),
    prisma.newsletter.count({ where: { status: "sent" } }),
    prisma.newsletter.findMany({
      where: { status: "sent" },
      orderBy: { sentAt: "desc" },
      take: 5,
      select: {
        id: true,
        editionNumber: true,
        subject: true,
        sentAt: true,
        newsCount: true,
      },
    }),
    prisma.pipelineRun.aggregate({
      where: { startedAt: { gte: thirtyDaysAgo } },
      _sum: { costUsd: true, inputTokens: true, outputTokens: true },
      _count: { id: true },
    }),
    prisma.delivery.count({ where: { sentAt: { gte: thirtyDaysAgo } } }),
    prisma.delivery.count({ where: { sentAt: { gte: thirtyDaysAgo }, openedAt: { not: null } } }),
    prisma.delivery.count({ where: { sentAt: { gte: thirtyDaysAgo }, clickedAt: { not: null } } }),
  ]);

  return {
    subscribers: {
      total: totalSubscribers,
      active: activeSubscribers,
      confirmed: confirmedSubscribers,
      inactive: totalSubscribers - activeSubscribers,
    },
    newsletters: {
      total: totalNewsletters,
      recent: recentNewsletters,
    },
    pipeline: {
      costUsd30d: monthlyPipeline._sum.costUsd ?? 0,
      runs30d: monthlyPipeline._count.id,
    },
    engagement: {
      sent30d: recentDeliveries,
      openRate: recentDeliveries > 0 ? Math.round((recentOpened / recentDeliveries) * 100) : null,
      clickRate: recentDeliveries > 0 ? Math.round((recentClicked / recentDeliveries) * 100) : null,
    },
  };
}

function MetricCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
}) {
  return (
    <div
      className="p-6 rounded-lg"
      style={{
        background: "#ffffff",
        border: "1px solid #e5e5e5",
      }}
    >
      <div className="flex items-center gap-3 mb-3">
        <span
          className="text-sm font-medium"
          style={{ color: "#6b6b6b" }}
        >
          {title}
        </span>
      </div>
      <p className="text-3xl font-bold" style={{ color: "#1a1a1a" }}>
        {value}
      </p>
      {subtitle && (
        <p
          className="text-sm mt-1"
          style={{ color: "#6b6b6b" }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [metrics, current, lastRuns] = await Promise.all([
    getMetrics(),
    prisma.newsletter.findFirst({
      where: { status: { in: ["draft", "scheduled", "sending"] } },
      orderBy: { createdAt: "desc" },
      include: { news: { select: { reviewNotes: true } } },
    }),
    prisma.pipelineRun.findMany({ orderBy: { startedAt: "desc" }, take: 3 }),
  ]);
  const confirmed = metrics.subscribers.confirmed;
  const flagged = current?.news.filter((n) => n.reviewNotes).length ?? 0;
  const usingLegacyPassword = isLegacyPasswordActive();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1a1a1a" }}>
          Dashboard
        </h1>
        <p style={{ color: "#6b6b6b" }}>
          Visão geral
        </p>
      </div>

      {usingLegacyPassword && (
        <div
          className="p-4 rounded-md text-sm"
          style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b" }}
        >
          <strong>Segurança:</strong> defina <code>ADMIN_EMAILS</code> (link mágico por email) ou{" "}
          <code>ADMIN_PASSWORD_HASH</code> na Vercel para desativar a senha legada do código.
        </div>
      )}

      <div
        className="p-6 rounded-lg"
        style={{ background: "#f6f6f7", border: "1px solid #bdbdbd" }}
      >
        <h2 className="text-lg font-semibold" style={{ color: "#1a1a1a" }}>
          Edição em andamento
        </h2>
        {current ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium" style={{ color: "#1a1a1a" }}>
                #{current.editionNumber} · {current.subject}
              </p>
              <p className="text-sm mt-1" style={{ color: "#6b6b6b" }}>
                {current.status === "scheduled" && current.scheduledFor
                  ? `Agendada para ${new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(current.scheduledFor)}`
                  : current.status === "sending"
                    ? "Envio em andamento"
                    : "Rascunho, aguardando sua revisão"}
                {" · "}
                {current.news.length} notícias
                {flagged > 0 && <span style={{ color: "#b91c1c" }}> · {flagged} com aviso para conferir</span>}
                {" · "}
                vai para {confirmed} {confirmed === 1 ? "assinante confirmado" : "assinantes confirmados"}
              </p>
            </div>
            <a
              href={`/admin/editions/${current.id}`}
              className="px-6 py-3 rounded-md font-medium"
              style={{ background: "#1a1a1a", border: "1px solid #1a1a1a", color: "#ffffff" }}
            >
              Revisar e corrigir →
            </a>
          </div>
        ) : (
          <p className="mt-2 text-sm" style={{ color: "#6b6b6b" }}>
            Nenhuma edição em rascunho. O rascunho automático é criado toda manhã, ou crie uma em Edições.
          </p>
        )}
        {lastRuns.length > 0 && (
          <p className="mt-4 text-xs" style={{ color: "#8a8a8a" }}>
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
          title="Assinantes confirmados"
          value={metrics.subscribers.confirmed}
          subtitle={`${metrics.subscribers.active} ativos · ${metrics.subscribers.inactive} inativos`}
        />
        <MetricCard
          title="Abertura (30 dias)"
          value={metrics.engagement.openRate !== null ? `${metrics.engagement.openRate}%` : "—"}
          subtitle={
            metrics.engagement.clickRate !== null
              ? `${metrics.engagement.clickRate}% cliques em ${metrics.engagement.sent30d} envios`
              : "Aguardando envios e webhook"
          }
        />
        <MetricCard
          title="Edições enviadas"
          value={metrics.newsletters.total}
          subtitle={`${metrics.subscribers.total} na base total`}
        />
        <MetricCard
          title="Custo de IA (30 dias)"
          value={`US$ ${metrics.pipeline.costUsd30d.toFixed(2)}`}
          subtitle={`${metrics.pipeline.runs30d} execuções do pipeline`}
        />
      </div>

      <div
        className="p-6 rounded-lg"
        style={{
          background: "#ffffff",
          border: "1px solid #e5e5e5",
        }}
      >
        <h2 className="text-lg font-semibold mb-4" style={{ color: "#1a1a1a" }}>
          Últimas edições enviadas
        </h2>
        {metrics.newsletters.recent.length === 0 ? (
          <p style={{ color: "#6b6b6b" }}>
            Nenhuma edição enviada ainda.
          </p>
        ) : (
          <div className="space-y-3">
            {metrics.newsletters.recent.map((newsletter) => (
              <a
                key={newsletter.id}
                href={`/admin/editions/${newsletter.id}`}
                className="flex items-center justify-between p-4 rounded-md hover:opacity-90"
                style={{
                  background: "#f6f6f7",
                  border: "1px solid #f2f2f3",
                }}
              >
                <div>
                  <p
                    className="font-medium text-sm"
                    style={{ color: "#1a1a1a" }}
                  >
                    {newsletter.editionNumber ? `#${newsletter.editionNumber} · ` : ""}
                    {newsletter.subject}
                  </p>
                  <p
                    className="text-xs mt-1"
                    style={{ color: "#6b6b6b" }}
                  >
                    {newsletter.newsCount} notícias
                  </p>
                </div>
                <p
                  className="text-sm"
                  style={{ color: "#6b6b6b" }}
                >
                  {newsletter.sentAt && new Intl.DateTimeFormat("pt-BR", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(newsletter.sentAt))}
                </p>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
