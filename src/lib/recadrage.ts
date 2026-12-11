/*
 * RECADRER SOI-MÊME UNE PIÈCE IMPORTÉE (11/12/2026, demandé par la propriétaire : « est-ce qu'on ne pourrait pas recadrer nous-mêmes
 * les photos car ce n'est pas quali » ; option A retenue : recadrer sur la photo d'origine, puis re-détourer). Le cadre proposé par la
 * lecture de la tenue garde parfois une voisine (un collier sur un pull noir rendait le pull) : la personne déplace le cadre sur la
 * photo d'origine, l'app découpe ce rectangle et le détourage se fait à l'ajout, comme pour toute pièce importée.
 *
 * Partie pure, testée : le cadre en fractions de la photo (même convention que la boîte du serveur : coin haut-gauche, largeur, hauteur).
 */

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}

export type Poignee = "hg" | "hd" | "bg" | "bd" | "centre";

/** Le plus petit côté d'un cadre, en part de la photo : en dessous, un bijou même serré ne se lit plus. */
export const COTE_MIN = 0.04;

const borne = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Un cadre lisible, borné à la photo ; sans boîte lue (ou une boîte illisible), un cadre centré sur 60 % de la photo. */
export function cadreInitial(boite: Partial<Cadre> | null | undefined): Cadre {
  const ok = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  if (!boite || !ok(boite.x) || !ok(boite.y) || !ok(boite.l) || !ok(boite.h) || boite.l <= 0 || boite.h <= 0) return { x: 0.2, y: 0.2, l: 0.6, h: 0.6 };
  const x = borne(boite.x, 0, 1 - COTE_MIN);
  const y = borne(boite.y, 0, 1 - COTE_MIN);
  return { x, y, l: borne(boite.l, COTE_MIN, 1 - x), h: borne(boite.h, COTE_MIN, 1 - y) };
}

/**
 * Le cadre après un geste : un coin tiré (les deux côtés qui le touchent bougent, l'autre coin reste fixe) ou le cadre entier déplacé
 * (`centre`, sa taille ne change pas). dx et dy en parts de la photo. Le cadre reste dans la photo et ne descend jamais sous COTE_MIN.
 */
export function deplacer(c: Cadre, p: Poignee, dx: number, dy: number): Cadre {
  if (p === "centre") return { ...c, x: borne(c.x + dx, 0, 1 - c.l), y: borne(c.y + dy, 0, 1 - c.h) };
  let x0 = c.x;
  let y0 = c.y;
  let x1 = c.x + c.l;
  let y1 = c.y + c.h;
  if (p === "hg" || p === "bg") x0 = borne(x0 + dx, 0, x1 - COTE_MIN);
  else x1 = borne(x1 + dx, x0 + COTE_MIN, 1);
  if (p === "hg" || p === "hd") y0 = borne(y0 + dy, 0, y1 - COTE_MIN);
  else y1 = borne(y1 + dy, y0 + COTE_MIN, 1);
  return { x: x0, y: y0, l: x1 - x0, h: y1 - y0 };
}

/** Le cadre en pixels entiers d'une image, borné à l'image, jamais vide. */
export function cadreEnPixels(c: Cadre, largeur: number, hauteur: number): { x: number; y: number; l: number; h: number } {
  const x = borne(Math.floor(c.x * largeur), 0, largeur - 1);
  const y = borne(Math.floor(c.y * hauteur), 0, hauteur - 1);
  const x1 = borne(Math.ceil((c.x + c.l) * largeur), x + 1, largeur);
  const y1 = borne(Math.ceil((c.y + c.h) * hauteur), y + 1, hauteur);
  return { x, y, l: x1 - x, h: y1 - y };
}

/** La taille de sortie d'un recadrage : le plus grand côté plafonné (l'envoi recompresse de toute façon), proportions gardées. */
export function tailleDeSortie(l: number, h: number, coteMax = 2000): { l: number; h: number } {
  const f = Math.min(1, coteMax / Math.max(l, h));
  return { l: Math.max(1, Math.round(l * f)), h: Math.max(1, Math.round(h * f)) };
}
