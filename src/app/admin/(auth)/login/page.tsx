import { isMagicLinkEnabled, isPasswordLoginEnabled } from "@/lib/admin-auth";
import { LoginClient } from "./login-client";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const initialError =
    erro === "link-invalido" ? "Link inválido ou expirado. Peça um novo link de acesso." : undefined;

  return (
    <LoginClient
      magicLinkEnabled={isMagicLinkEnabled()}
      passwordEnabled={isPasswordLoginEnabled()}
      initialError={initialError}
    />
  );
}
