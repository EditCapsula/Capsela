/*
 * LE JOURNAL DES ERREURS DES FONCTIONS (11/12/2026, demandé : « sur l'écran de monitoring il faut afficher une alerte si jamais plusieurs
 * utilisateurs ont un même message d'erreur, par exemple pas assez de crédit pour détourer une pièce »). Partie pure, testée
 * (src/lib/__tests__/erreursFonctions.test.ts) : reconnaître, dans la réponse d'une fonction, une erreur rendue à l'app, et son code.
 */

export interface ErreurRendue {
  code: string;
  statut: number;
}

/**
 * L'erreur que porte une réponse, ou null. Une réponse en erreur : un statut 4xx ou 5xx, ou un corps { ok: false }, ou un corps
 * { code } sans `ok` (visuel-article répond ainsi en 200). Le code est celui du corps (`code`), sinon « http_<statut> » — jamais le
 * texte libre d'une erreur, qui pourrait contenir une donnée.
 */
export function erreurRendue(statut: number, corps: unknown): ErreurRendue | null {
  const c = corps && typeof corps === "object" ? (corps as Record<string, unknown>) : null;
  const code = typeof c?.code === "string" && /^[a-z0-9_]{1,40}$/.test(c.code) ? c.code : null;
  const enErreur = statut >= 400 || c?.ok === false || (code !== null && !("ok" in (c ?? {})) && statut < 300 && !("url" in (c ?? {})));
  if (!enErreur) return null;
  return { code: code ?? `http_${statut}`, statut };
}
