import { Page } from "@/components/Page";
import { UnsubscribeClient } from "./unsubscribe-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cancelar inscrição - IA News", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : null;

  return (
    <Page>
      <UnsubscribeClient token={token} />
    </Page>
  );
}
