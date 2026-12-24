import { basCourt, estBotteHaute, estCuissarde, portePantalon } from "./forme";
import { chaussureAvecSport, tenueDeSport, vaAvecLeSport, huesHarmonious, isNeutralColor, isStatement, rolePieceOf, vetementDeSport } from "./attributes";
import { silhouetteOrienteLaCapsule, styleFit, temperatureDeSaison } from "./capsule";
import { CATS } from "./data";
import { colorimetrieUtilisable } from "./colorimetrie";
import { libelleStyles, paletteColorName, paletteHexes, silhouetteForme, STYLE_ID_TO_CATALOG_LABEL, styleLabel, stylesLabels, type Profile, type StyleId } from "./profile";
import { raisonsSuggestion } from "./capsuleEcran";
import { estRobePull, estSweat, estVesteBlazer, isColRoule } from "./logic";
import type { CapsuleSeason, CategoryKey, Item } from "./types";
import { degresUnite } from "./unites";

/*
 * LES QUATRE ONGLETS DE « MA CAPSULE » (refonte du 01/11/2026, maquettes de la propriétaire : Composer, Explorer, Pièces clés,
 * Détails).
 *
 * Comme capsuleEcran.ts, rien ici ne choisit une pièce de la capsule : `computeDefaultCapsule` le fait et n'est pas touché. Ces
 * fonctions rangent ce qu'il a rendu (et les pièces du dressing de la saison) pour l'afficher, et n'écrivent jamais une phrase
 * qu'une donnée ne rend pas vraie. Pures, donc testées.
 */

/** Une pièce montrée par l'écran : une suggestion de la capsule, ou une pièce du dressing de la saison. */
export interface EntreeCapsule {
  item: Item;
  possedee: boolean;
}

/** Clé d'une entrée, unique même si un identifiant du dressing croise un identifiant du catalogue (favoris, listes React). */
export const cleEntree = (e: EntreeCapsule): string => `${e.possedee ? "d" : "c"}${e.item.id}`;

// ---------------------------------------------------------------------------------------------------------------------------
// COMPOSER
// ---------------------------------------------------------------------------------------------------------------------------

/**
 * Les emplacements de la composition, dans l'ordre des tuiles. Un emplacement montre UNE pièce à la fois ; ses flèches ne
 * changent que lui (brief, 3.2 : « les autres catégories conservent leur sélection »).
 *
 * `facultatif` : l'emplacement peut rester vide (« Sans »), position -1. Les hauts, les bas et les chaussures font la silhouette ;
 * la robe la remplace (une robe choisie retire le haut et le bas de la planche, un haut ou un bas choisi retire la robe).
 */
export type CleEmplacement = "haut" | "bas" | "robe" | "maille" | "dessus" | "chaussures" | "sac" | "bijou" | "accessoire";

export interface DefEmplacement {
  cle: CleEmplacement;
  libelle: string;
  cats: CategoryKey[];
  facultatif: boolean;
}

export const EMPLACEMENTS: DefEmplacement[] = [
  { cle: "haut", libelle: "Hauts", cats: ["haut"], facultatif: false },
  { cle: "bas", libelle: "Bas", cats: ["pantalon", "jean", "jupe", "short"], facultatif: false },
  { cle: "robe", libelle: "Robes", cats: ["robe", "combinaison"], facultatif: true },
  { cle: "maille", libelle: "Mailles", cats: ["pull"], facultatif: true },
  { cle: "dessus", libelle: "Vestes", cats: ["veste", "manteau"], facultatif: true },
  { cle: "chaussures", libelle: "Chaussures", cats: ["chaussures"], facultatif: false },
  { cle: "sac", libelle: "Sacs", cats: ["sac"], facultatif: true },
  // Bijoux et accessoires séparés (05/11/2026, demandé : un collier sous la tuile « Accessoires » et ses lunettes prêtait à confusion).
  { cle: "bijou", libelle: "Bijoux", cats: ["bijou"], facultatif: true },
  { cle: "accessoire", libelle: "Accessoires", cats: ["accessoire"], facultatif: true },
];

export const emplacementDe = (cat: CategoryKey): CleEmplacement | null => EMPLACEMENTS.find((e) => e.cats.includes(cat))?.cle ?? null;

/** Les pièces de chaque emplacement : celles du dressing d'abord, puis les suggestions (même ordre que l'écran d'avant). */
export function piecesParEmplacement(entrees: EntreeCapsule[]): Record<CleEmplacement, EntreeCapsule[]> {
  const out = Object.fromEntries(EMPLACEMENTS.map((e) => [e.cle, [] as EntreeCapsule[]])) as Record<CleEmplacement, EntreeCapsule[]>;
  for (const e of [...entrees.filter((x) => x.possedee), ...entrees.filter((x) => !x.possedee)]) {
    const cle = emplacementDe(e.item.cat);
    if (cle) out[cle].push(e);
  }
  return out;
}

/** Position choisie dans chaque emplacement (-1 : « Sans »). */
export type SelectionComposer = Partial<Record<CleEmplacement, number>>;

/*
 * LE COL ROULÉ SE PORTE SEUL (02/11/2026, signalé sur la planche d'automne : un cache-cœur posé sous un col roulé). Composer ne
 * passe pas par le moteur ; il reprend donc ici, telle quelle, la règle arbitrée le 02/10/2026 dans logic.ts (`isColRoule`) : un
 * col roulé fait le haut, un top dessous ne se verrait pas. Limitée au col roulé comme dans le moteur — les autres pulls restent
 * superposables.
 *
 * Le haut devient facultatif (« Sans ») quand un pull qui fait le haut à lui seul est posé : rôle « base » (`rolePieceOf`, la
 * règle R-B9 du moteur depuis le 26/08/2026). Un pull « calque » (cardigan, gilet, maille oversize) garde un haut dessous.
 */

/** Le pull posé sur la planche (aucun si « Sans » ou si une robe remplace le haut et le bas). */
function maillePosee(groupes: Record<CleEmplacement, EntreeCapsule[]>, sel: SelectionComposer): Item | null {
  const p = position(sel, "maille", groupes.maille.length);
  return p >= 0 ? groupes.maille[p].item : null;
}

/** Vrai si l'emplacement peut rester vide dans cette composition : toujours pour un facultatif, pour le haut sous un pull « base ». */
export function emplacementFacultatif(cle: CleEmplacement, groupes: Record<CleEmplacement, EntreeCapsule[]>, sel: SelectionComposer): boolean {
  if (EMPLACEMENTS.find((e) => e.cle === cle)!.facultatif) return true;
  if (cle !== "haut") return false;
  const pull = maillePosee(groupes, sel);
  return pull !== null && rolePieceOf(pull) === "base";
}

/**
 * La composition d'arrivée. ARBITRAGE ÉDITORIAL (01/11/2026) : la première pièce de chaque emplacement indispensable ; la robe
 * seulement s'il manque un haut ou un bas ; la maille en automne et en hiver ; la veste hors été ; le sac et l'accessoire pour
 * finir la tenue, comme sur la maquette. Un col roulé posé d'office arrive sans haut (02/11/2026, ci-dessus).
 */
export function selectionDeDepart(groupes: Record<CleEmplacement, EntreeCapsule[]>, saison: CapsuleSeason): SelectionComposer {
  const froid = saison === "Automne" || saison === "Hiver";
  const aBase = groupes.haut.length > 0 && groupes.bas.length > 0;
  const sel: SelectionComposer = {};
  for (const e of EMPLACEMENTS) {
    if (!groupes[e.cle].length) continue;
    let actif = true;
    if (e.cle === "robe") actif = !aBase;
    if (e.cle === "maille") actif = froid;
    if (e.cle === "dessus") actif = saison !== "Été";
    sel[e.cle] = actif ? 0 : -1;
  }
  const pull = maillePosee(groupes, sel);
  if (pull && isColRoule(pull) && (sel.haut ?? -1) >= 0) sel.haut = -1;
  // La première pièce de chaque emplacement peut être une brassière : la composition de départ reste en pièces de ville (R-S30).
  return robePullSansMaille(blazerSansSweat(bottesHautesEtBas(cuissardesEtBas(coherenceSport(sel, null, groupes), null, groupes), null, groupes), null, groupes), null, groupes);
}

/**
 * LA COMPOSITION DE DÉPART VIENT DU MOTEUR (13/11/2026, demandé : « afficher le vêtement dans le flat lay selon les règles du moteur. Car
 * tout n'est pas compatible ensemble. Je ne veux pas forcément voir de mailles »). La tenue tirée par generateOutfitWithFallback dans
 * les pièces de la capsule devient la sélection : chaque emplacement prend la pièce que le moteur y a mise, « Sans » sinon — une maille
 * ou une veste n'est donc là que si la tenue la demande. `null` si la tenue n'a ni haut (ou maille « base ») et bas, ni robe : l'appelant garde alors la
 * sélection d'avant (selectionDeDepart), jamais une planche vide.
 */
export function selectionDepuisTenue(groupes: Record<CleEmplacement, EntreeCapsule[]>, ids: readonly number[]): SelectionComposer | null {
  const dans = new Set(ids);
  const sel: SelectionComposer = {};
  for (const e of EMPLACEMENTS) {
    if (!groupes[e.cle].length) continue;
    sel[e.cle] = groupes[e.cle].findIndex((x) => dans.has(x.item.id));
  }
  // Une maille « base » tient lieu de haut (R-S37 du moteur, 12° et moins) : une tenue pull + bas est une vraie tenue (24/12/2026). Elle
  // était refusée ici, et « Autre tenue » de Composer rendait alors la composition de départ, toujours la même.
  const enHaut = (sel.haut ?? -1) >= 0 || (maillePosee(groupes, sel) !== null && emplacementFacultatif("haut", groupes, sel));
  const base = (enHaut && (sel.bas ?? -1) >= 0) || (sel.robe ?? -1) >= 0;
  return base ? sel : null;
}

/** La position d'un emplacement, bornée à ses pièces (une capsule recalculée peut en avoir moins). */
export function position(sel: SelectionComposer, cle: CleEmplacement, n: number): number {
  const p = sel[cle] ?? -1;
  return p >= n ? n - 1 : p;
}

/** Pièce suivante (pas = 1) ou précédente (-1) d'un emplacement, en boucle ; « Sans » fait partie de la boucle s'il est facultatif. */
export function avancer(sel: SelectionComposer, cle: CleEmplacement, groupes: Record<CleEmplacement, EntreeCapsule[]>, pas: 1 | -1): SelectionComposer {
  const n = groupes[cle].length;
  if (n === 0) return sel;
  const min = emplacementFacultatif(cle, groupes, sel) ? -1 : 0;
  const taille = n - min;
  const actuelle = Math.max(position(sel, cle, n), min);
  const suivante = ((actuelle - min + pas + taille) % taille) + min;
  return exclusivite({ ...sel, [cle]: suivante }, cle, groupes);
}

/**
 * LES FLÈCHES ENCHAÎNENT LES CATÉGORIES (05/11/2026, demandé : « si j'ai fini d'explorer les pièces d'une catégorie je bascule à la
 * suivante »). Tant qu'il reste des pièces dans l'emplacement actif, la flèche les fait défiler, comme `avancer` ; arrivé au bout (la
 * dernière pièce en avançant, la première — ou « Sans » — en reculant), elle active l'emplacement voisin et y montre la pièce
 * suivante, ou la précédente. Les emplacements se parcourent en boucle : après le dernier vient le premier.
 */
export function avancerOuChanger(
  sel: SelectionComposer,
  actif: CleEmplacement,
  presents: readonly CleEmplacement[],
  groupes: Record<CleEmplacement, EntreeCapsule[]>,
  pas: 1 | -1
): { sel: SelectionComposer; actif: CleEmplacement } {
  const n = groupes[actif].length;
  const min = emplacementFacultatif(actif, groupes, sel) ? -1 : 0;
  const actuelle = Math.max(position(sel, actif, n), min);
  const auBout = pas === 1 ? actuelle >= n - 1 : actuelle <= min;
  const i = presents.indexOf(actif);
  if (!auBout || presents.length < 2 || i < 0) return { sel: avancer(sel, actif, groupes, pas), actif };
  const voisin = presents[(i + pas + presents.length) % presents.length];
  return { sel: avancer(sel, voisin, groupes, pas), actif: voisin };
}

/** Place une pièce précise dans son emplacement (« Composer avec cette pièce »), les autres emplacements gardant la leur. */
export function choisir(sel: SelectionComposer, cle: CleEmplacement, index: number, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  return exclusivite({ ...sel, [cle]: index }, cle, groupes);
}

/**
 * Ce qui s'exclut, en gardant ce que l'on vient de toucher :
 *   - la robe et le duo haut + bas ;
 *   - le col roulé et le haut (02/11/2026) : poser un col roulé retire le haut, poser un haut retire le col roulé ;
 *   - un haut laissé vide revient dès que plus aucun pull « base » ne le remplace (pull retiré, ou cardigan à sa place).
 */
function exclusivite(sel: SelectionComposer, touche: CleEmplacement, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  let out = sel;
  if (touche === "robe" && (out.robe ?? -1) >= 0) return robePullSansMaille(cuissardesEtBas(out, touche, groupes), touche, groupes);
  if ((touche === "haut" || touche === "bas") && (out.robe ?? -1) >= 0) out = { ...out, robe: -1 };
  const pull = maillePosee(groupes, out);
  const hautPose = (out.haut ?? -1) >= 0;
  if (touche === "maille" && pull && isColRoule(pull) && hautPose) out = { ...out, haut: -1 };
  if (touche === "haut" && hautPose && pull && isColRoule(pull)) out = { ...out, maille: -1 };
  if ((out.haut ?? -1) < 0 && groupes.haut.length > 0 && !emplacementFacultatif("haut", groupes, out)) out = { ...out, haut: 0 };
  // UN HAUT N'EST JAMAIS POSÉ SANS BAS (19/11/2026, signalé sur Capsule › Composer : « si un haut est poussé on voit forcément un bas qui
  // correspond »). Une tenue du moteur avec une robe laisse le bas à « Sans » ; quand la robe repasse à « Sans », le haut revenait (ligne
  // ci-dessus) mais pas le bas. Sans robe, le bas revient donc aussi : celui qui s'accorde au haut posé (basAccorde).
  if (position(out, "robe", groupes.robe.length) < 0 && position(out, "bas", groupes.bas.length) < 0 && groupes.bas.length > 0) out = { ...out, bas: basAccorde(groupes, out) };
  // LES COLLANTS NE SONT PAS UN BAS (19/11/2026, précisé : « les collants ne sont pas un bas ») : ils se portent sous une robe, une jupe ou
  // un short (R-B19 du moteur). Sous un pantalon ou un jean, ils sont retirés ; sans bas ni robe, ils ne tiennent jamais lieu de bas
  // (ci-dessus, un vrai bas revient).
  const pa = position(out, "accessoire", groupes.accessoire.length);
  const pb = position(out, "bas", groupes.bas.length);
  const robePosee = position(out, "robe", groupes.robe.length) >= 0;
  if (pa >= 0 && groupes.accessoire[pa].item.accessoireType === "Collants" && !robePosee && pb >= 0 && !["jupe", "short"].includes(groupes.bas[pb].item.cat)) {
    out = { ...out, accessoire: -1 };
  }
  // PAS DE VÊTEMENT DE SPORT SANS BASKETS (20/11/2026, demandé : « pas de pantalon de sport ou de haut de sport avec des chaussures autres
  // que des baskets », R-S29 du moteur). Ce que l'on vient de toucher est gardé : poser une pièce de sport passe les chaussures en baskets ;
  // choisir des chaussures de ville remplace la pièce de sport de son emplacement par une qui ne l'est pas. Sans baskets ni autre pièce,
  // la composition reste telle quelle : la personne compose, rien n'est inventé.
  out = coherenceSport(out, touche, groupes);
  out = sportEtBaskets(out, touche, groupes);
  out = bottesHautesEtBas(cuissardesEtBas(out, touche, groupes), touche, groupes);
  out = blazerSansSweat(out, touche, groupes);
  out = robePullSansMaille(out, touche, groupes);
  return out;
}

/**
 * PAS DE MAILLE SUR UNE ROBE PULL (06/12/2026, signalé sur « Ma sélection du moment » : une robe pull écrue et un pull col roulé noir,
 * l'emplacement Robes parcouru à la main ; règle déjà tenue par le moteur, estRobePull). Composer ne passe pas par le moteur : la règle
 * est reprise ici, comme le blazer et le sweat. Ce que l'on vient de toucher est gardé : poser une robe pull retire la maille ; poser
 * une maille sur une robe pull retire la robe, et le haut et le bas reviennent. Pour la composition de départ (`touche` null), la
 * maille s'efface.
 */
function robePullSansMaille(sel: SelectionComposer, touche: CleEmplacement | null, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const pr = position(sel, "robe", groupes.robe.length);
  const robe = pr >= 0 ? groupes.robe[pr].item : null;
  if (!robe || !estRobePull(robe) || position(sel, "maille", groupes.maille.length) < 0) return sel;
  if (touche !== "maille") return { ...sel, maille: -1 };
  let out: SelectionComposer = { ...sel, robe: -1 };
  const pull = maillePosee(groupes, out);
  if (position(out, "bas", groupes.bas.length) < 0 && groupes.bas.length > 0) out = { ...out, bas: basAccorde(groupes, out) };
  if (position(out, "haut", groupes.haut.length) < 0 && groupes.haut.length > 0 && !(pull && isColRoule(pull)) && !emplacementFacultatif("haut", groupes, out)) {
    out = { ...out, haut: 0 };
  }
  return out;
}

/**
 * PAS DE BLAZER AVEC UN SWEAT (03/12/2026, signalé sur « Ma sélection du moment » : t-shirt, hoodie et blazer, l'emplacement Vestes
 * parcouru à la main ; demandé : « une veste blazer ne s'associe pas à un sweat », R-B27 du moteur). Composer ne passe pas par le
 * moteur : la règle est reprise ici. Ce que l'on vient de toucher est gardé : poser un blazer retire le sweat (la maille passe à
 * « Sans », un haut sweat cède la place au premier haut qui n'en est pas un) ; poser un sweat retire le blazer. Pour la composition de
 * départ (`touche` null), le blazer reste et la maille sweat s'efface. Sans haut de rechange, la composition reste telle quelle.
 */
function blazerSansSweat(sel: SelectionComposer, touche: CleEmplacement | null, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const piece = (cle: CleEmplacement) => {
    const p = position(sel, cle, groupes[cle].length);
    return p >= 0 ? groupes[cle][p].item : null;
  };
  const veste = piece("dessus");
  if (!veste || !estVesteBlazer(veste)) return sel;
  const robe = position(sel, "robe", groupes.robe.length) >= 0;
  const maille = piece("maille");
  const haut = robe ? null : piece("haut");
  if (!(maille && estSweat(maille)) && !(haut && estSweat(haut))) return sel;
  if (touche === "maille" || (touche === "haut" && haut && estSweat(haut))) return { ...sel, dessus: -1 };
  let out = sel;
  if (maille && estSweat(maille)) out = { ...out, maille: -1 };
  if (haut && estSweat(haut)) {
    const autre = groupes.haut.findIndex((e) => !estSweat(e.item));
    if (autre >= 0) out = { ...out, haut: autre };
    else if (emplacementFacultatif("haut", groupes, out)) out = { ...out, haut: -1 };
    else out = { ...out, dessus: -1 };
  }
  return out;
}

const EMPLACEMENTS_VETEMENTS: CleEmplacement[] = ["haut", "bas", "robe", "maille", "dessus"];

/**
 * PAS DE TENUE DE SPORT AVEC DES PIÈCES NON SPORT (20/11/2026, demandé en capture d'une brassière sur une jupe, un trench et des collants :
 * « pas de brassière ou tenue de sport avec des pièces non sport », R-S30 du moteur). Une pièce de sport au sens strict (tenueDeSport :
 * brassière, legging, jogging…) ne se pose qu'avec des vêtements de sport (vetementDeSport : un sweat, un coupe-vent y vont).
 * Ce que l'on vient de toucher est gardé : poser la brassière fait passer les autres vêtements en pièces de sport (une couche facultative
 * sans équivalent de sport est retirée) ; poser une pièce de ville, ou la composition de départ (`touche` null), remplace les pièces de
 * sport strictes. Les collants n'accompagnent pas une tenue de sport. Sans pièce compatible pour un emplacement obligatoire, il reste tel
 * quel : rien n'est inventé.
 */
export function coherenceSport(sel: SelectionComposer, touche: CleEmplacement | null, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const robe = position(sel, "robe", groupes.robe.length) >= 0;
  const actifs = EMPLACEMENTS_VETEMENTS.filter((cle) => (robe ? cle !== "haut" && cle !== "bas" : cle !== "robe"));
  const pose = (cle: CleEmplacement) => {
    const p = position(sel, cle, groupes[cle].length);
    return p >= 0 ? groupes[cle][p].item : null;
  };
  const stricts = actifs.filter((cle) => {
    const it = pose(cle);
    return it !== null && tenueDeSport(it);
  });
  if (!stricts.length) return sel;
  // Rien à accorder : la tenue de sport n'a que des pièces qui vont avec le sport.
  if (
    actifs.every((cle) => {
      const it = pose(cle);
      return it === null || vaAvecLeSport(it);
    })
  )
    return sel;
  const facultatif = (cle: CleEmplacement) => EMPLACEMENTS.find((e) => e.cle === cle)?.facultatif ?? false;
  let out: SelectionComposer = { ...sel };
  const garderLeSport = touche !== null && stricts.includes(touche);
  const aRemplacer = garderLeSport
    ? actifs.filter((cle) => {
        const it = pose(cle);
        return it !== null && !vaAvecLeSport(it);
      })
    : stricts;
  for (const cle of aRemplacer) {
    const i = groupes[cle].findIndex((e) => (garderLeSport ? vaAvecLeSport(e.item) : !tenueDeSport(e.item)));
    if (i >= 0) out = { ...out, [cle]: i };
    else if (facultatif(cle)) out = { ...out, [cle]: -1 };
  }
  // Les collants sous une tenue qui reste de sport : retirés.
  const resteSport = actifs.some((cle) => {
    const p = position(out, cle, groupes[cle].length);
    return p >= 0 && tenueDeSport(groupes[cle][p].item);
  });
  const pa = position(out, "accessoire", groupes.accessoire.length);
  if (resteSport && pa >= 0 && groupes.accessoire[pa].item.accessoireType === "Collants") out = { ...out, accessoire: -1 };
  return out;
}

// Baskets, ou chaussons (précisé le 20/11/2026 : télétravail et cocooning) — chaussureAvecSport.
const estBasket = (it: Item) => it.cat === "chaussures" && chaussureAvecSport(it);
const EMPLACEMENTS_SPORT: CleEmplacement[] = ["haut", "maille", "bas"];

function sportEtBaskets(sel: SelectionComposer, touche: CleEmplacement, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const robe = position(sel, "robe", groupes.robe.length) >= 0;
  const pose = (cle: CleEmplacement) => {
    const p = position(sel, cle, groupes[cle].length);
    return p >= 0 ? groupes[cle][p].item : null;
  };
  const deSport = EMPLACEMENTS_SPORT.filter((cle) => !(robe && cle !== "maille")).filter((cle) => {
    const it = pose(cle);
    return it !== null && vetementDeSport(it);
  });
  const chaussures = pose("chaussures");
  if (!deSport.length || !chaussures || estBasket(chaussures)) return sel;
  if (touche === "chaussures") {
    let out = sel;
    for (const cle of deSport) {
      const autre = groupes[cle].findIndex((e) => !vetementDeSport(e.item));
      if (autre >= 0) out = { ...out, [cle]: autre };
    }
    return out;
  }
  const baskets = groupes.chaussures.findIndex((e) => estBasket(e.item));
  return baskets >= 0 ? { ...sel, chaussures: baskets } : sel;
}

/**
 * DES CUISSARDES AVEC UN BAS COURT SEULEMENT (01/12/2026, R-S32 du moteur : « Les cuissardes ne sont pas compatibles avec des pantalons !
 * Que des shorts ou jupes ou robes courtes »). Ce que l'on vient de toucher est gardé : poser des cuissardes fait passer le bas (ou la
 * robe) à une pièce courte, s'il y en a une ; sinon, ou quand on touche une autre pièce, les cuissardes laissent place à une autre paire.
 * Sans autre paire, la composition reste telle quelle : la personne compose, rien n'est inventé.
 */
/**
 * R-S42 À LA COMPOSITION (16/12/2026) : pas de bottes hautes avec un pantalon ou un jean. Toucher les chaussures pour des bottes
 * hautes pose une jupe ou un short s'il y en a ; toucher le bas pour un pantalon remplace les bottes hautes par une autre paire. Sans
 * autre choix, rien n'est inventé.
 */
function bottesHautesEtBas(sel: SelectionComposer, touche: CleEmplacement | null, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const pc = position(sel, "chaussures", groupes.chaussures.length);
  if (pc < 0 || !estBotteHaute(groupes.chaussures[pc].item)) return sel;
  if (position(sel, "robe", groupes.robe.length) >= 0) return sel;
  const pb = position(sel, "bas", groupes.bas.length);
  if (pb < 0 || !portePantalon([groupes.bas[pb].item])) return sel;
  if (touche === "chaussures") {
    const jupe = groupes.bas.findIndex((e) => !portePantalon([e.item]));
    if (jupe >= 0) return { ...sel, bas: jupe };
  }
  const autre = groupes.chaussures.findIndex((e) => !estBotteHaute(e.item));
  return autre >= 0 ? { ...sel, chaussures: autre } : sel;
}

function cuissardesEtBas(sel: SelectionComposer, touche: CleEmplacement | null, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const pc = position(sel, "chaussures", groupes.chaussures.length);
  if (pc < 0 || !estCuissarde(groupes.chaussures[pc].item)) return sel;
  const robe = position(sel, "robe", groupes.robe.length) >= 0;
  const jambe: CleEmplacement = robe ? "robe" : "bas";
  const pj = position(sel, jambe, groupes[jambe].length);
  if (pj >= 0 && basCourt(groupes[jambe][pj].item)) return sel;
  if (touche === "chaussures") {
    const court = groupes[jambe].findIndex((e) => basCourt(e.item));
    if (court >= 0) return { ...sel, [jambe]: court };
  }
  const autre = groupes.chaussures.findIndex((e) => !estCuissarde(e.item));
  return autre >= 0 ? { ...sel, chaussures: autre } : sel;
}

/**
 * Le bas qui va avec le haut posé : une couleur neutre, sinon une teinte voisine ou complémentaire (huesHarmonious, la règle d'harmonie
 * du moteur), sinon le premier bas — l'ordre de l'emplacement (le dressing d'abord) départage.
 */
function basAccorde(groupes: Record<CleEmplacement, EntreeCapsule[]>, sel: SelectionComposer): number {
  const p = position(sel, "haut", groupes.haut.length);
  const haut = p >= 0 ? groupes.haut[p].item : null;
  // Des collants posés (ceux de la robe) : une jupe ou un short, jamais un pantalon par-dessus (la règle du moteur, R-B19).
  const pa = position(sel, "accessoire", groupes.accessoire.length);
  const collants = pa >= 0 && groupes.accessoire[pa].item.accessoireType === "Collants";
  const indices = groupes.bas.map((_, i) => i).filter((i) => !collants || ["jupe", "short"].includes(groupes.bas[i].item.cat));
  const parmi = indices.length ? indices : groupes.bas.map((_, i) => i);
  const neutre = parmi.find((i) => isNeutralColor(groupes.bas[i].item.color));
  if (neutre !== undefined) return neutre;
  const accorde = haut ? parmi.find((i) => huesHarmonious(haut.hex, groupes.bas[i].item.hex)) : undefined;
  return accorde ?? parmi[0];
}

/** Les pièces posées sur la planche, dans l'ordre des emplacements. Une robe choisie remplace le haut et le bas. */
/**
 * LA SILHOUETTE TOUJOURS COMPLÈTE À L'AFFICHAGE (01/12/2026, signalé sur Capsule › Composer : un haut, une maille, des chaussures,
 * aucun bas). La règle « un haut n'est jamais posé sans bas » (19/11/2026, exclusivite) ne jouait qu'au toucher d'un emplacement ;
 * une sélection gardée avec une robe (tenue du moteur : le bas à « Sans ») perdait sa robe quand la capsule se recalculait (météo,
 * saison : la liste des robes change), et le haut s'affichait seul. Sans robe posée : le haut revient s'il n'est pas facultatif, et le
 * bas revient (celui qui s'accorde au haut, basAccorde). Sans aucun bas dans la capsule, rien n'est inventé. Pure.
 */
export function silhouetteComplete(groupes: Record<CleEmplacement, EntreeCapsule[]>, sel: SelectionComposer): SelectionComposer {
  if (position(sel, "robe", groupes.robe.length) >= 0) return sel;
  let out = sel;
  if (position(out, "haut", groupes.haut.length) < 0 && groupes.haut.length > 0 && !emplacementFacultatif("haut", groupes, out)) out = { ...out, haut: 0 };
  if (position(out, "bas", groupes.bas.length) < 0 && groupes.bas.length > 0) out = { ...out, bas: basAccorde(groupes, out) };
  return bottesHautesEtBas(sansCollantsSousPantalon(out, groupes), null, groupes);
}

/**
 * PAS DE COLLANTS SOUS UN PANTALON, À L'AFFICHAGE AUSSI (16/12/2026, signalé sur Capsule › Composer : un pantalon, des ballerines et des
 * collants). La règle du 19/11/2026 (exclusivite) ne jouait qu'au toucher d'un emplacement ; une tenue du moteur avec une robe et des
 * collants, dont la robe sort de la capsule recalculée, recevait un pantalon (ci-dessus) et gardait ses collants. Ils sont retirés.
 */
function sansCollantsSousPantalon(sel: SelectionComposer, groupes: Record<CleEmplacement, EntreeCapsule[]>): SelectionComposer {
  const pa = position(sel, "accessoire", groupes.accessoire.length);
  const pb = position(sel, "bas", groupes.bas.length);
  if (pa < 0 || groupes.accessoire[pa].item.accessoireType !== "Collants") return sel;
  if (position(sel, "robe", groupes.robe.length) >= 0 || pb < 0 || ["jupe", "short"].includes(groupes.bas[pb].item.cat)) return sel;
  return { ...sel, accessoire: -1 };
}

export function piecesComposees(groupes: Record<CleEmplacement, EntreeCapsule[]>, sel: SelectionComposer): EntreeCapsule[] {
  const robe = position(sel, "robe", groupes.robe.length) >= 0;
  const out: EntreeCapsule[] = [];
  for (const e of EMPLACEMENTS) {
    if (robe && (e.cle === "haut" || e.cle === "bas")) continue;
    const p = position(sel, e.cle, groupes[e.cle].length);
    if (p >= 0) out.push(groupes[e.cle][p]);
  }
  return out;
}

/**
 * « Pourquoi cette tenue ? » de Composer. La composition est faite par l'utilisatrice, pas par le moteur : on ne dit donc que ce
 * que les données de SES pièces rendent vrai, sans score ni compatibilité inventés (brief, 3.4). Aucune raison : la zone ne
 * s'affiche pas.
 *   - style : toutes les pièces vêtements sont dans un style du profil (`styleFit`, le filtre de la capsule) ;
 *   - palette : les pièces dont la teinte exacte est une couleur choisie du profil ;
 *   - couleurs : chaque paire de pièces principales (haut, bas, robe, maille, veste) a des teintes voisines ou complémentaires
 *     (`huesHarmonious`, la règle d'harmonie du moteur) ;
 *   - indispensables : au moins deux pièces indispensables (`estBasiqueCapsule`).
 */
export function raisonsComposition(pieces: Item[], profile: Profile): string[] {
  const raisons: string[] = [];
  const vetements = pieces.filter((it) => !["chaussures", "sac", "bijou", "accessoire"].includes(it.cat));
  const style = (profile.styles || []).find((id) => {
    const libelle = STYLE_ID_TO_CATALOG_LABEL[id as StyleId];
    return libelle && vetements.length > 0 && vetements.every((it) => styleFit(it, libelle));
  });
  if (style) raisons.push(`Toutes ses pièces sont dans ton style ${styleLabel(style, profile.gender)}.`);
  const palette = new Set(paletteHexes(profile).map((h) => h.toLowerCase()));
  const dansPalette = pieces.filter((it) => palette.has(it.hex.toLowerCase())).length;
  if (dansPalette > 0) raisons.push(dansPalette > 1 ? `${dansPalette} pièces aux couleurs de ta palette.` : "Une pièce aux couleurs de ta palette.");
  if (vetements.length >= 2 && vetements.every((a, i) => vetements.slice(i + 1).every((b) => huesHarmonious(a.hex, b.hex)))) {
    raisons.push("Des couleurs voisines ou complémentaires, qui s'accordent.");
  }
  const indispensables = pieces.filter((it) => it.estBasiqueCapsule).length;
  if (indispensables >= 2) raisons.push(`Construite sur ${indispensables} indispensables, faciles à associer.`);
  return raisons;
}

/*
 * « UNE SÉLECTION PENSÉE POUR TOI » (05/11/2026, brief « Évolution UX/UI – Onglet Composer ») : remplace « Pourquoi cette tenue ? »,
 * dont l'intitulé laissait croire à une tenue complète. Le panneau dit ce qui a RÉELLEMENT orienté la sélection de la capsule
 * (`computeDefaultCapsule`, capsule.ts), et seulement ce qui s'applique à ce profil :
 *
 *   · le style — la capsule retient en priorité les pièces du catalogue associées à ses styles (repli sur tout le catalogue sous 18) ;
 *   · les couleurs — la palette DÉCLARÉE (couleurs, ton, intensité), via `paletteFit`. PAS la colorimétrie : le questionnaire de
 *     colorimétrie oriente les tenues (colorimetrieMoteur.ts), jamais la sélection de la capsule ; l'écrire ici serait faux ;
 *   · la saison — pièces déclarées pour elle (ou toutes saisons), adaptées à sa température représentative ;
 *   · la silhouette — seulement si elle oriente la sélection (`morphologieOrienteLaSelection`, la même liste que le moteur) ;
 *   · le dressing — les chiffres réels des pièces montrées.
 */
export interface CritereSelection {
  cle: "style" | "couleurs" | "colorimetrie" | "saison" | "silhouette" | "dressing";
  titre: string;
  valeur: string;
  texte: string;
}

/** « adaptées à l'automne », « au printemps » : la préposition et l'article de chaque saison (textes du 05/11/2026). */
const A_LA_SAISON: Record<CapsuleSeason, string> = { Printemps: "au printemps", Été: "à l'été", Automne: "à l'automne", Hiver: "à l'hiver" };

export function criteresDeSelection(p: {
  profile: Profile;
  /** Le style exploré (« Aperçu du style … »), sinon null : la capsule est alors celle d'un autre style. */
  styleExplore: string | null;
  saison: CapsuleSeason;
  possedees: number;
  suggestions: number;
}): CritereSelection[] {
  const { profile, styleExplore, saison } = p;
  const out: CritereSelection[] = [];
  const styles = styleExplore ? [styleExplore] : profile.styles || [];
  const libelle = libelleStyles(styles, profile.gender);
  if (libelle) {
    out.push({
      cle: "style",
      titre: styleExplore ? "Le style exploré" : stylesLabels(styles, profile.gender).length > 1 ? "Tes styles" : "Ton style",
      valeur: libelle,
      texte:
        (styleExplore ? "Un aperçu d'un autre style que le tien. " : "") +
        "Des pièces sélectionnées en priorité dans tes univers de style. Si nécessaire, la sélection s'ouvre à d'autres styles pour composer une capsule suffisamment variée.",
    });
  }
  const noms = paletteHexes(profile).map(paletteColorName).filter((n): n is string => Boolean(n));
  if (noms.length || profile.paletteAffinite || profile.paletteIntensite) {
    out.push({
      cle: "couleurs",
      titre: "Tes couleurs préférées",
      valeur: noms.length ? noms.slice(0, 4).join(", ") + (noms.length > 4 ? ` et ${noms.length - 4} autre${noms.length > 5 ? "s" : ""}` : "") : "Tes préférences de ton et d'intensité",
      texte:
        "Tes préférences de couleurs guident la sélection. Les pièces aux nuances ou intensités moins adaptées à tes préférences sont écartées lorsque le catalogue le permet.",
    });
  }
  // LA COLORIMÉTRIE (15/11/2026) : la capsule la lit juste après les couleurs préférées (capsule.ts, colorimetrieCapsule).
  if (colorimetrieUtilisable(profile.colorimetrie)) {
    out.push({
      cle: "colorimetrie",
      titre: "Ta colorimétrie",
      valeur: profile.colorimetrie.libelle ?? "Ta saison",
      texte: "Juste après tes couleurs préférées, Capsela privilégie les couleurs de ta saison, signature et neutres, sans écarter aucune pièce.",
    });
  }
  out.push({
    cle: "saison",
    titre: "La saison",
    valeur: `${saison} · Environ ${degresUnite(temperatureDeSaison(saison))}`,
    texte: `Des pièces adaptées ${A_LA_SAISON[saison]}, privilégiant celles prévues pour cette saison ou portables toute l'année.`,
  });
  if (!styleExplore && silhouetteOrienteLaCapsule(profile.morphology)) {
    out.push({
      cle: "silhouette",
      titre: "Ta silhouette",
      valeur: silhouetteForme(profile.morphology),
      texte: "Entre deux pièces proches, la sélection retient les coupes conseillées pour ta silhouette.",
    });
  }
  const total = p.possedees + p.suggestions;
  if (total > 0) {
    const pl = (n: number, s: string) => `${n} ${s}${n > 1 ? "s" : ""}`;
    out.push({
      cle: "dressing",
      titre: "Ton dressing",
      valeur: `${pl(p.possedees, "pièce")} intégrée${p.possedees > 1 ? "s" : ""} · ${pl(p.suggestions, "suggestion")} Capsela`,
      texte: styleExplore
        ? "Aperçu d'un autre style : les pièces de ton dressing n'entrent pas dans cette sélection."
        : p.possedees > 0
          ? "Tes propres pièces rejoignent la sélection. Capsela les complète avec de nouvelles suggestions pour enrichir chaque catégorie."
          : "Aucune pièce de ton dressing pour cette saison pour l'instant : la sélection repose sur les suggestions Capsela.",
    });
  }
  return out;
}

/**
 * L'accroche du composant : les critères présents, dans l'ordre du brief. « Ta palette de couleurs » est devenu « tes couleurs
 * préférées » et « ta colorimétrie » s'y ajoute le 15/11/2026 (deux notions distinctes, la seconde lue par la capsule depuis ce jour).
 */
export function accrocheSelection(criteres: readonly CritereSelection[]): string {
  const morceaux = [
    criteres.some((c) => c.cle === "style") && "ton style",
    criteres.some((c) => c.cle === "couleurs") && "tes couleurs préférées",
    criteres.some((c) => c.cle === "colorimetrie") && "ta colorimétrie",
    criteres.some((c) => c.cle === "saison") && "la saison",
  ].filter((m): m is string => Boolean(m));
  if (!morceaux.length) return "";
  const liste = morceaux.length > 1 ? `${morceaux.slice(0, -1).join(", ")} et ${morceaux[morceaux.length - 1]}` : morceaux[0];
  return `Des pièces choisies pour ${liste}.`;
}

// ---------------------------------------------------------------------------------------------------------------------------
// EXPLORER
// ---------------------------------------------------------------------------------------------------------------------------

export type TriExplorer = "capsule" | "dressing" | "suggestions" | "nom";

export interface FiltresExplorer {
  /** "toutes", "favoris" ou une catégorie. */
  categorie: "toutes" | "favoris" | CategoryKey;
  /** Nom de couleur (Item.color), ou null. */
  couleur: string | null;
  tri: TriExplorer;
}

export const FILTRES_PAR_DEFAUT: FiltresExplorer = { categorie: "toutes", couleur: null, tri: "capsule" };

/** Les catégories présentes, dans l'ordre de CATS, avec leur nombre de pièces. Jamais une catégorie vide (brief, 4.2). */
export function categoriesPresentes(entrees: EntreeCapsule[]): { cat: CategoryKey; libelle: string; n: number }[] {
  return CATS.map(([cat, , pluriel]) => ({ cat, libelle: pluriel, n: entrees.filter((e) => e.item.cat === cat).length })).filter((c) => c.n > 0);
}

/** Les couleurs présentes, de la plus représentée à la moins, avec leur teinte. Une pièce sans nom de couleur n'en ajoute pas. */
export function couleursPresentes(entrees: EntreeCapsule[]): { nom: string; hex: string; n: number }[] {
  const parNom = new Map<string, { nom: string; hex: string; n: number }>();
  for (const { item } of entrees) {
    const nom = (item.color || "").trim();
    if (!nom) continue;
    const cle = nom.toLowerCase();
    const c = parNom.get(cle);
    if (c) c.n += 1;
    else parNom.set(cle, { nom, hex: item.hex, n: 1 });
  }
  return [...parNom.values()].sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, "fr"));
}

export function filtrerExplorer(entrees: EntreeCapsule[], f: FiltresExplorer, favoris: ReadonlySet<string>): EntreeCapsule[] {
  const gardees = entrees.filter(
    (e) =>
      (f.categorie === "toutes" || (f.categorie === "favoris" ? favoris.has(cleEntree(e)) : e.item.cat === f.categorie)) &&
      (!f.couleur || (e.item.color || "").trim().toLowerCase() === f.couleur.toLowerCase())
  );
  const rangCat = (e: EntreeCapsule) => CATS.findIndex(([c]) => c === e.item.cat);
  const ordre = new Map(entrees.map((e, i) => [cleEntree(e), i]));
  const capsule = (a: EntreeCapsule, b: EntreeCapsule) => rangCat(a) - rangCat(b) || ordre.get(cleEntree(a))! - ordre.get(cleEntree(b))!;
  const tris: Record<TriExplorer, (a: EntreeCapsule, b: EntreeCapsule) => number> = {
    capsule,
    dressing: (a, b) => Number(b.possedee) - Number(a.possedee) || capsule(a, b),
    suggestions: (a, b) => Number(a.possedee) - Number(b.possedee) || capsule(a, b),
    nom: (a, b) => a.item.name.localeCompare(b.item.name, "fr"),
  };
  return [...gardees].sort(tris[f.tri]);
}

// ---------------------------------------------------------------------------------------------------------------------------
// PIÈCES CLÉS
// ---------------------------------------------------------------------------------------------------------------------------

/**
 * Deux familles (arbitré par la propriétaire le 01/11/2026 : « stratégique on enlève ») :
 *   - Indispensable : `estBasiqueCapsule`, la donnée du catalogue que la sélection lit comme départage ;
 *   - Signature : `isStatement`, la lecture qui réserve sa place à une pièce de caractère dans la sélection.
 * Une pièce qui serait les deux est Signature (ce qu'elle a de plus distinctif).
 */
export type FamilleCle = "indispensable" | "signature";

export interface PieceCle {
  item: Item;
  famille: FamilleCle;
  /** Une phrase vraie : ce que dit la famille, puis la première raison que la sélection a lue pour cette pièce. */
  explication: string;
}

const PHRASE_FAMILLE: Record<FamilleCle, string> = {
  indispensable: "Une base facile à associer.",
  signature: "Elle donne du caractère à tes tenues.",
};

/**
 * 5 à 8 pièces au plus, PARMI les suggestions de la capsule. Les pièces clés de saison déjà retenues (`piecesCles`) passent devant
 * si elles qualifient ; ensuite une pièce par catégorie avant d'en prendre une seconde, pour que la sélection couvre la silhouette ;
 * 3 signatures au plus, pour rester une sélection. Sans aucune pièce qualifiée, la liste est vide et l'onglet le dit.
 */
export function piecesClesParFamille(capsule: Item[], prioritaires: Item[], profile: Profile, max = 8): PieceCle[] {
  const familleDe = (it: Item): FamilleCle | null => (isStatement(it) ? "signature" : it.estBasiqueCapsule ? "indispensable" : null);
  const candidates = [...prioritaires.filter((p) => capsule.some((c) => c.id === p.id)), ...capsule].filter(
    (it, i, arr) => arr.findIndex((x) => x.id === it.id) === i && familleDe(it)
  );
  const retenues: Item[] = [];
  const signatures = () => retenues.filter((it) => familleDe(it) === "signature").length;
  for (const passe of [0, 1]) {
    for (const it of candidates) {
      if (retenues.length >= max) break;
      if (retenues.includes(it)) continue;
      if (familleDe(it) === "signature" && signatures() >= 3) continue;
      if (passe === 0 && retenues.some((r) => r.cat === it.cat)) continue;
      retenues.push(it);
    }
  }
  return retenues.map((item) => {
    const famille = familleDe(item)!;
    const raison = raisonsSuggestion(item, profile).find((r) => r.cle !== "indispensable");
    return { item, famille, explication: raison ? `${PHRASE_FAMILLE[famille]} ${raison.texte}.` : PHRASE_FAMILLE[famille] };
  });
}

// ---------------------------------------------------------------------------------------------------------------------------
// DÉTAILS
// ---------------------------------------------------------------------------------------------------------------------------

export interface DetailsCapsule {
  pieces: number;
  couleurs: number;
  categories: number;
  palette: { nom: string; hex: string; n: number }[];
  composition: { cat: CategoryKey; libelle: string; n: number }[];
  dansLeDressing: number;
  suggestions: number;
  indispensables: number;
  signatures: number;
}

/**
 * Les chiffres de l'onglet Détails, tous COMPTÉS sur les pièces affichées. Pas de nombre d'associations : la formule
 * combinatoire a été retirée le 22/09/2026, l'audit l'ayant trouvée fausse de ×0,5 à ×1,7 (cf. compteur-looks.audit.ts).
 */
export function detailsCapsule(entrees: EntreeCapsule[]): DetailsCapsule {
  const palette = couleursPresentes(entrees);
  const composition = categoriesPresentes(entrees);
  const suggestions = entrees.filter((e) => !e.possedee).map((e) => e.item);
  return {
    pieces: entrees.length,
    couleurs: palette.length,
    categories: composition.length,
    palette,
    composition,
    dansLeDressing: entrees.filter((e) => e.possedee).length,
    suggestions: suggestions.length,
    indispensables: suggestions.filter((it) => it.estBasiqueCapsule && !isStatement(it)).length,
    signatures: suggestions.filter((it) => isStatement(it)).length,
  };
}
