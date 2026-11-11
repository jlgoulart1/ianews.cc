import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Page } from "@/components/Page";

export default function Home() {
  return (
    <Page>
      <h1 className="mt-16 text-[34px] font-bold leading-[1.15] tracking-tight text-balance sm:text-[42px]">
        Notícias sobre IA para quem não tem tempo de acompanhar
      </h1>
      <p className="mt-5 text-[19px] text-muted">
        Todo dia, as 3 a 5 que importam. Poucos minutos de leitura, em linguagem simples, com o que
        cada uma muda para você. Grátis.
      </p>
      <div className="mt-8">
        <NewsletterForm />
      </div>
      <p className="mt-6 text-[15px]">
        <Link href="/arquivo" className="link">
          Ler as edições passadas
        </Link>
      </p>
    </Page>
  );
}
