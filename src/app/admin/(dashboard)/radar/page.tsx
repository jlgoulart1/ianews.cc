import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { sanitizeUrl } from "@/lib/validation";
import { amberButton, card, faint, muted, text } from "@/components/admin/styles";

export const dynamic = "force-dynamic";

const GROUPS: Record<string, string> = {
  brasil: "Imprensa brasileira",
  regulacao: "Regulação e governo",
  oficial: "Blogs oficiais",
  internacional: "Imprensa internacional",
};

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export default async function RadarPage() {
  const since = hoursAgo(48);
  const [items, used] = await Promise.all([
    prisma.rawItem.findMany({
      where: { publishedAt: { gte: since } },
      orderBy: { publishedAt: "desc" },
      take: 400,
    }),
    prisma.news.findMany({ select: { originalUrl: true } }),
  ]);
  const usedUrls = new Set(used.map((n) => n.originalUrl));

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: text }}>
          Radar
        </h1>
        <p style={{ color: muted }}>
          {items.length} itens sobre IA coletados nas últimas 48 horas. Escolha o que vira notícia.
        </p>
      </div>

      {items.length === 0 && (
        <div className="p-8 rounded-2xl text-center" style={card}>
          <p style={{ color: muted }}>
            Nada coletado ainda. A coleta roda quatro vezes por dia, ou manualmente com{" "}
            <code>npm run collect</code>.
          </p>
        </div>
      )}

      {Object.entries(GROUPS).map(([group, label]) => {
        const groupItems = items.filter((item) => item.sourceGroup === group);
        if (groupItems.length === 0) return null;
        return (
          <section key={group} className="p-6 rounded-2xl" style={card}>
            <h2 className="text-lg font-semibold mb-4" style={{ color: text }}>
              {label} ({groupItems.length})
            </h2>
            <div className="space-y-3">
              {groupItems.map((item) => {
                const isUsed = usedUrls.has(item.url);
                const query = new URLSearchParams({
                  title: item.title,
                  originalUrl: item.url,
                  source: item.sourceName,
                  publishedAt: item.publishedAt.toISOString().slice(0, 10),
                });
                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 pb-3"
                    style={{ borderBottom: "1px solid rgba(255, 176, 0, 0.1)", opacity: isUsed ? 0.5 : 1 }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs" style={{ color: faint }}>
                        <span style={{ color: "#ffb000" }}>{item.sourceName}</span>
                        {" · "}
                        {new Intl.DateTimeFormat("pt-BR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "America/Sao_Paulo",
                        }).format(item.publishedAt)}
                      </p>
                      <a
                        href={sanitizeUrl(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium hover:underline"
                        style={{ color: text }}
                      >
                        {item.title}
                      </a>
                      {item.snippet && (
                        <p className="mt-1 text-sm line-clamp-2" style={{ color: muted }}>
                          {item.snippet}
                        </p>
                      )}
                    </div>
                    {isUsed ? (
                      <span className="shrink-0 text-xs py-2" style={{ color: "#22c55e" }}>
                        Já cadastrada
                      </span>
                    ) : (
                      <Link
                        href={`/admin/news?${query.toString()}`}
                        className="shrink-0 px-4 py-2 rounded-xl text-sm"
                        style={amberButton}
                      >
                        Usar →
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
