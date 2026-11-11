import { RetroGrid } from "@/components/RetroGrid";
import { ConfirmClient } from "./confirm-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Confirmar inscrição - IA News", robots: { index: false } };

export default async function ConfirmarPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : null;

  return (
    <>
      <RetroGrid />
      <ConfirmClient token={token} />
    </>
  );
}
