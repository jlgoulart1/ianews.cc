"use client";

import { useState, useEffect } from "react";

interface Subscriber {
  id: string;
  email: string;
  name: string | null;
  subscribedAt: string;
  active: boolean;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchSubscribers(currentPage);
  }, [currentPage]);

  const fetchSubscribers = async (page: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/subscribers?page=${page}&limit=20`);
      const data = await res.json();
      setSubscribers(data.subscribers || []);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Erro ao buscar subscribers:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e0c8" }}>
          Subscribers
        </h1>
        <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
          {pagination ? `${pagination.total} subscribers cadastrados` : "Carregando..."}
        </p>
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: "rgba(255, 176, 0, 0.05)",
          border: "1px solid rgba(255, 176, 0, 0.15)",
        }}
      >
        {loading ? (
          <div className="p-8 text-center">
            <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>Carregando...</p>
          </div>
        ) : subscribers.length === 0 ? (
          <div className="p-8 text-center">
            <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
              Nenhum subscriber encontrado.
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255, 176, 0, 0.1)" }}>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "rgba(232, 224, 200, 0.6)" }}
                >
                  Email
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "rgba(232, 224, 200, 0.6)" }}
                >
                  Nome
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "rgba(232, 224, 200, 0.6)" }}
                >
                  Data
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "rgba(232, 224, 200, 0.6)" }}
                >
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((subscriber) => (
                <tr
                  key={subscriber.id}
                  style={{ borderBottom: "1px solid rgba(255, 176, 0, 0.05)" }}
                >
                  <td className="p-4" style={{ color: "#e8e0c8" }}>
                    {subscriber.email}
                  </td>
                  <td
                    className="p-4"
                    style={{ color: "rgba(232, 224, 200, 0.6)" }}
                  >
                    {subscriber.name || "-"}
                  </td>
                  <td
                    className="p-4 text-sm"
                    style={{ color: "rgba(232, 224, 200, 0.5)" }}
                  >
                    {new Intl.DateTimeFormat("pt-BR", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(subscriber.subscribedAt))}
                  </td>
                  <td className="p-4">
                    <span
                      className="px-3 py-1 rounded-full text-xs font-medium"
                      style={{
                        background: subscriber.active
                          ? "rgba(34, 197, 94, 0.1)"
                          : "rgba(239, 68, 68, 0.1)",
                        color: subscriber.active ? "#22c55e" : "#ef4444",
                      }}
                    >
                      {subscriber.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div
            className="flex items-center justify-between p-4"
            style={{ borderTop: "1px solid rgba(255, 176, 0, 0.1)" }}
          >
            <p
              className="text-sm"
              style={{ color: "rgba(232, 224, 200, 0.5)" }}
            >
              Página {pagination.page} de {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                style={{
                  background: "rgba(255, 176, 0, 0.1)",
                  color: "#ffb000",
                }}
              >
                Anterior
              </button>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={currentPage === pagination.totalPages}
                className="px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                style={{
                  background: "rgba(255, 176, 0, 0.1)",
                  color: "#ffb000",
                }}
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
