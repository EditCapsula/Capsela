/*
 * LA DEMANDE D'UNE MARQUE (11/12/2026, brief « site vitrine », 4) — partie pure, testée (src/lib/__tests__/demandeMarque.test.ts) :
 * vérifier les trois champs du formulaire de la page Marques, reconnaître un robot (champ piège rempli), et décider si l'origine
 * de l'appel est le site. La fonction demande-marque s'en sert avant d'enregistrer quoi que ce soit.
 */

export interface DemandeMarque {
  marque: string;
  site: string;
  email: string;
  langue: "fr" | "en";
}

export type VerdictDemande = { ok: true; demande: DemandeMarque } | { ok: false; raison: "champs" | "robot" };

const texte = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > 0 && t.length <= max ? t : null;
};

/** Une adresse e-mail plausible (pas de validation exhaustive : la réponse se fera par e-mail). */
export const EMAIL_VALIDE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

/** Un site web : un nom de domaine, avec ou sans https:// ; rendu avec https:// quand il manque. */
export function siteNormalise(v: string): string | null {
  const brut = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(brut);
    if (!/^https?:$/.test(u.protocol) || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return null;
    return u.href.replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** Les champs reçus, vérifiés. `adresse` est le champ piège, caché aux personnes : rempli, c'est un robot (on ne garde rien). */
export function verifierDemande(corps: unknown): VerdictDemande {
  const c = (corps && typeof corps === "object" ? corps : {}) as Record<string, unknown>;
  if (typeof c.adresse === "string" && c.adresse.trim() !== "") return { ok: false, raison: "robot" };
  const marque = texte(c.marque, 120);
  const siteBrut = texte(c.site, 300);
  const email = texte(c.email, 200);
  const site = siteBrut ? siteNormalise(siteBrut) : null;
  if (!marque || !site || !email || !EMAIL_VALIDE.test(email)) return { ok: false, raison: "champs" };
  return { ok: true, demande: { marque, site, email: email.toLowerCase(), langue: c.langue === "en" ? "en" : "fr" } };
}

/** Les origines du site (et l'essai local) : un autre site ne peut pas poster dans ce formulaire depuis un navigateur. */
export function origineAutorisee(origine: string | null): boolean {
  if (!origine) return false;
  return /^https:\/\/(www\.)?capsela\.app$/.test(origine) || /^https:\/\/capsela-site(-[a-z0-9-]+)?\.vercel\.app$/.test(origine) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origine);
}

/** Au plus PLAFOND_HEURE demandes par heure depuis la même adresse (empreinte, jamais l'adresse IP elle-même). */
export const PLAFOND_HEURE = 5;
