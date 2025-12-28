import { RetroGrid } from "@/components/RetroGrid";
import { UnsubscribeClient } from "./unsubscribe-client";

export const dynamic = "force-dynamic";

export default function UnsubscribePage({
  searchParams,
}: {
  searchParams: { token?: string | string[] };
}) {
  const token = typeof searchParams.token === "string" ? searchParams.token : null;

  return (
    <>
      <RetroGrid />
      <UnsubscribeClient token={token} />
    </>
  );
}
