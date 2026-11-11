"use client";

import { TokenAction } from "@/components/TokenAction";

export function ConfirmClient({ token }: { token: string | null }) {
  return (
    <TokenAction
      token={token}
      endpoint="/api/newsletter/confirm"
      loading={{ title: "Confirmando...", text: "Só um instante." }}
      success={{
        title: "Inscrição confirmada",
        text: "Você vai receber o IA News todas as manhãs.",
      }}
      error={{
        title: "Link inválido",
        text: "Não foi possível confirmar. Tente se inscrever de novo na página inicial.",
      }}
    />
  );
}
