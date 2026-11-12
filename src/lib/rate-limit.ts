import { prisma } from "@/lib/prisma";

interface RateLimitOptions {
  limit: number; // número máximo de requisições na janela
  windowMs: number; // janela de tempo em ms
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetIn: number;
}

/**
 * Limite de requisições guardado no banco: vale entre instâncias serverless.
 * O incremento é uma única instrução, então duas requisições simultâneas não se atropelam.
 * Se o banco falhar, a requisição passa: o limite não pode derrubar a inscrição.
 */
export async function rateLimit(
  identifier: string,
  options: RateLimitOptions = { limit: 5, windowMs: 60000 }
): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + options.windowMs);
  try {
    const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${identifier}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
      RETURNING "count", "resetAt"`;
    const row = rows[0];

    // De vez em quando, apaga as janelas vencidas
    if (Math.random() < 0.02) {
      prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => {});
    }

    return {
      success: row.count <= options.limit,
      remaining: Math.max(0, options.limit - row.count),
      resetIn: Math.max(0, new Date(row.resetAt).getTime() - now.getTime()),
    };
  } catch (error) {
    console.error("Limite de requisições indisponível:", error);
    return { success: true, remaining: options.limit, resetIn: options.windowMs };
  }
}

// Helper para extrair IP da requisição
export function getClientIP(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  const forwarded = request.headers.get("x-forwarded-for");
  const realIP = request.headers.get("x-real-ip");

  if (vercelForwarded) return vercelForwarded.split(",")[0].trim();
  if (forwarded) return forwarded.split(",")[0].trim();
  if (realIP) return realIP;
  return "unknown";
}
