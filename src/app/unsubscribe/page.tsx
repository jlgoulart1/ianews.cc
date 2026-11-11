import { RetroGrid } from "@/components/RetroGrid";
import { UnsubscribeClient } from "./unsubscribe-client";

export const dynamic = "force-dynamic";

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : null;

  return (
    <>
      <RetroGrid />
      <UnsubscribeClient token={token} />
    </>
  );
}
