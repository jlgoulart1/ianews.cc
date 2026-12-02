"use client";

import { useState, useEffect } from "react";
import { ROLE_LABELS } from "@/lib/profile";

interface Subscriber {
  id: string;
  email: string;
  name: string | null;
  subscribedAt: string;
  active: boolean;
  confirmedAt: string | null;
  role: string | null;
  sector: string | null;
  _count?: { referrals: number };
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
        <h1 className="text-2xl font-bold" style={{ color: "#1a1a1a" }}>
          Assinantes
        </h1>
        <p style={{ color: "#6b6b6b" }}>
          {pagination ? `${pagination.total} assinantes cadastrados` : "Carregando..."}
        </p>
      </div>

      <div
        className="rounded-lg overflow-hidden"
        style={{
          background: "#ffffff",
          border: "1px solid #e5e5e5",
        }}
      >
        {loading ? (
          <div className="p-8 text-center">
            <p style={{ color: "#6b6b6b" }}>Carregando...</p>
          </div>
        ) : subscribers.length === 0 ? (
          <div className="p-8 text-center">
            <p style={{ color: "#6b6b6b" }}>
              Nenhum assinante encontrado.
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: "1px solid #f2f2f3" }}>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "#6b6b6b" }}
                >
                  Email
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "#6b6b6b" }}
                >
                  Perfil
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "#6b6b6b" }}
                >
                  Indicações
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "#6b6b6b" }}
                >
                  Data
                </th>
                <th
                  className="text-left p-4 text-sm font-medium"
                  style={{ color: "#6b6b6b" }}
                >
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((subscriber) => (
                <tr
                  key={subscriber.id}
                  style={{ borderBottom: "1px solid #ffffff" }}
                >
                  <td className="p-4" style={{ color: "#1a1a1a" }}>
                    {subscriber.email}
                  </td>
                  <td
                    className="p-4"
                    style={{ color: "#6b6b6b" }}
                  >
                    {[subscriber.role ? ROLE_LABELS[subscriber.role] : null, subscriber.sector]
                      .filter(Boolean)
                      .join(" · ") || "-"}
                  </td>
                  <td className="p-4" style={{ color: "#6b6b6b" }}>
                    {subscriber._count?.referrals || "-"}
                  </td>
                  <td
                    className="p-4 text-sm"
                    style={{ color: "#6b6b6b" }}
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
                        background: !subscriber.active
                          ? "rgba(239, 68, 68, 0.1)"
                          : subscriber.confirmedAt
                            ? "rgba(34, 197, 94, 0.1)"
                            : "#f2f2f3",
                        color: !subscriber.active ? "#b91c1c" : subscriber.confirmedAt ? "#15803d" : "#6b6b6b",
                      }}
                    >
                      {!subscriber.active ? "Inativo" : subscriber.confirmedAt ? "Confirmado" : "Aguardando confirmação"}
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
            style={{ borderTop: "1px solid #f2f2f3" }}
          >
            <p
              className="text-sm"
              style={{ color: "#6b6b6b" }}
            >
              Página {pagination.page} de {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                style={{
                  background: "#f2f2f3",
                  color: "#1a1a1a",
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
                  background: "#f2f2f3",
                  color: "#1a1a1a",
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
