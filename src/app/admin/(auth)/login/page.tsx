"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erro ao fazer login");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "#0a0a0a" }}
    >
      <div
        className="w-full max-w-md p-8 rounded-3xl backdrop-blur-xl"
        style={{
          background: "rgba(255, 176, 0, 0.05)",
          border: "1px solid rgba(255, 176, 0, 0.2)",
        }}
      >
        <div className="text-center mb-8">
          <h1
            className="text-3xl font-bold tracking-wider mb-2"
            style={{ color: "#ffb000" }}
          >
            IA NEWS
          </h1>
          <p style={{ color: "rgba(232, 224, 200, 0.6)" }}>
            Painel Administrativo
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium mb-2"
              style={{ color: "#e8e0c8" }}
            >
              Usuário
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl outline-none transition-all"
              style={{
                background: "rgba(255, 176, 0, 0.1)",
                border: "1px solid rgba(255, 176, 0, 0.3)",
                color: "#e8e0c8",
              }}
              placeholder="Digite seu usuário"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium mb-2"
              style={{ color: "#e8e0c8" }}
            >
              Senha
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl outline-none transition-all"
              style={{
                background: "rgba(255, 176, 0, 0.1)",
                border: "1px solid rgba(255, 176, 0, 0.3)",
                color: "#e8e0c8",
              }}
              placeholder="Digite sua senha"
            />
          </div>

          {error && (
            <div
              className="p-3 rounded-xl text-sm"
              style={{
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                color: "#ef4444",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-medium transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: "rgba(255, 176, 0, 0.2)",
              border: "1px solid rgba(255, 176, 0, 0.4)",
              color: "#ffb000",
            }}
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
