/**
 * Valida formato de email usando regex padrão RFC 5322 simplificado
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== "string") {
    return false;
  }

  // Limitar tamanho do email (max 254 caracteres conforme RFC)
  if (email.length > 254) {
    return false;
  }

  // Regex para validação de email
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

  return emailRegex.test(email);
}

/**
 * Normaliza email para comparação consistente
 */
export function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

/**
 * Escapa caracteres HTML para prevenir XSS
 */
export function escapeHtml(text: string): string {
  if (!text || typeof text !== "string") {
    return "";
  }

  const htmlEntities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
}

/**
 * Sanitiza URL para uso seguro em atributos href
 * Previne javascript: e data: URLs
 */
export function sanitizeUrl(url: string): string {
  if (!url || typeof url !== "string") {
    return "#";
  }

  const trimmedUrl = url.trim();

  // Bloquear protocolos perigosos
  const dangerousProtocols = ["javascript:", "data:", "vbscript:"];
  const lowerUrl = trimmedUrl.toLowerCase();

  for (const protocol of dangerousProtocols) {
    if (lowerUrl.startsWith(protocol)) {
      return "#";
    }
  }

  // Garantir que começa com http:// ou https://
  if (!lowerUrl.startsWith("http://") && !lowerUrl.startsWith("https://")) {
    return `https://${trimmedUrl}`;
  }

  return trimmedUrl;
}
