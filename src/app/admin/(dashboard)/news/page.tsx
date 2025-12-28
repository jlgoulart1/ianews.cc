import { prisma } from "@/lib/prisma";

async function getNews() {
  return prisma.news.findMany({
    orderBy: { publishedAt: "desc" },
    take: 50,
  });
}

export default async function NewsPage() {
  const news = await getNews();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
          Notícias Curadas
        </h1>
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
          {news.length} notícias no banco de dados
        </p>
      </div>

      <div className="space-y-4">
        {news.length === 0 ? (
          <div
            className="p-8 rounded-2xl text-center"
            style={{
              background: "rgba(255, 176, 0, 0.05)",
              border: "1px solid rgba(255, 176, 0, 0.15)",
            }}
          >
            <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
              Nenhuma notícia curada ainda.
            </p>
          </div>
        ) : (
          news.map((item) => (
            <div
              key={item.id}
              className="p-6 rounded-2xl"
              style={{
                background: "rgba(255, 176, 0, 0.05)",
                border: "1px solid rgba(255, 176, 0, 0.15)",
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className="text-xs font-medium px-2 py-1 rounded"
                      style={{
                        background: "rgba(255, 176, 0, 0.1)",
                        color: "#ffb000",
                      }}
                    >
                      {item.source}
                    </span>
                    {item.category && (
                      <span
                        className="text-xs"
                        style={{ color: "rgba(232, 224, 200, 0.5)" }}
                      >
                        {item.category}
                      </span>
                    )}
                    <span
                      className="text-xs"
                      style={{ color: "rgba(232, 224, 200, 0.4)" }}
                    >
                      {new Intl.DateTimeFormat("pt-BR", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(item.publishedAt))}
                    </span>
                  </div>
                  <h3
                    className="font-semibold mb-2"
                    style={{ color: "#e8e0c8" }}
                  >
                    {item.title}
                  </h3>
                  <p
                    className="text-sm line-clamp-2"
                    style={{ color: "rgba(232, 224, 200, 0.6)" }}
                  >
                    {item.summary}
                  </p>
                </div>
                <a
                  href={item.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 px-4 py-2 rounded-xl text-sm transition-all hover:scale-[1.02]"
                  style={{
                    background: "rgba(255, 176, 0, 0.1)",
                    border: "1px solid rgba(255, 176, 0, 0.2)",
                    color: "#ffb000",
                  }}
                >
                  Ver →
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
