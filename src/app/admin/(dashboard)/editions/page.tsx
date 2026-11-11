"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Edition {
  id: string;
  editionNumber: number;
  subject: string;
  status: string;
  isPublished: boolean;
  sentAt: string | null;
  newsCount: number;
}

export default function EditionsPage() {
  const [editions, setEditions] = useState<Edition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEditions();
  }, []);

  const fetchEditions = async () => {
    try {
      const res = await fetch("/api/admin/editions");
      const data = await res.json();
      setEditions(data.editions || []);
    } catch (error) {
      console.error("Erro ao buscar edições:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string; label: string }> = {
      draft: { bg: "#f2f2f3", color: "#1a1a1a", label: "Rascunho" },
      scheduled: { bg: "rgba(59, 130, 246, 0.1)", color: "#1d4ed8", label: "Agendada" },
      sent: { bg: "rgba(34, 197, 94, 0.1)", color: "#15803d", label: "Enviada" },
    };
    const style = styles[status] || styles.draft;
    return (
      <span
        className="px-3 py-1 rounded-full text-xs font-medium"
        style={{ background: style.bg, color: style.color }}
      >
        {style.label}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#1a1a1a" }}>
            Edições
          </h1>
          <p style={{ color: "#6b6b6b" }}>
            Gerencie as edições da newsletter
          </p>
        </div>
        <Link
          href="/admin/editions/new"
          className="px-6 py-3 rounded-md font-medium"
          style={{
            background: "#1a1a1a",
            border: "1px solid #1a1a1a",
            color: "#ffffff",
          }}
        >
          Nova edição
        </Link>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div
            className="p-8 rounded-lg text-center"
            style={{
              background: "#ffffff",
              border: "1px solid #e5e5e5",
            }}
          >
            <p style={{ color: "#6b6b6b" }}>Carregando...</p>
          </div>
        ) : editions.length === 0 ? (
          <div
            className="p-8 rounded-lg text-center"
            style={{
              background: "#ffffff",
              border: "1px solid #e5e5e5",
            }}
          >
            <p style={{ color: "#6b6b6b" }}>
              Nenhuma edição ainda. Crie a primeira!
            </p>
          </div>
        ) : (
          editions.map((edition) => (
            <Link
              key={edition.id}
              href={`/admin/editions/${edition.id}`}
              className="block p-6 rounded-lg"
              style={{
                background: "#ffffff",
                border: "1px solid #e5e5e5",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-md flex items-center justify-center text-lg font-bold"
                    style={{
                      background: "#f2f2f3",
                      color: "#1a1a1a",
                    }}
                  >
                    #{edition.editionNumber}
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: "#1a1a1a" }}>
                      {edition.subject}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      {getStatusBadge(edition.status)}
                      {edition.isPublished && (
                        <span
                          className="text-xs"
                          style={{ color: "#6b6b6b" }}
                        >
                          Público
                        </span>
                      )}
                      {edition.sentAt && (
                        <span
                          className="text-xs"
                          style={{ color: "#6b6b6b" }}
                        >
                          {new Intl.DateTimeFormat("pt-BR", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          }).format(new Date(edition.sentAt))}
                        </span>
                      )}
                      {edition.newsCount > 0 && (
                        <span
                          className="text-xs"
                          style={{ color: "#6b6b6b" }}
                        >
                          {edition.newsCount} notícias
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span style={{ color: "#8a8a8a" }}>→</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
