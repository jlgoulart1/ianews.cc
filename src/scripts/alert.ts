/**
 * Envia um aviso ao editor. Usado pelo GitHub Actions quando uma etapa falha.
 *
 *   npx tsx src/scripts/alert.ts "assunto" "texto"
 */
import { alertEditor } from "../lib/alert";

const [subject, text] = process.argv.slice(2);
alertEditor(subject ?? "Aviso", text ?? "").finally(() => process.exit(0));
