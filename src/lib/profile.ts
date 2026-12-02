/** Opções da pergunta de cargo, feita depois da confirmação da inscrição. */
export const ROLE_LABELS: Record<string, string> = {
  dono: "Dono ou sócio de empresa",
  gestor: "Gestor ou líder de equipe",
  profissional: "Profissional em uma empresa",
  autonomo: "Autônomo ou freelancer",
  estudante: "Estudante",
  outro: "Outro",
};
export const ROLES = Object.keys(ROLE_LABELS);
