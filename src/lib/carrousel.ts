import type { FeteDuJour } from "./feriesEtFetes";
import { aTraduire } from "./langue";
import type { OccasionKey, WorkMode } from "./types";

/*
 * LE CARROUSEL DE L'ACCUEIL (14/10/2026) — une proposition par occasion à la place d'une tenue unique, dans l'ordre du
 * jour (slidesDuJour, 17/10/2026 : travail d'abord un jour travaillé, jamais un jour de repos), sauf la slide de la tenue du jour, toujours en tête. Module pur ; le tirage des tenues reste celui du moteur (regen, store.tsx).
 *
 *   · La tenue du jour du store (state.outfit — celle qui porte l'avis, le quota, le plan appliqué) occupe la slide de SON occasion
 *     quand elle en a une. Une tenue planifiée pour aujourd'hui est montrée EN PREMIER ; depuis le 15/10/2026 (signalé : « il manque une
 *     tenue Soirée, il n'y a que deux slides »), elle occupe la slide de son occasion, déplacée en tête, et non plus celle du travail :
 *     un plan « Soirée » prenait la place de la proposition Travail, puis la proposition Soirée tombait, ses pièces principales étant
 *     celles du plan — deux slides au lieu de trois. Un plan d'une autre occasion (sport, voyage…) garde la première place.
 *   · Les autres slides sont des propositions du moteur, tirées pour leur occasion, qui évitent les tenues déjà montrées.
 *   · Une slide sans tenue valide n'est pas affichée ; deux slides ne montrent jamais la même tenue (garde ci-dessous).
 */

export type SlideId = "travail" | "quotidien" | "sport" | "soiree" | "date" | "voyage" | "cocooning" | "ceremonie";

export const SLIDES: readonly { id: SlideId; occasion: OccasionKey; surtitre: string }[] = [
  { id: "travail", occasion: "travail_formel", surtitre: aTraduire("Pour le travail") },
  { id: "quotidien", occasion: "quotidien", surtitre: aTraduire("Pour ton quotidien") },
  { id: "sport", occasion: "sport", surtitre: aTraduire("Pour ton sport") },
  { id: "soiree", occasion: "soiree", surtitre: aTraduire("Pour ta soirée") },
  { id: "date", occasion: "date", surtitre: aTraduire("Pour ton rendez-vous") },
  { id: "voyage", occasion: "voyage", surtitre: aTraduire("Pour ton voyage") },
  { id: "cocooning", occasion: "cocooning", surtitre: aTraduire("Pour ton cocooning") },
  { id: "ceremonie", occasion: "evenement_perso", surtitre: aTraduire("Pour une cérémonie") },
];

/**
 * LE TITRE D'UNE SLIDE (02/12/2026, signalé : une tenue « Pour le travail » sans manteau ni chaussures, à 8° — c'était une journée en
 * télétravail, où le moteur ne pose ni manteau ni veste et ne prend que des chaussures d'intérieur ; arbitré : « il faut mentionner
 * télétravail dans le titre de la tenue »). La slide du travail dit « Pour le télétravail » quand le mode de travail du jour l'est.
 */
export function surtitreDeSlide(slide: { occasion: OccasionKey; surtitre: string }, workMode: WorkMode | null | undefined): string {
  if (slide.occasion === "travail_formel" && workMode === "Télétravail") return SURTITRE_TELETRAVAIL;
  return slide.surtitre;
}
export const SURTITRE_TELETRAVAIL = aTraduire("Pour le télétravail");

export type TypeDeJour = "travail" | "repos" | "conges";

/** Le type du jour, lu sur l'occasion par défaut de « Mon rythme » (occasionParDefaut) : travail, cocooning en congés, sinon repos. */
export function typeDeJour(occasionParDefaut: OccasionKey): TypeDeJour {
  if (occasionParDefaut === "travail_formel") return "travail";
  if (occasionParDefaut === "cocooning") return "conges";
  return "repos";
}

/**
 * L'ORDRE DES SLIDES DU JOUR (17/10/2026, demandé : « pendant les congés et/ou le week-end, le carrousel doit pousser d'autres
 * occasions : quotidien, sport, soirée », puis une slide par occasion, ordre validé le même jour). Les trois premières sont tirées à
 * l'ouverture (NB_SLIDES_INITIALES) ; les suivantes, une à une, quand on arrive sur l'avant-dernière slide (etendreCarrousel, store) :
 * l'ouverture de l'Accueil garde le coût de trois slides. Le travail n'est jamais proposé un jour de repos ou de congés.
 */
export function slidesDuJour(type: TypeDeJour, fete?: FeteDuJour | null): readonly SlideId[] {
  const ordre = ordreDuJour(type);
  // LA CARTE D'UNE FÊTE (25/12/2026, feriesEtFetes.ts) passe en tête de l'ordre, avant même les trois premières : le soir d'un réveillon,
  // la carte « Pour le réveillon » suit la tenue de la journée. Une fête dont l'occasion n'a pas de carte ce jour-là en reçoit une.
  const id = fete ? slideDeLOccasion(fete.occasion) : null;
  return id ? [id, ...ordre.filter((x) => x !== id)] : ordre;
}

function ordreDuJour(type: TypeDeJour): readonly SlideId[] {
  if (type === "travail") return ["travail", "quotidien", "soiree", "date", "sport", "voyage", "cocooning", "ceremonie"];
  // Congés à la maison (06/11/2026, demandé : « pendant la période de congés […] le carrousel affiche les occasions liées aux vacances ») :
  // ni travail, ni voyage (on est chez soi), ni cérémonie — une cérémonie planifiée ce jour-là garde sa slide (composerSlides).
  if (type === "conges") return ["quotidien", "cocooning", "sport", "soiree", "date"];
  return ["quotidien", "sport", "soiree", "date", "cocooning", "voyage", "ceremonie"];
}

export const NB_SLIDES_INITIALES = 3;

/** La slide d'une occasion du store ; null pour « all ». */
export function slideDeLOccasion(occasion: OccasionKey | null | undefined): SlideId | null {
  return SLIDES.find((d) => d.occasion === occasion)?.id ?? null;
}

export type SourceSlide = "plan" | "jour" | "proposition";

export interface SlideCarrousel {
  /** Une occasion (SlideId) ; pendant un séjour, `sejour-N` (slidesDuSejour). */
  id: SlideId | `sejour-${number}`;
  occasion: OccasionKey;
  surtitre: string;
  ids: number[];
  source: SourceSlide;
}

export const cleTenue = (ids: readonly number[]) => [...ids].sort((a, b) => a - b).join(",");

export interface EntreeCarrousel {
  /** La tenue du jour du store, déjà reconnue valide (socle résolu) par l'appelant ; vide sinon. */
  tenueDuJour: number[];
  /** L'occasion de cette tenue. */
  occasion: OccasionKey | null | undefined;
  /** Vrai quand la tenue du jour est la tenue planifiée pour aujourd'hui. */
  planAujourdhui: boolean;
  /** Les propositions du moteur, par slide. */
  propositions: Partial<Record<SlideId, number[]>>;
  /** Le type du jour selon « Mon rythme » (slidesDuJour) ; « travail » par défaut. */
  jour?: TypeDeJour;
  /** La fête du jour là où l'on est (feriesEtFetes.ts) : sa carte porte son nom (« Pour Noël »). */
  fete?: FeteDuJour | null;
}

export function composerSlides({ tenueDuJour, occasion, planAujourdhui, propositions, jour = "travail", fete = null }: EntreeCarrousel): SlideCarrousel[] {
  const aLaTenue = tenueDuJour.length > 0;
  const ordre = slidesDuJour(jour, fete);
  const slideDeLaFete = fete ? slideDeLOccasion(fete.occasion) : null;
  const slideDuJour: SlideId | null = !aLaTenue ? null : (slideDeLOccasion(occasion) ?? (planAujourdhui ? ordre[0] : null));
  // Une tenue du jour choisie hors du jeu du jour (le travail un samedi, à la main) garde sa slide : on ne la retire jamais.
  const ids = slideDuJour && !ordre.includes(slideDuJour) ? [slideDuJour, ...ordre] : ordre;
  const defs = ids.map((id) => SLIDES.find((d) => d.id === id)!);
  // La tenue du jour est montrée d'abord : une proposition identique à elle s'efface, jamais l'inverse.
  const vues = new Set<string>(slideDuJour ? [cleTenue(tenueDuJour)] : []);
  const slides: SlideCarrousel[] = [];
  for (const def of defs) {
    const duJour = def.id === slideDuJour;
    const ids = duJour ? tenueDuJour : (propositions[def.id] ?? []);
    if (ids.length === 0) continue;
    if (!duJour) {
      const cle = cleTenue(ids);
      if (vues.has(cle)) continue;
      vues.add(cle);
    }
    slides.push({
      id: def.id,
      // Une tenue planifiée garde l'occasion de son plan ; une proposition, celle de sa slide.
      occasion: duJour && occasion && occasion !== "all" ? occasion : def.occasion,
      surtitre: def.id === slideDeLaFete ? fete!.surtitre : def.surtitre,
      ids,
      source: duJour ? (planAujourdhui ? "plan" : "jour") : "proposition",
    });
  }
  // Le plan d'aujourd'hui en tête, sinon la tenue du jour ; les autres slides dans leur ordre. La tenue du jour en tête (17/10/2026,
  // signalé : « nous sommes samedi, j'ai indiqué travailler du lundi au vendredi, pourquoi me pousser en premier le travail ? ») :
  // l'ordre fixe mettait le Travail devant même un jour non travaillé. La tenue du jour porte l'occasion de la date (« Mon rythme »,
  // occasionParDefaut) ou celle choisie : c'est elle qui ouvre le carrousel — Quotidien le samedi, Travail en semaine.
  const i = slides.findIndex((x) => x.source !== "proposition");
  if (i > 0) slides.unshift(...slides.splice(i, 1));
  return slides;
}

/** Un look de la valise pour le carrousel du séjour : ses pièces, son occasion, l'activité du programme qu'il sert. */
export interface LookDuSejour {
  ids: number[];
  occasion: OccasionKey;
  libelle?: string | null;
}

export const NB_SLIDES_SEJOUR = 6;

/**
 * LE CARROUSEL D'UN SÉJOUR (06/11/2026, demandé : « pendant la période de congés et de voyage, le carrousel de la home est mis à jour
 * pour afficher les occasions liées aux vacances »). Pendant un séjour, la tenue du jour est le look du programme pour ce jour
 * (valiseDuJour.ts) : elle reste en tête, dite par son activité (« Aujourd'hui · Plage ») ; puis le look du soir (« Ce soir · Dîner »),
 * puis les autres looks de la valise, chacun dit par son activité. Rien qui ne soit dans la valise ; jamais deux fois la même tenue.
 */
export function slidesDuSejour(e: {
  tenueDuJour: number[];
  occasion: OccasionKey;
  libelleJournee?: string | null;
  soir?: LookDuSejour | null;
  looks: readonly LookDuSejour[];
}): SlideCarrousel[] {
  if (!e.tenueDuJour.length) return [];
  const slides: SlideCarrousel[] = [
    { id: "sejour-0", occasion: e.occasion, surtitre: e.libelleJournee ? `Aujourd'hui · ${e.libelleJournee}` : "Ta journée", ids: [...e.tenueDuJour], source: "jour" },
  ];
  const vues = new Set([cleTenue(e.tenueDuJour)]);
  const ajouter = (l: LookDuSejour, surtitre: string) => {
    if (slides.length >= NB_SLIDES_SEJOUR || !l.ids.length || vues.has(cleTenue(l.ids))) return;
    vues.add(cleTenue(l.ids));
    slides.push({ id: `sejour-${slides.length}`, occasion: l.occasion, surtitre, ids: [...l.ids], source: "proposition" });
  };
  if (e.soir) ajouter(e.soir, e.soir.libelle ? `Ce soir · ${e.soir.libelle}` : "Ce soir");
  for (const l of e.looks) ajouter(l, l.libelle ?? SLIDES.find((d) => d.occasion === l.occasion)?.surtitre ?? "Ta valise");
  return slides;
}
