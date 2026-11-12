import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata: Metadata = {
  title: "Anuncie - IA News",
  description: "Patrocine o IA News e fale com empresários e profissionais que acompanham inteligência artificial.",
  alternates: { canonical: "/anuncie" },
};

export default function AnunciePage() {
  return (
    <Page>
      <h1 className="mt-12 text-[28px] font-bold leading-tight">Anuncie no IA News</h1>
      <p className="mt-5">
        O IA News é uma newsletter diária e gratuita com as notícias de inteligência artificial que importam,
        em linguagem simples. Quem lê são empresários, gestores e profissionais que querem usar IA no trabalho
        e não têm tempo de acompanhar tudo.
      </p>

      <h2 className="mt-9 text-[21px] font-bold leading-tight">Como funciona</h2>
      <p className="mt-2">
        Cada edição tem no máximo um patrocinador. O anúncio é um bloco de texto com link, marcado como
        publicidade, no meio da edição. Sem banners e sem rastreadores de terceiros.
      </p>

      <h2 className="mt-9 text-[21px] font-bold leading-tight">O que não vendemos</h2>
      <p className="mt-2">
        A escolha das notícias e o texto editorial não estão à venda. Publicidade aparece sempre identificada.
        A lista de assinantes não é compartilhada com anunciantes.
      </p>

      <h2 className="mt-9 text-[21px] font-bold leading-tight">Fale com a gente</h2>
      <p className="mt-2">
        Conte o que você quer divulgar e para quem.{" "}
        <Link href="/feedback" className="link">
          Enviar mensagem
        </Link>
      </p>
    </Page>
  );
}
