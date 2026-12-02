/**
 * Limpeza diária de assinantes inativos (60 dias sem abrir -> aviso; +7 dias sem resposta -> pausa).
 *
 *   npm run cleanup-inactive
 */
import { prisma } from "../lib/prisma";
import { cleanupInactiveSubscribers } from "../lib/inactive";

cleanupInactiveSubscribers()
  .then((result) => {
    if (result.skippedReason) {
      console.log(`Limpeza ignorada: ${result.skippedReason}.`);
    } else {
      console.log(
        `Inativos: ${result.reconfirmSent} avisos enviados, ${result.reconfirmFailed} falhas, ${result.deactivated} desativados.`
      );
    }
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
