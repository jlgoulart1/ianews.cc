import type { News } from "@/types";

interface NewsCardProps {
  news: News;
}

export function NewsCard({ news }: NewsCardProps) {
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(news.publishedAt));

  return (
    <article className="group border-b border-zinc-100 py-6 last:border-b-0 dark:border-zinc-800">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            {news.source}
          </span>
          <span>·</span>
          <time dateTime={news.publishedAt.toISOString()}>{formattedDate}</time>
          {news.category && (
            <>
              <span>·</span>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">
                {news.category}
              </span>
            </>
          )}
        </div>

        <h2 className="text-lg font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
          <a
            href={news.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline underline-offset-2"
          >
            {news.title}
          </a>
        </h2>

        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {news.summary}
        </p>

        <a
          href={news.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-2"
        >
          Ler original
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>
      </div>
    </article>
  );
}
