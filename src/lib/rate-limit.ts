type RateLimitEntry = {
  count: number;
  resetTime: number;
};

const rateLimitMap = new Map<string, RateLimitEntry>();

// Limpa entradas expiradas periodicamente
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 60000); // Limpa a cada 1 minuto

interface RateLimitOptions {
  limit: number;       // Número máximo de requisições
  windowMs: number;    // Janela de tempo em ms
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetIn: number;
}

export function rateLimit(
  identifier: string,
  options: RateLimitOptions = { limit: 5, windowMs: 60000 }
): RateLimitResult {
  const now = Date.now();
  const key = identifier;

  const entry = rateLimitMap.get(key);

  // Se não existe ou expirou, criar nova entrada
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, {
      count: 1,
      resetTime: now + options.windowMs,
    });
    return {
      success: true,
      remaining: options.limit - 1,
      resetIn: options.windowMs,
    };
  }

  // Incrementar contador
  entry.count++;

  // Verificar se excedeu limite
  if (entry.count > options.limit) {
    return {
      success: false,
      remaining: 0,
      resetIn: entry.resetTime - now,
    };
  }

  return {
    success: true,
    remaining: options.limit - entry.count,
    resetIn: entry.resetTime - now,
  };
}

// Helper para extrair IP da requisição
export function getClientIP(request: Request): string {
  const vercelIP = request.headers.get("x-vercel-ip");
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  const forwarded = request.headers.get("x-forwarded-for");
  const realIP = request.headers.get("x-real-ip");

  if (vercelIP) {
    return vercelIP;
  }

  if (vercelForwarded) {
    return vercelForwarded.split(",")[0].trim();
  }

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  if (realIP) {
    return realIP;
  }

  return "unknown";
}
