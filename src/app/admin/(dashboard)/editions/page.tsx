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
      draft: { bg: "rgba(255, 176, 0, 0.1)", color: "#ffb000", label: "Rascunho" },
      scheduled: { bg: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", label: "Agendada" },
      sent: { bg: "rgba(34, 197, 94, 0.1)", color: "#22c55e", label: "Enviada" },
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
          <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
            Edições
          </h1>
          <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
            Gerencie as edições da newsletter
          </p>
        </div>
        <Link
          href="/admin/editions/new"
          className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02]"
          style={{
            background: "rgba(255, 176, 0, 0.2)",
            border: "1px solid rgba(255, 176, 0, 0.4)",
            color: "#ffb000",
          }}
        >
          + Nova Edição
        </Link>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div
            className="p-8 rounded-2xl text-center"
            style={{
              background: "rgba(255, 176, 0, 0.05)",
              border: "1px solid rgba(255, 176, 0, 0.15)",
            }}
          >
            <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>Carregando...</p>
          </div>
        ) : editions.length === 0 ? (
          <div
            className="p-8 rounded-2xl text-center"
            style={{
              background: "rgba(255, 176, 0, 0.05)",
              border: "1px solid rgba(255, 176, 0, 0.15)",
            }}
          >
            <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
              Nenhuma edição ainda. Crie a primeira!
            </p>
          </div>
        ) : (
          editions.map((edition) => (
            <Link
              key={edition.id}
              href={`/admin/editions/${edition.id}`}
              className="block p-6 rounded-2xl transition-all hover:scale-[1.01]"
              style={{
                background: "rgba(255, 176, 0, 0.05)",
                border: "1px solid rgba(255, 176, 0, 0.15)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold"
                    style={{
                      background: "rgba(255, 176, 0, 0.1)",
                      color: "#ffb000",
                    }}
                  >
                    #{edition.editionNumber}
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: "#e8e0c8" }}>
                      {edition.subject}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      {getStatusBadge(edition.status)}
                      {edition.isPublished && (
                        <span
                          className="text-xs"
                          style={{ color: "rgba(232, 224, 200, 0.5)" }}
                        >
                          📢 Público
                        </span>
                      )}
                      {edition.sentAt && (
                        <span
                          className="text-xs"
                          style={{ color: "rgba(232, 224, 200, 0.5)" }}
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
                          style={{ color: "rgba(232, 224, 200, 0.5)" }}
                        >
                          📰 {edition.newsCount} notícias
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span style={{ color: "rgba(232, 224, 200, 0.3)" }}>→</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
