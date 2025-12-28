import type { News } from "@/types";
import { sanitizeUrl } from "@/lib/validation";

interface NewsCardProps {
  news: News;
}

export function NewsCard({ news }: NewsCardProps) {
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(news.publishedAt));
  const safeUrl = sanitizeUrl(news.originalUrl);

  return (
    <article className="group py-6 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
            {news.source}
          </span>
          <span>·</span>
          <time dateTime={news.publishedAt.toISOString()}>{formattedDate}</time>
          {news.category && (
            <>
              <span>·</span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs"
                style={{
                  background: 'var(--glass-bg)',
                  border: '1px solid var(--glass-border)',
                  color: 'var(--text-secondary)'
                }}
              >
                {news.category}
              </span>
            </>
          )}
        </div>

        <h2
          className="text-lg font-semibold leading-snug"
          style={{ fontFamily: 'var(--font-sora)' }}
        >
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-all hover:opacity-80"
            style={{ color: 'var(--text-primary)' }}
          >
            {news.title}
          </a>
        </h2>

        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {news.summary}
        </p>

        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium transition-all hover:gap-2"
          style={{ color: 'var(--accent-primary)' }}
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
