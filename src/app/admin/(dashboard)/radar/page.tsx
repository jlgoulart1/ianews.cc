import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { sanitizeUrl } from "@/lib/validation";
import { amberButton, card, faint, muted, text } from "@/components/admin/styles";
import { MIN_RELEVANCE } from "@/pipeline/select";
import { outletName } from "@/pipeline/score";

export const dynamic = "force-dynamic";

const HIGH_COVERAGE = 4; // fontes independentes a partir das quais a história aparece mesmo com nota baixa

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

  // Top do dia: histórias da triagem mais recente
  const latest = await prisma.story.findFirst({ orderBy: { day: "desc" }, select: { day: true } });
  const stories = latest
    ? await prisma.story.findMany({
        // Entra o que tem nota para edição e também o que repercutiu muito mesmo com nota baixa:
        // a decisão final sobre essas é do editor.
        where: {
          day: latest.day,
          OR: [{ relevance: { gte: MIN_RELEVANCE } }, { sourceCount: { gte: HIGH_COVERAGE } }],
        },
        orderBy: [{ status: "desc" }, { score: "desc" }],
        take: 15,
        include: { items: { orderBy: { publishedAt: "desc" } } },
      })
    : [];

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

      {stories.length > 0 && latest && (
        <section className="p-6 rounded-2xl" style={{ ...card, border: "1px solid rgba(255, 176, 0, 0.4)" }}>
          <h2 className="text-lg font-semibold" style={{ color: text }}>
            Top do dia
          </h2>
          <p className="text-sm mb-4" style={{ color: faint }}>
            Triagem de{" "}
            {new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" }).format(latest.day)}
            . As marcadas como sugeridas são a proposta de edição; as demais são reservas.
          </p>
          <div className="space-y-4">
            {stories.map((story) => {
              // Para o cadastro, prefere um item brasileiro e que não venha do agregador
              const best =
                story.items.find((i) => i.language === "pt" && !i.sourceName.includes("(via ")) ??
                story.items.find((i) => i.language === "pt") ??
                story.items[0];
              if (!best) return null;
              const isUsed = story.items.some((i) => usedUrls.has(i.url));
              const query = new URLSearchParams({
                title: story.headline,
                originalUrl: best.url,
                source: best.sourceName.replace(/ \(via .*\)$/, ""),
                publishedAt: best.publishedAt.toISOString().slice(0, 10),
              });
              const outlets = [...new Set(story.items.map((i) => outletName(i.sourceName)))];
              return (
                <div
                  key={story.id}
                  className="flex items-start gap-3 pb-4"
                  style={{ borderBottom: "1px solid rgba(255, 176, 0, 0.1)", opacity: isUsed ? 0.5 : 1 }}
                >
                  <span
                    className="shrink-0 w-12 text-center text-sm font-bold py-1 rounded-lg"
                    style={{ background: "rgba(255, 176, 0, 0.15)", color: "#ffb000" }}
                    title="Pontuação de 0 a 100"
                  >
                    {Math.round(story.score)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs" style={{ color: faint }}>
                      {story.status === "selected" && (
                        <span className="font-semibold" style={{ color: "#22c55e" }}>
                          Sugerida ·{" "}
                        </span>
                      )}
                      {story.status !== "selected" && story.relevance < MIN_RELEVANCE && (
                        <span className="font-semibold" style={{ color: "#3b82f6" }}>
                          Muito repercutida, nota baixa ·{" "}
                        </span>
                      )}
                      {story.category} · relevância {story.relevance}/10 · {story.sourceCount}{" "}
                      {story.sourceCount === 1 ? "fonte" : "fontes"}
                    </p>
                    <p className="font-medium" style={{ color: text }}>
                      {story.headline}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: muted }}>
                      {story.items.slice(0, 6).map((i, index) => (
                        <span key={i.id}>
                          {index > 0 && " · "}
                          <a
                            href={sanitizeUrl(i.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                            title={i.title}
                          >
                            {i.sourceName.replace(/ \(via .*\)$/, "")}
                          </a>
                        </span>
                      ))}
                      {outlets.length > 6 && ` · +${outlets.length - 6}`}
                    </p>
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
      )}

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
