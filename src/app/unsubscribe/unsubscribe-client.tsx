"use client";

import { TokenAction } from "@/components/TokenAction";

export function UnsubscribeClient({ token }: { token: string | null }) {
  return (
    <TokenAction
      token={token}
      endpoint="/api/newsletter/unsubscribe"
      loading={{ title: "Cancelando...", text: "Só um instante." }}
      success={{
        title: "Inscrição cancelada",
        text: "Você não vai mais receber emails do IA News. Se mudar de ideia, é só se inscrever de novo.",
      }}
      error={{
        title: "Link inválido",
        text: "Não foi possível cancelar por este link. Use o link de cancelamento do email mais recente.",
      }}
    />
  );
}
