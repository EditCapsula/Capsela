"use client";

import PourLExterieur from "@/components/PourLExterieur";
import { separerCoucheExterieure } from "@/lib/coucheExterieure";
import { lookContreLaMeteo } from "@/lib/meteoDuLook";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { masquerMenuActions } from "@/lib/menuActions";
import AppHeader from "@/components/AppHeader";
import { afficherToast } from "@/components/ToastCapsela";
import { useQuotaTenues } from "@/components/QuotaTenues";
import BottomSheet from "@/components/BottomSheet";
import FilEtapes from "@/components/FilEtapes";
import PlancheLook from "@/components/PlancheLook";
import Input from "@/components/Input";
import SegmentedControl from "@/components/SegmentedControl";
import TabBar from "@/components/TabBar";
import { useAuth } from "@/lib/auth";
import { resolveItemImage } from "@/lib/catalogImages";
import { occasionShortLabel } from "@/lib/data";
import { jourLocal } from "@/lib/outfitFeedback";
import { villeDuLieu } from "@/lib/planifier";
import { HORIZON_PREVISION_JOURS, previsionPour, type Prevision } from "@/lib/prevision";
import { paletteHexes } from "@/lib/profile";
import { colorimetrieMoteur } from "@/lib/colorimetrieMoteur";
import { computeDefaultCapsule } from "@/lib/capsule";
import { useCapsela } from "@/lib/store";
import { peutCreerValise } from "@/lib/premium";
import type { CategoryKey, Item, OccasionKey } from "@/lib/types";
import {
  allegement,
  alternatives,
  amplitudeHabituelle,
  amplitudePrevue,
  categoriesPourCompleter,
  poolDeLaValise,
  FORMATS_BAGAGE,
  nomBagage,
  NomBagage,
  capaciteDe,
  UNITES_MOYENNES_PAR_PIECE,
  unitesDe,
  volumeDe,
  volumePorteAuTrajet,
  cibleDeVolume,
  composerValiseVariee,
  conseilMeteo,
  dateDe,
  DUREE_MAX_JOURS,
  etatJauge,
  generateurMoteur,
  GROUPES_VALISE,
  joursDuSejour,
  libelleDuree,
  lookAChaussuresEtSac,
  lookChezSoi,
  looksDeLaValise,
  looksParPiece,
  SEUIL_POLYVALENTE,
  nomCategorie,
  occasionsCouvertes,
  occasionsDeLaPiece,
  occasionsDuLook,
  occasionsRetenues,
  MINIMUM_PIECES_VALISE,
  meteosPrevuesDuSejour,
  pluieAnnoncee,
  pretPourUneValise,
  resumeLook,
  dansLOrdreDuLook,
  situationsDuProgramme,
  capsuleDuSejour,
  type SituationValise,
  type LookValise,
  type MeteoJour,
  type TailleBagage,
  type TypeSejour,
} from "@/lib/valise";
import { decalerMois, grilleDuMois, toucherJour } from "@/lib/calendrierPeriode";
import { articlesChecklist, progressionChecklist, raisonsPartagees, sectionsChecklist, type FiltreChecklist, type Progression, type SectionChecklist } from "@/lib/checklistValise";
import { lireNomEvenement } from "@/lib/lectureEvenement";
import {
  CATEGORIES_IDEES,
  IDEES_GENERIQUES,
  LIBELLE_MAX,
  activiteDeLOccasion,
  activiteDuLibelle,
  activitesDesChoix,
  ajouterLibelle,
  basculerIdee,
  basculerJour,
  choixDeLaValise,
  cleLibelle,
  dejaChoisi,
  destinationAvecPreposition,
  ideesUniques,
  libellePropre,
  type ActiviteChoisie,
  type CategorieIdee,
  type IdeeSejour,
} from "@/lib/activitesSejour";
import { ideesGardees, ideesPourDestination } from "@/lib/ideesSejour";
import { appliquerPeriode, arriveeAuMilieu, destinationDuJour, etapesRetenues, joursParEtape, libelleItineraire, periodeValide, periodesDesDestinations, ETAPES_MAX, type EtapeSejour, type Periode } from "@/lib/etapesSejour";
import LoadingSpinner from "@/components/LoadingSpinner";
import { avecTraitsDUnion } from "@/components/TraitsDUnion";
import { activitesAPlanifier, cleDeplacement, looksDesActivites, deplacerActivite, deplacerActiviteDatee, joursPossibles, planificationManuelle, planningDeLaValise, sousIdDuChoix, type CreneauPlanning, type PlacementsPlanning } from "@/lib/planningValise";
import { FantomeSaisie, useGlisserVersJour } from "@/components/GlisserVersJour";
import { creneauxDeLaPiece, vetementsDeLaValise, vetementsParFamille } from "@/lib/valiseVetements";
import {
  evenementsDuSejour,
  libelleEvenement,
  situationsDesEvenements,
  libelleMoment,
  type EvenementValise,
} from "@/lib/evenementsValise";
import { LIBELLE_RAISON, apercuAllegement, avecTenue, nouvelleTenue, piecesAllegeables, type TenueProposee } from "@/lib/ajustementsValise";
import { estIdLocal, lavageDuMode, modeLavageDe, nouvelIdLocal, type ModeLavage, type ValiseGardee } from "@/lib/valises";
import {
  affairesAffichees,
  affairesMasquees,
  cocheesValides,
  libelleAjoutValide,
  noteCabine,
  type EtatAffaires,
} from "@/lib/affairesVoyage";
import {
  activitesDuProgramme,
  couvertureMeteo,
  elementProgramme,
  occasionsDuProgramme,
  programmeDepuisOccasions,
  programmeDesChoix,
  type ActiviteSejour,
  type ItemProgramme,
} from "@/lib/programmeValise";
import { ChoixVille } from "@/components/EtapeLieu";
import { fetchClimat, fetchVilles, previsionGardee, type Climat, type VilleSuggeree } from "@/lib/weather";
import { villePourLeNom } from "@/lib/lieux";
import Button from "@/components/Button";
import LigneInterrupteur from "@/components/LigneInterrupteur";
import EmptyState from "@/components/EmptyState";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import { CarteDuLook, LignePieceLook } from "@/components/DetailLook";
import { degres } from "@/lib/unites";
import { conseilsDeLaValise, donneesConseils, rappelsDeLaValise, type Conseils } from "@/lib/conseilsValise";
import { IconeTuile } from "@/components/PlanifierUI";
import { iconeDuTemps, PluieEtUv } from "@/components/FeuillePrevisions";
import { libelle } from "@/lib/traductions/libellesDonnees";
import { estPieceDeValise, piecesPourLaSituation, piecesReserveesDuProfil } from "@/lib/piecesDeValise";
import { libelleQuantite, nombreDePieces, quantiteDe, quantitesValides, reglerQuantite, volumeAvecQuantites } from "@/lib/quantitesValise";
import { bagageQuiConvient, LINGE_PAR_JOUR, quantiteLinge, quantitesDeLaValise, UNITE_LINGE } from "@/lib/quantitesProposees";
import ControleQuantite from "@/components/ControleQuantite";
import PhotoPiece from "@/components/PhotoPiece";

/**
 * PRÉPARER SA VALISE (docs/valise.md).
 *
 * REFONTE UX/UI DU 27/09/2026 (maquette « Parcours Ma valise », 10 écrans) :
 * quatre questions (destination, valise, type de séjour, programme), une
 * génération qui montre ses étapes réelles, un résultat qui ouvre sur les
 * LOOKS avant les PIÈCES, le détail d'un look et le détail d'une pièce.
 * Le moteur (valise.ts → generateOutfitWithFallback) n'a pas changé : seules
 * la présentation et la navigation interne ont été reprises.
 *
 * CE QUE LA MAQUETTE MONTRE ET QUE L'ÉCRAN NE REPREND PAS, FAUTE DE DONNÉE :
 * - les noms de looks (« City day », « Dîner en ville ») : un look porte le
 *   nom de ce qu'il contient (resumeLook), ses occasions en métadonnées ;
 * - « Pourquoi cette pièce ? » : aucun système de justification stylistique
 *   n'existe ; le détail d'une pièce dit ce qui est compté (looks, occasions) ;
 * - le cœur (favori) : l'action réelle est « Enregistrer dans mes looks » ;
 * - l'interrupteur « Uniquement ton dressing » : il n'existe pas d'autre
 *   source, la ligne le dit sans proposer de bascule ;
 * - les photos de valises et l'illustration de chargement : aucun visuel de
 *   ce type dans le projet ; le glyphe valise de l'accueil en tient lieu.
 * - pas de température inventée : la météo n'apparaît que pour les jours
 *   que la prévision couvre (4 jours). Au-delà, la règle de Planifier.
 *
 * La valise est gardée sur l'appareil ET, quand la table `valises` existe
 * (migration 0038), dans le compte. L'écran dit où elle est gardée.
 */

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const DOW = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];


/** Les quatre vues du résultat (maquette V2) : Aperçu, Looks, Pièces (tous les groupes, avec filtre de provenance), Checklist. */
/** Les trois onglets de la valise (07/11/2026, refonte : « À emporter » d'abord, l'Aperçu supprimé). */
type Onglet = "pieces" | "looks" | "checklist" | "esprit";

/** « 16 → 20 oct. », « 30 sept. → 8 oct. » */
function libellePeriode(depart: string, retour: string): string {
  const a = dateDe(depart);
  const b = dateDe(retour);
  if (depart === retour) return `${a.getDate()} ${MOIS[a.getMonth()]}`;
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} → ${b.getDate()} ${MOIS[b.getMonth()]}`
    : `${a.getDate()} ${MOIS[a.getMonth()]} → ${b.getDate()} ${MOIS[b.getMonth()]}`;
}

const dateCourte = (jour: string) => {
  const d = dateDe(jour);
  return `${DOW[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
};

const plusJours = (jour: string, n: number) => {
  const d = dateDe(jour);
  d.setDate(d.getDate() + n);
  return jourLocal(d);
};

const joursEntre = (a: string, b: string) => Math.round((dateDe(b).getTime() - dateDe(a).getTime()) / 86400000);

/** « 17° » ou « 17° – 18° ». */
const libelleAmplitude = (a: { min: number; max: number }) => (a.min === a.max ? `${degres(a.min)}` : `${degres(a.min)} – ${degres(a.max)}`);

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

const MOIS_LONGS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/**
 * LES DATES DU SÉJOUR DANS UN SEUL CALENDRIER (20/10/2026, demandé) : premier toucher le départ, second le retour (calendrierPeriode.ts).
 * Les jours passés, et au-delà de DUREE_MAX_JOURS après le départ tant que le retour n'est pas choisi, ne se touchent pas. Le mois
 * affiché suit le départ ; on navigue mois par mois, jamais avant le mois en cours.
 */
function CalendrierPeriode({
  depart,
  retour,
  aujourdhui,
  premierJour = aujourdhui,
  onChange,
}: {
  depart: string;
  retour: string;
  aujourdhui: string;
  /** Le premier jour qu'on peut toucher : aujourd'hui, ou le départ déjà passé d'un séjour en cours qu'on modifie (30/10/2026). */
  premierJour?: string;
  onChange: (p: { depart: string; retour: string }) => void;
}) {
  const base = dateDe(depart || aujourdhui);
  const [vue, setVue] = useState({ annee: base.getFullYear(), mois: base.getMonth() });
  const debut = dateDe(premierJour);
  const auPremierMois = vue.annee === debut.getFullYear() && vue.mois === debut.getMonth();
  const limite = depart && !retour ? plusJours(depart, DUREE_MAX_JOURS - 1) : null;
  const fin = retour || depart;
  return (
    <Card rayon="carte" className="px-[12px] pt-[10px] pb-[12px]">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setVue(decalerMois(vue.annee, vue.mois, -1))}
          disabled={auPremierMois}
          aria-label="Mois précédent"
          className="w-[44px] h-[44px] flex items-center justify-center text-terracotta cursor-pointer disabled:opacity-30 disabled:cursor-default"
        >
          {chevron("g")}
        </button>
        <span className="t-titre-ligne text-ink first-letter:uppercase" aria-live="polite">
          {MOIS_LONGS[vue.mois]} {vue.annee}
        </span>
        <button
          onClick={() => setVue(decalerMois(vue.annee, vue.mois, 1))}
          aria-label="Mois suivant"
          className="w-[44px] h-[44px] flex items-center justify-center text-terracotta cursor-pointer"
        >
          {chevron("d")}
        </button>
      </div>
      <div className="grid grid-cols-7 mt-1" aria-hidden="true">
        {["L", "M", "M", "J", "V", "S", "D"].map((j, i) => (
          <span key={i} className="text-center t-label text-muted py-[4px]">
            {j}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-[2px]" role="group" aria-label="Choisir les dates du séjour">
        {grilleDuMois(vue.annee, vue.mois).map((jour, i) => {
          if (!jour) return <span key={i} />;
          const passe = jour < premierJour;
          const tropLoin = limite != null && jour > limite;
          const bout = jour === depart || jour === retour;
          const dedans = depart && fin && jour > depart && jour < fin;
          // La bande de la période relie les deux bouts : demi-bande sous le départ et le retour, pleine entre les deux.
          const bande = retour && retour !== depart && (dedans || bout)
            ? jour === depart
              ? "linear-gradient(to right, transparent 50%, var(--color-hero-background) 50%)"
              : jour === retour
                ? "linear-gradient(to right, var(--color-hero-background) 50%, transparent 50%)"
                : "var(--color-hero-background)"
            : undefined;
          return (
            <div key={jour} className="flex justify-center" style={{ background: bande }}>
              <button
                onClick={() => onChange(toucherJour({ depart, retour }, jour))}
                disabled={passe || tropLoin}
                aria-pressed={bout}
                aria-label={`${dateCourte(jour)}${jour === depart ? ", départ" : jour === retour ? ", retour" : ""}`}
                className={
                  "w-[40px] h-[40px] rounded-full text-[13px] cursor-pointer disabled:cursor-default disabled:text-placeholder " +
                  (bout ? "bg-terracotta-deep text-on-terracotta" : jour === aujourdhui ? "border border-border text-ink" : "text-ink")
                }
              >
                {Number(jour.slice(8))}
              </button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ── Glyphes (grammaire de GlyphesOccasion : trait 1,5, currentColor) ────

/**
 * La check-list d'avant le 11/10/2026 vivait dans le stockage de l'appareil (`capsela.valise.check.<id>`). Elle est reprise une fois, à la
 * première coche, puis écrite avec la valise : elle suit désormais la valise d'un appareil à l'autre.
 */
function lireChecklistHeritee(id: string): number[] {
  try {
    const brut = localStorage.getItem(`capsela.valise.check.${id}`);
    const ids = brut ? (JSON.parse(brut) as unknown) : [];
    return Array.isArray(ids) ? ids.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
}

const trait = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const svg = (children: React.ReactNode, taille = 19) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block" }}>
    {children}
  </svg>
);
const G_CALENDRIER = svg(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" {...trait} />
    <path d="M3.5 10h17M8 3v4M16 3v4" {...trait} />
  </>,
  17
);
/** Le glyphe valise de l'accueil (« Préparer une valise »), repris à plusieurs tailles. */
/**
 * LE VISUEL DE CHAQUE FORMAT (12/11/2026, brief 2.3, point 9) : une valise debout, dessinée au trait comme les autres glyphes, dont la
 * HAUTEUR suit le format (proportions des dimensions indicatives : 55, 68 et 78 cm). La cabine porte sa poignée télescopique, les
 * bagages de soute leur poignée de côté. Toutes posées sur la même ligne : la différence de taille se lit d'un coup d'œil.
 */
function VisuelBagage({ taille }: { taille: TailleBagage }) {
  const hauteurs: Record<TailleBagage, number> = { S: 26, M: 30, L: 38, XL: 44 };
  const h = hauteurs[taille];
  const l = Math.round(h * 0.62);
  const x = (40 - l) / 2;
  const y = 50 - h;
  const cabine = taille === "M" || taille === "S";
  return (
    <svg width={40} height={56} viewBox="0 0 40 56" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
      {cabine ? (
        <path d={`M${20 - 4} ${y} V${y - 7} H${20 + 4} V${y}`} />
      ) : (
        <path d={`M${20 - 4} ${y} V${y - 2.5} H${20 + 4} V${y}`} />
      )}
      <rect x={x} y={y} width={l} height={h} rx={3} />
      <path d={`M${x + l / 3} ${y + 4} V${y + h - 4} M${x + (2 * l) / 3} ${y + 4} V${y + h - 4}`} />
      <circle cx={x + 3} cy={52.5} r={1.5} />
      <circle cx={x + l - 3} cy={52.5} r={1.5} />
    </svg>
  );
}
const G_METEO = svg(
  <>
    <path d="M7 18.5h9.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.4 1.6A3.2 3.2 0 0 0 7 18.5z" {...trait} />
    <path d="M15.5 4.5v1.3M19.8 6.3l-.9.9M21.5 10.5h-1.3" {...trait} />
  </>,
  26
);
const G_METEO_PETIT = svg(
  <>
    <circle cx="12" cy="12" r="4.2" {...trait} />
    <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5" {...trait} />
  </>,
  20
);
const G_AMPOULE = svg(
  <>
    <path d="M9 17.5h6M10 20.5h4M12 3.5a5.5 5.5 0 0 0-3.3 9.9c.6.5 1 1.2 1 2V16h4.6v-.6c0-.8.4-1.5 1-2A5.5 5.5 0 0 0 12 3.5z" {...trait} />
  </>,
  18
);
const G_CINTRE = svg(
  <>
    <path d="M12 6a2 2 0 1 1 2 2v1.4" {...trait} />
    <path d="M14 9.4 3.9 16.2a1 1 0 0 0 .6 1.8h15a1 1 0 0 0 .6-1.8L14 9.4z" {...trait} />
  </>,
  18
);
const G_ETINCELLE = svg(<path d="M12 3.5l1.7 5.3 5.3 1.7-5.3 1.7L12 17.5l-1.7-5.3L5 10.5l5.3-1.7z" {...trait} />, 18);
const G_COCHE = (taille = 12, couleur = "currentColor") => svg(<path d="M5 12.5l4.5 4.5L19 7.5" {...trait} stroke={couleur} strokeWidth={2.2} />, taille);
const G_CROIX = svg(<path d="M6 6l12 12M18 6L6 18" {...trait} strokeWidth={1.7} />, 14);
const G_ECHANGE = svg(<path d="M7 7h11l-3-3M17 17H6l3 3" {...trait} />, 15);
const G_PLUS = svg(<path d="M12 5v14M5 12h14" {...trait} strokeWidth={1.7} />, 15);
const G_POUBELLE = svg(<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 10.5v5M13.5 10.5v5" {...trait} />, 16);
const chevronBas = (ouvert: boolean) => svg(<path d={ouvert ? "M7 14l5-5 5 5" : "M7 10l5 5 5-5"} {...trait} />, 16);

/**
 * LA BARRE DE PRÉPARATION (19/10/2026, refonte Valise) : « 18 / 42 », la barre, « 24 articles restants · 43 % ». Une seule source,
 * progressionChecklist : l'Aperçu et la Checklist disent les mêmes nombres. Les articles PRÉPARÉS, jamais les pièces sélectionnées
 * ni les looks.
 */
function BarrePreparation({ titre, p }: { titre: string; p: Progression }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="t-titre-carte text-ink">{titre}</span>
        <span className="t-titre-carte text-ink" aria-label={`${p.preparees} articles préparés sur ${p.total}`}>
          {p.preparees} / {p.total}
        </span>
      </div>
      <div className="h-[4px] rounded-full mt-2 overflow-hidden" style={{ background: "var(--color-chip-soft-bg)" }} aria-hidden="true">
        <div className="h-full rounded-full bg-terracotta-deep transition-[width]" style={{ width: `${p.pourcentage}%` }} />
      </div>
      <div className="flex items-baseline justify-between gap-3 mt-[6px] text-[11px] text-muted-3 whitespace-nowrap">
        <span>{p.restantes === 0 ? "Tout est prêt" : `${p.restantes} ${p.restantes > 1 ? "articles restants" : "article restant"}`}</span>
        <span>{p.pourcentage} %</span>
      </div>
    </div>
  );
}
const chevron = (vers: "g" | "d") => svg(<path d={vers === "g" ? "M14.5 6l-6 6 6 6" : "M9.5 6l6 6-6 6"} {...trait} strokeWidth={1.7} />, 16);

/** Pastille de sélection (maquette : cercle terracotta, coche crème). */
function Coche() {
  return (
    <span aria-hidden="true" className="w-[20px] h-[20px] rounded-full bg-terracotta-deep flex items-center justify-center flex-shrink-0">
      {G_COCHE(11, "var(--color-cream)")}
    </span>
  );
}

// ── Petits composants, même grammaire que Planifier ─────────────────────

function Surtitre({ children }: { children: React.ReactNode }) {
  return <div className="t-surtitre text-muted">{children}</div>;
}

function TitreEtape({ a, b }: { a: string; b: string }) {
  return (
    // Sous « Ma valise. » du bandeau (13/11/2026) : la question de l'étape est un titre de section, plus un second titre de page.
    <div className="t-titre-section text-ink mt-[6px]" style={{ textWrap: "balance" }}>
      {avecTraitsDUnion(a)} <span className="italic text-terracotta">{avecTraitsDUnion(b)}</span>
    </div>
  );
}

/** Métadonnée d'occasion autour d'un look — jamais incrustée sur le visuel. */
function PuceOccasion({ occasion }: { occasion: OccasionKey }) {
  return <span className="inline-flex items-center rounded-full bg-chip-soft-bg px-[10px] py-[4px] text-[11px] text-muted-3">{occasionShortLabel(occasion)}</span>;
}

function Vignette({ it, taille = 46 }: { it: Item; taille?: number }) {
  const img = resolveItemImage(it);
  return (
    <span
      className="flex-shrink-0 rounded-champ overflow-hidden"
      style={{ width: taille, height: taille, ...(img.url ? { background: "var(--color-photo-bg)", padding: img.kind === "photo" ? 0 : 3 } : { background: it.hex }) }}
    >
      {img.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img.url} alt="" loading="lazy" className={"w-full h-full " + (img.kind === "photo" ? "object-cover" : "object-contain")} />
      )}
    </span>
  );
}

function CarteInfo({ glyphe, children }: { glyphe: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-[10px] bg-warm-bg border border-sand-border rounded-tuile px-[14px] py-[11px]">
      <span className="flex-shrink-0 text-terracotta mt-[1px]">{glyphe}</span>
      <div className="flex-1 min-w-0 text-[12px] text-ink-soft leading-[1.45]">{children}</div>
    </div>
  );
}

// ── Écran ────────────────────────────────────────────────────────────────

type Vue = { nom: "etape" } | { nom: "calcul" } | { nom: "erreur" } | { nom: "resultat" } | { nom: "look"; index: number } | { nom: "piece"; id: number; depuis: Vue };

/** Les pictogrammes des activités (maquette V2, plus Randonnée le 19/10/2026). */

const GLYPHES_ACTIVITE: Record<ActiviteSejour, React.ReactNode> = {
  plage: svg(<path d="M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19M12 4a7 7 0 0 1 7 7H5a7 7 0 0 1 7-7zM12 11v7" {...trait} />, 18),
  ville: svg(<path d="M4 20V10l5-3v13M9 20V4h7v16M16 20v-9h4v9M3 20h18" {...trait} />, 18),
  nature: svg(<path d="M12 3l6 9h-3l4 6H5l4-6H6zM12 18v3" {...trait} />, 18),
  randonnee: svg(<path d="M3 19l6-10 4 6 2-3 6 7zM8 3.5a1.5 1.5 0 1 0 0 .01" {...trait} />, 18),
  detente: svg(<path d="M5 20l3-8h8l3 8M8 12l-2-5M10 16h4" {...trait} />, 18),
  soiree: svg(<path d="M8 3h8l-1 6a3 3 0 0 1-6 0zM12 12v8M8.5 21h7" {...trait} />, 18),
  travail: svg(<path d="M4 8h16v11H4zM9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h16" {...trait} />, 18),
  sport: svg(<path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12" {...trait} />, 18),
  evenement: svg(<path d="M12 4l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 9.3l5-.7z" {...trait} />, 18),
};

/** Le parcours compte trois étapes depuis le 30/10/2026 : ton séjour, ta valise, ce que tu as prévu (activités et événements ensemble). */
const DERNIERE_ETAPE = 3;

/**
 * LES ÉTAPES DE LA PRÉPARATION, TELLES QU'ELLES ONT LIEU (30/10/2026) : trois traitements réels, dans leur ordre, chacun coché quand il est
 * fait. Avant : cinq lignes, dont « Composition des looks » et « Vérification de la capacité », cochées après coup — elles ont lieu DANS
 * la sélection (composerValise) — et retardées par des pauses : une progression qui ne correspondait pas au calcul.
 */
const ETAPES_CALCUL: [React.ReactNode, string][] = [
  [svg(<path d="M7 18.5h9.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.4 1.6A3.2 3.2 0 0 0 7 18.5z" {...trait} />, 18), "La météo et ton programme"],
  [G_CINTRE, "Tes pièces et tes tenues, dans la place de ta valise"],
  [G_PLUS, "Ta capsule, si ton dressing ne couvre pas tout"],
];

/** Un créneau du planning : un événement daté dit son moment (« Mariage de Léa · Soirée ») ; une activité répartie, son seul libellé. */
const libelleCreneau = (c: CreneauPlanning) =>
  c.evenement ? `${c.libelle} · ${c.moment ? libelleMoment(c.moment) : c.creneau === "soir" ? "Soirée" : "Journée"}` : c.libelle;

/** Les idées montrées d'emblée : assez pour choisir, peu pour rester lisible sur un petit écran ; « Voir plus d'idées » montre le reste. */
const IDEES_VISIBLES = 8;
/** Les filtres n'apparaissent qu'avec assez d'idées, et au moins trois familles : en dessous, ils encombrent sans aider. */
const IDEES_POUR_FILTRES = 8;
const FAMILLES_POUR_FILTRES = 3;

/**
 * L'ÉTAPE ACTIVITÉS (30/10/2026, brief « Refonte UX de l'étape Activités ») : une seule sélection. Des idées selon la destination (la
 * fonction `lire-evenement`, ideesSejour.ts ; à défaut, IDEES_GENERIQUES), ce que la personne écrit elle-même, et « Ton programme » qui
 * rassemble ses choix. Aucun jour, aucun moment, aucun nom demandé : un mariage s'ajoute comme une visite, en un geste. Chaque choix garde
 * son libellé et porte l'activité du moteur qu'il évoque (activitesSejour.ts) ; seule celle-ci part vers le programme. Les événements
 * datés d'une valise d'avant restent avec leur jour : ils figurent au programme et se retirent de la même façon.
 */
/**
 * LES JOURNÉES D'UNE ACTIVITÉ (06/11/2026, demandé : « En touchant cette activité, l'utilisateur ouvre une feuille basse présentant les
 * différentes journées du séjour » ; les dates et les jours de la semaine, les activités déjà prévues chaque jour, plusieurs dates
 * possibles, et l'activité peut rester « À planifier »). Partagée par l'étape Activités et l'onglet Tenues (« À planifier »).
 */
function FeuilleJoursActivite({
  libelle,
  jours,
  choisis,
  occupation,
  onBasculer,
  onClose,
}: {
  libelle: string | null;
  jours: readonly string[];
  choisis: readonly string[];
  /** Ce qui est déjà prévu ce jour-là (autres activités, événements). */
  occupation: (jour: string) => string[];
  onBasculer: (jour: string) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet title="Indiquer les jours" open={libelle != null} onClose={onClose}>
      {libelle != null && (
        <>
          <div className="t-label text-muted">{libelle}</div>
          <div className="flex flex-col mt-2" role="group" aria-label={`Jours de ${libelle}`}>
            {jours.map((jour, i) => {
              const on = choisis.includes(jour);
              const deja = occupation(jour);
              return (
                <button
                  key={jour}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => onBasculer(jour)}
                  className="flex items-center gap-3 py-[10px] min-h-[52px] border-t border-divider first:border-t-0 text-left cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className={"w-[22px] h-[22px] flex-shrink-0 rounded-full flex items-center justify-center border " + (on ? "bg-terracotta-deep border-terracotta-deep text-on-terracotta" : "border-border")}
                  >
                    {on && G_COCHE(12, "currentColor")}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block t-label text-terracotta">
                      Jour {i + 1} · {dateCourte(jour)}
                    </span>
                    {deja.length > 0 && <span className="block text-[12px] text-muted-3 mt-[2px] truncate">{deja.join(" · ")}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <Button variante="principal" className="mt-4" onClick={onClose}>
            Valider
          </Button>
        </>
      )}
    </BottomSheet>
  );
}

/** « À planifier », ou les dates choisies (« Sam. 21 nov. · Lun. 23 nov. ») d'une activité. */
const datesDeLActivite = (c: ActiviteChoisie, jours: readonly string[]): string | null => {
  const leurs = (c.jours ?? []).filter((j) => jours.includes(j));
  return leurs.length ? leurs.map(dateCourte).join(" · ") : null;
};

function EtapeActivites({
  requete,
  jours,
  choix,
  setChoix,
  evenements,
  setEvenements,
}: {
  /** Le lieu tel qu'il part pour les idées (« Marrakech, Maroc »). */
  requete: string;
  jours: string[];
  choix: ActiviteChoisie[];
  setChoix: (f: (l: ActiviteChoisie[]) => ActiviteChoisie[]) => void;
  evenements: EvenementValise[];
  setEvenements: (f: (l: EvenementValise[]) => EvenementValise[]) => void;
}) {
  const [idees, setIdees] = useState<{ requete: string; liste: IdeeSejour[]; duLieu: boolean } | null>(() => {
    const gardees = ideesGardees(requete);
    return gardees ? { requete, liste: gardees, duLieu: true } : null;
  });
  useEffect(() => {
    if (idees?.requete === requete) return;
    let annule = false;
    void ideesPourDestination(requete).then((liste) => {
      if (!annule) setIdees({ requete, liste: liste ?? IDEES_GENERIQUES, duLieu: Boolean(liste) });
    });
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requete]);
  const chargement = !idees || idees.requete !== requete;
  const liste = ideesUniques(chargement ? [] : idees.liste);

  const [filtre, setFiltre] = useState<CategorieIdee | null>(null);
  const [toutes, setToutes] = useState(false);
  const familles = CATEGORIES_IDEES.filter((c) => liste.some((i) => i.categorie === c.id));
  const avecFiltres = liste.length >= IDEES_POUR_FILTRES && familles.length >= FAMILLES_POUR_FILTRES;
  const filtrees = avecFiltres && filtre ? liste.filter((i) => i.categorie === filtre) : liste;
  const visibles = toutes || filtre ? filtrees : filtrees.slice(0, IDEES_VISIBLES);

  const [saisie, setSaisie] = useState("");
  const [doublon, setDoublon] = useState(false);
  const ajouter = () => {
    const libelle = libellePropre(saisie);
    if (!cleLibelle(libelle)) return;
    if (dejaChoisi(choix, libelle)) {
      setDoublon(true);
      return;
    }
    setChoix((l) => ajouterLibelle(l, libelle));
    setSaisie("");
    setDoublon(false);
    // Aucun mot ne dit l'activité : la lecture IA du libellé (celle des événements « Autre ») prend le relais, sans rien bloquer.
    if (!activiteDuLibelle(libelle)) {
      void lireNomEvenement(libelle).then((occasion) => {
        const activite = activiteDeLOccasion(occasion);
        if (activite) setChoix((l) => l.map((c) => (c.libelle === libelle && c.source === "perso" && !c.activite ? { ...c, activite } : c)));
      });
    }
  };

  const evtsDuSejour = evenementsDuSejour(evenements, jours);
  const total = choix.length + evtsDuSejour.length;
  const [confirmerEffacer, setConfirmerEffacer] = useState(false);

  const glyphe = (activite: ActiviteSejour | null) => (activite ? GLYPHES_ACTIVITE[activite] : GLYPHES_ACTIVITE.ville);
  /** L'activité dont on choisit les jours (son rang dans les choix). */
  const [aDater, setADater] = useState<number | null>(null);
  /** Ce qui est déjà prévu un jour : les autres activités datées ce jour-là, les événements de ce jour. */
  const occupation = (jour: string) => [
    ...choix.filter((c, i) => i !== aDater && (c.jours ?? []).includes(jour)).map((c) => c.libelle),
    ...evtsDuSejour.filter((e) => e.jour === jour).map(libelleEvenement),
  ];

  return (
    <>
      {/* ── LES IDÉES ── */}
      <section className="mt-6" aria-labelledby="idees-sejour">
        <div id="idees-sejour" className="t-titre-section text-ink">
          Quelques idées pour ton séjour
        </div>
        <div className="text-[13px] text-muted leading-[1.5] mt-[4px]">
          {chargement || idees?.duLieu ? "Des suggestions selon ta destination." : "Des idées pour tout voyage : ajoute aussi les tiennes."}
        </div>

        {chargement ? (
          <div className="flex items-center gap-[10px] mt-4 text-[13px] text-muted" aria-live="polite">
            <LoadingSpinner size={16} /> On cherche des idées pour ta destination…
          </div>
        ) : (
          <>
            {avecFiltres && (
              <div className="scrollarea flex gap-[8px] overflow-x-auto -mx-6 px-6 mt-4" role="group" aria-label="Filtrer les idées">
                {[{ id: null, libelle: "Toutes" } as { id: CategorieIdee | null; libelle: string }, ...familles].map((f) => {
                  const on = filtre === f.id;
                  return (
                    <button
                      key={f.libelle}
                      type="button"
                      onClick={() => setFiltre(f.id)}
                      aria-pressed={on}
                      className={"flex-shrink-0 rounded-full px-[14px] text-[12px] border cursor-pointer " + (on ? "bg-ink text-cream border-ink" : "bg-transparent text-muted-3 border-border")}
                      style={{ minHeight: 36 }}
                    >
                      {f.libelle}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Idées d'activités">
              {visibles.map((idee) => {
                const on = dejaChoisi(choix, idee.libelle);
                return (
                  <button
                    key={idee.libelle}
                    type="button"
                    onClick={() => setChoix((l) => basculerIdee(l, idee))}
                    aria-pressed={on}
                    className={
                      "inline-flex items-center gap-[8px] rounded-[22px] pl-[12px] pr-[12px] py-[8px] border text-left cursor-pointer transition-colors max-w-full " +
                      (on ? "bg-terracotta-deep border-terracotta-deep text-on-terracotta" : "bg-card border-border text-ink")
                    }
                    style={{ minHeight: 44 }}
                  >
                    <span className={"flex-shrink-0 " + (on ? "text-on-terracotta" : "text-terracotta")}>{glyphe(idee.activite)}</span>
                    <span className="text-[13px] leading-[1.25]">{idee.libelle}</span>
                    <span className="flex-shrink-0 opacity-80" aria-hidden="true">
                      {on ? G_COCHE(13, "currentColor") : G_PLUS}
                    </span>
                  </button>
                );
              })}
            </div>
            {!toutes && !filtre && filtrees.length > IDEES_VISIBLES && (
              <button type="button" onClick={() => setToutes(true)} className="mt-3 text-[13px] text-terracotta cursor-pointer min-h-[44px]">
                Voir plus d&apos;idées ({filtrees.length - IDEES_VISIBLES})
              </button>
            )}
          </>
        )}
      </section>

      {/* ── UNE AUTRE IDÉE ── un champ, un geste ; Entrée ajoute aussi. */}
      <section className="mt-8 pt-6 border-t border-border" aria-labelledby="autre-idee">
        <div id="autre-idee" className="t-titre-section text-ink">
          Une autre idée ?
        </div>
        <div className="text-[13px] text-muted leading-[1.5] mt-[4px]">Tu as prévu autre chose ? Ajoute-le ici.</div>
        <form
          className="flex items-center gap-2 mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            ajouter();
          }}
        >
          <Input
            value={saisie}
            onChange={(e) => {
              setSaisie(e.target.value);
              setDoublon(false);
            }}
            maxLength={LIBELLE_MAX}
            placeholder="Ex. Un mariage, une sortie en quad…"
            aria-label="Une autre activité ou un événement"
            enterKeyHint="done"
            className="flex-1 min-w-0"
          />
          <button
            type="submit"
            disabled={!cleLibelle(saisie)}
            aria-label="Ajouter à mon programme"
            className="flex-shrink-0 w-[48px] h-[48px] rounded-full bg-terracotta-deep text-on-terracotta flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            {G_PLUS}
          </button>
        </form>
        {doublon && <div className="text-[12px] text-muted mt-2">C&apos;est déjà dans ton programme.</div>}
      </section>

      {/* ── TON PROGRAMME ── seulement s'il y a quelque chose : une section vide ne s'affiche pas. */}
      {total > 0 && (
        <section className="mt-8 pt-6 border-t border-border" aria-labelledby="ton-programme">
          <div className="flex items-baseline justify-between gap-3">
            <div id="ton-programme" className="t-titre-section text-ink">
              Ton programme <span className="text-muted text-[15px]">· {total}</span>
            </div>
            {total > 1 && (
              <button type="button" onClick={() => setConfirmerEffacer(true)} className="flex-shrink-0 text-[12px] text-terracotta cursor-pointer min-h-[44px] -my-[12px]">
                Tout effacer
              </button>
            )}
          </div>
          <ul className="flex flex-col gap-2 mt-3">
            {choix.map((c, i) => (
              <li key={c.libelle} className="flex items-center gap-[10px] bg-card border border-border rounded-tuile pl-[14px] pr-[2px]" style={{ minHeight: 48 }}>
                <span className="flex-shrink-0 text-terracotta">{glyphe(c.activite)}</span>
                {/* Une activité qui a sa tenue se date d'un toucher : « À planifier » tant qu'elle n'a pas de jour (06/11/2026). Une
                    activité que le moteur ne connaît pas ne change rien aux tenues : elle ne se date pas. */}
                {sousIdDuChoix(c) ? (
                  <button
                    type="button"
                    onClick={() => setADater(i)}
                    aria-label={`${c.libelle} : ${datesDeLActivite(c, jours) ?? "à planifier"}. Indiquer les jours`}
                    className="flex-1 min-w-0 text-left py-[8px] cursor-pointer"
                  >
                    <span className="block text-[13px] text-ink leading-[1.3]">{c.libelle}</span>
                    <span className={"block text-[11.5px] mt-[2px] " + (datesDeLActivite(c, jours) ? "text-terracotta" : "text-muted")}>
                      {datesDeLActivite(c, jours) ?? "À planifier"}
                    </span>
                  </button>
                ) : (
                  <span className="flex-1 min-w-0 text-[13px] text-ink leading-[1.3] py-[8px]">{c.libelle}</span>
                )}
                <button
                  type="button"
                  onClick={() => setChoix((l) => l.filter((x) => x.libelle !== c.libelle))}
                  aria-label={`Retirer ${c.libelle} de mon programme`}
                  className="flex-shrink-0 w-[44px] h-[44px] flex items-center justify-center text-muted cursor-pointer"
                >
                  {G_CROIX}
                </button>
              </li>
            ))}
            {evtsDuSejour.map((e) => (
              <li key={e.id} className="flex items-center gap-[10px] bg-card border border-border rounded-tuile pl-[14px] pr-[2px]" style={{ minHeight: 48 }}>
                <span className="flex-shrink-0 text-terracotta">{GLYPHES_ACTIVITE.evenement}</span>
                <span className="flex-1 min-w-0 py-[8px]">
                  <span className="block text-[13px] text-ink leading-[1.3]">{libelleEvenement(e)}</span>
                  <span className="block text-[11px] text-muted mt-[2px]">
                    {dateCourte(e.jour)} · {libelleMoment(e.moment)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setEvenements((l) => l.filter((x) => x.id !== e.id))}
                  aria-label={`Retirer ${libelleEvenement(e)} de mon programme`}
                  className="flex-shrink-0 w-[44px] h-[44px] flex items-center justify-center text-muted cursor-pointer"
                >
                  {G_CROIX}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <FeuilleJoursActivite
        libelle={aDater != null ? (choix[aDater]?.libelle ?? null) : null}
        jours={jours}
        choisis={aDater != null ? (choix[aDater]?.jours ?? []) : []}
        occupation={occupation}
        onBasculer={(jour) => aDater != null && setChoix((l) => basculerJour(l, aDater, jour))}
        onClose={() => setADater(null)}
      />

      <BottomSheet title="Effacer ton programme ?" open={confirmerEffacer} onClose={() => setConfirmerEffacer(false)}>
        <div className="text-[13px] text-muted-3 leading-[1.5]">
          {total} {total > 1 ? "activités seront retirées" : "activité sera retirée"}. Les idées restent proposées : tu pourras les choisir à nouveau.
        </div>
        <div className="flex gap-2 mt-5">
          <Button variante="secondaire" pleine={false} className="flex-1 bg-card" onClick={() => setConfirmerEffacer(false)}>
            Garder
          </Button>
          <Button
            variante="principal"
            pleine={false}
            className="flex-1"
            onClick={() => {
              setChoix(() => []);
              setEvenements((l) => l.filter((x) => !evtsDuSejour.some((e) => e.id === x.id)));
              setConfirmerEffacer(false);
            }}
          >
            Tout effacer
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}

/** La première étape d'un séjour : la destination choisie, avec ses coordonnées quand elle vient de la liste des villes. */
const etapePremiere = (destination: string, ville: VilleSuggeree | null): Omit<EtapeSejour, "arrivee"> =>
  ville
    ? { destination: ville.name, lat: ville.lat, lon: ville.lon, ...(ville.capitaleDe && ville.country ? { pays: ville.country } : {}) }
    : { destination: villeDuLieu(destination.trim()) };

/**
 * TES DESTINATIONS ET TES DATES (30/10/2026, demandé : « l'organisation et les textes » de la capture partagée). Chaque destination a
 * son champ de ville et, juste dessous, son champ de dates ; « Ajouter une autre destination » en ajoute une. Le modèle reste celui du
 * road trip (etapesSejour.ts) : le départ, le retour et le jour d'arrivée de chaque autre ville. Les dates d'une destination en sont la
 * lecture (periodesDesDestinations) ; les choisir les écrit (appliquerPeriode). Un seul calendrier ouvert à la fois, sous la destination
 * dont on choisit les dates : les deux touchers (début, fin) restent en brouillon, puis s'appliquent.
 */
function DestinationsDuVoyage({
  destination,
  onChoisirPremiere,
  paysPrefere,
  autres,
  setAutres,
  depart,
  retour,
  setDates,
  aujourdhui,
  premierJour,
}: {
  destination: string;
  onChoisirPremiere: (v: VilleSuggeree | null, libelle: string) => void;
  paysPrefere?: string;
  autres: EtapeSejour[];
  setAutres: (f: (l: EtapeSejour[]) => EtapeSejour[]) => void;
  depart: string;
  retour: string;
  setDates: (depart: string, retour: string) => void;
  aujourdhui: string;
  premierJour: string;
}) {
  const periodes = periodesDesDestinations(depart, retour, autres.map((e) => e.arrivee));
  const plusieurs = periodes.length > 1;
  // Le calendrier ouvert : celui de la première destination tant que le voyage n'a pas de dates, sinon aucun.
  const [ouvert, setOuvert] = useState<number | null>(depart && retour ? null : 0);
  const [brouillon, setBrouillon] = useState<Periode>({ debut: "", fin: "" });
  const ouvrir = (i: number) => {
    if (ouvert === i) return setOuvert(null);
    setBrouillon(periodes[i]);
    setOuvert(i);
  };
  const appliquer = (i: number, p: Periode) => {
    const r = appliquerPeriode({ depart, retour, arrivees: autres.map((e) => e.arrivee) }, i, p);
    setDates(r.depart, r.retour);
    setAutres((l) => l.map((e, k) => ({ ...e, arrivee: r.arrivees[k] ?? e.arrivee })));
  };
  const libellePeriode = (p: Periode) => {
    if (!periodeValide(p)) return null;
    const n = joursEntre(p.debut, p.fin);
    return { dates: `${dateCourte(p.debut)} → ${dateCourte(p.fin)}`, nuits: `${n} ${n > 1 ? "nuits" : "nuit"}` };
  };
  const ajouter = () => {
    const derniere = periodes[periodes.length - 1];
    setAutres((l) => [...l, { destination: "", arrivee: arriveeAuMilieu(derniere, joursDuSejour) }]);
    setOuvert(null);
  };
  const derniereNommee = autres.length === 0 ? destination.trim().length > 1 : !!autres[autres.length - 1].destination.trim();

  return (
    <ol className="flex flex-col gap-6 mt-6">
      {periodes.map((p, i) => {
        const etape = i > 0 ? autres[i - 1] : null;
        const lu = libellePeriode(p);
        // Le premier jour qu'on peut toucher : le départ (ou aujourd'hui) pour la première, le lendemain du début de la précédente ensuite.
        const minimum = i === 0 ? premierJour : periodes[i - 1].debut ? plusJours(periodes[i - 1].debut, 1) : premierJour;
        return (
          <li key={i}>
            <div className="flex items-baseline justify-between gap-3">
              <Surtitre>{plusieurs ? `Destination ${i + 1}` : "Ta destination"}</Surtitre>
              {etape && (
                <button
                  type="button"
                  onClick={() => {
                    setAutres((l) => l.filter((_, k) => k !== i - 1));
                    setOuvert(null);
                  }}
                  className="t-lien text-terracotta cursor-pointer min-h-[44px] -my-[12px]"
                >
                  Retirer
                </button>
              )}
            </div>
            {i === 0 ? (
              <ChoixVille avecPosition={false} avecRecentes={false} titre={null} lieu={destination} onChoisir={onChoisirPremiere} />
            ) : (
              <ChoixVille
                avecPosition={false}
                avecRecentes={false}
                titre={null}
                paysPrefere={paysPrefere}
                lieu={etape?.destination ?? ""}
                onChoisir={(v, libelle) =>
                  setAutres((l) => l.map((x, k) => (k === i - 1 ? { ...x, destination: v ? v.name : villeDuLieu(libelle), ...(v ? { lat: v.lat, lon: v.lon } : {}) } : x)))
                }
              />
            )}
            {/* Le champ de dates, sous la ville (comme la capture) : « Sélectionner les dates », ou les dates et les nuits. */}
            <button
              type="button"
              onClick={() => ouvrir(i)}
              aria-expanded={ouvert === i}
              className={
                "w-full mt-[8px] flex items-center gap-[10px] rounded-bloc border bg-card px-[14px] text-left cursor-pointer " +
                (ouvert === i ? "border-terracotta" : "border-border")
              }
              style={{ minHeight: 52 }}
            >
              <span className={"flex-shrink-0 " + (lu ? "text-terracotta" : "text-muted")}>{G_CALENDRIER}</span>
              <span className="flex-1 min-w-0">
                {lu ? (
                  <>
                    <span className="block t-titre-vignette text-ink">{lu.dates}</span>
                    <span className="block text-[11px] text-muted mt-[1px]">{lu.nuits}</span>
                  </>
                ) : (
                  <span className="block text-[14px] text-muted">Sélectionner les dates</span>
                )}
              </span>
            </button>
            {ouvert === i && (
              <div className="mt-2">
                <CalendrierPeriode
                  depart={brouillon.debut}
                  retour={brouillon.fin}
                  aujourdhui={aujourdhui}
                  premierJour={minimum}
                  onChange={(n) => {
                    setBrouillon({ debut: n.depart, fin: n.retour });
                    if (n.depart && n.retour) {
                      appliquer(i, { debut: n.depart, fin: n.retour });
                      setOuvert(null);
                    }
                  }}
                />
              </div>
            )}
          </li>
        );
      })}
      {derniereNommee && autres.length < ETAPES_MAX - 1 && (
        <li>
          <button type="button" onClick={ajouter} className="w-full inline-flex items-center justify-center gap-[8px] text-[14px] text-ink cursor-pointer" style={{ minHeight: 44 }}>
            {G_PLUS} Ajouter une autre destination
          </button>
        </li>
      )}
    </ol>
  );
}

export default function ValiseScreen() {
  const { state, weather, defaultCapsule, vestiairePool, catalogueDisponible, actions, etatPremium } = useCapsela();
  const { profile } = useAuth();
  /** La capsule du séjour : bâtie sur la météo du séjour, pas sur celle d'aujourd'hui à la maison (capsuleDuSejour, 22/10/2026). */
  // Les pièces de baignade du profil, réservées à la valise (06/11/2026, piecesDeValise.ts) : jamais dans une capsule, ajoutées à
  // celle du séjour quand il compte plage, piscine ou spa (elles comptent alors comme ses suggestions, et le moteur les reçoit).
  const piecesValise = useMemo(() => piecesReserveesDuProfil(vestiairePool, profile, paletteHexes(profile)), [vestiairePool, profile]);
  const capsuleDe = (situations: SituationValise[]): Item[] => {
    const capsule = capsuleDuSejour(situations, (meteo, saison) => computeDefaultCapsule(profile, meteo, state.suggestedExcluded, saison, vestiairePool));
    // Les pièces réservées qui servent à au moins une situation du séjour (baignade, randonnée), une seule fois chacune.
    const utiles = piecesValise.filter((p) => situations.some((st) => piecesPourLaSituation([p], st).length > 0) && !capsule.some((c) => c.id === p.id));
    return [...capsule, ...utiles];
  };
  // LA VALISE ATTEND LE VRAI CATALOGUE (20/11/2026, signalé : une valise pour Bali enregistrée, puis vide, « Ton dressing est vide »).
  // Composée pendant que le catalogue chargeait (ou ne chargeait pas), elle prenait les pièces du catalogue de secours, dont les ids
  // n'existent pas dans le compte : rouverte avec le vrai catalogue, elle ne retrouvait aucune de ses pièces. La composition attend donc
  // le catalogue (lancer, plus bas) et lit la capsule du moment par ces refs, jamais celle du rendu où elle a commencé.
  const catalogueRef = useRef(catalogueDisponible);
  const capsuleDeRef = useRef(capsuleDe);
  useEffect(() => {
    catalogueRef.current = catalogueDisponible;
    capsuleDeRef.current = capsuleDe;
  });
  const dressing = state.items;
  const generer = useMemo(
    () => generateurMoteur(paletteHexes(profile), profile.gender, colorimetrieMoteur(profile.colorimetrie), piecesValise, profile.morphology, profile.preferencesSilhouette?.coupes ?? null),
    [profile, piecesValise]
  );

  const [vue, setVue] = useState<Vue>({ nom: "etape" });
  // LE « + » SUR LA VALISE COMPOSÉE (06/12/2026, signalé : « il manque le + ici »). Comme sur l'accueil de Planifier : il vit là où la
  // barre du bas revient (le résultat, un look, une pièce) et s'efface pendant les étapes, qui posent leur propre bouton en bas.
  const avecBarreDuBas = vue.nom === "resultat" || vue.nom === "look" || vue.nom === "piece";
  useLayoutEffect(() => {
    masquerMenuActions("valise-parcours", !avecBarreDuBas);
  }, [avecBarreDuBas]);
  useLayoutEffect(() => () => masquerMenuActions("valise-parcours", false), []);
  const [etape, setEtape] = useState(1);
  /**
   * LA VALISE AFFICHÉE vient du store (27/09/2026) : les valises sont une
   * liste, gardée sur l'appareil et dans le compte, rappelée dans « Mes
   * planifications ». `valiseOuverte` null : une nouvelle valise.
   */
  const valise = state.valises.find((v) => v.id === state.valiseOuverte) ?? null;
  /** La capsule de la valise affichée, pour la compléter ou y ajouter une tenue : celle de son séjour, recalculée depuis ses situations. */
  const capsuleDuSejourAffiche = useMemo(
    () => (valise ? capsuleDe(valise.situations) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [valise?.situations, profile, state.suggestedExcluded, vestiairePool]
  );
  /** La valise dont on modifie les réponses : la génération la remplace au lieu d'en créer une. */
  const [idEnModification, setIdEnModification] = useState<string | null>(null);
  /** Où elle est gardée, tel que c'est : une valise locale, ou dont la dernière écriture a échoué, ne suit pas sur un autre appareil. */
  const gardeeOu: "compte" | "appareil" | null = !valise ? null : estIdLocal(valise.id) || state.valiseStatut === "appareil" ? "appareil" : "compte";
  // Ouverte depuis Planifier (ou rouverte) : directement le résultat.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (valise && vue.nom === "etape" && !idEnModification) setVue({ nom: "resultat" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valise?.id]);
  const sauver = actions.sauverValise;

  // ── Réponses ──
  const aujourdhui = jourLocal();
  /**
   * RACCOURCIR OU PROLONGER UN SÉJOUR COMMENCÉ (30/10/2026, demandé : « je dois pouvoir modifier les dates du séjour pour le raccourcir »).
   * Une valise qu'on modifie garde le droit à sa date de départ, même passée : sans cela, le calendrier refusait tout jour d'avant
   * aujourd'hui et l'étape restait bloquée. Une nouvelle valise, elle, part toujours d'aujourd'hui ou plus tard.
   */
  const departGarde = idEnModification && valise?.id === idEnModification ? valise.depart : null;
  const premierJour = departGarde && departGarde < aujourdhui ? departGarde : aujourdhui;
  const sejourCommence = premierJour < aujourdhui;
  const [destination, setDestination] = useState("");
  const [ville, setVille] = useState<VilleSuggeree | null>(null);
  /** LES AUTRES ÉTAPES D'UN ROAD TRIP (30/10/2026, etapesSejour.ts) : chaque ville et son jour d'arrivée. La première est `destination`. */
  const [autresEtapes, setAutresEtapes] = useState<EtapeSejour[]>([]);
  const [depart, setDepart] = useState("");
  const [retour, setRetour] = useState("");
  const [bagage, setBagage] = useState<TailleBagage | null>(null);
  /** « Pourras-tu laver tes vêtements pendant ton séjour ? » (12/11/2026) : null tant que la personne n'a pas répondu. */
  // La réponse au lavage (12/11/2026, trois réponses) ; les quantités n'en retiennent que « laver en route, ou non » (lavageDuMode).
  const [modeLavage, setModeLavage] = useState<ModeLavage | null>(null);
  const lavage = modeLavage == null ? null : lavageDuMode(modeLavage);
  /**
   * LES ACTIVITÉS du séjour (maquette V2, 11/10/2026) : jusqu'à quatre. Elles donnent le programme (programmeDesActivites), que le
   * moteur reçoit en occasions mères et que le planning jour par jour répartit — le moteur et la phase B sont inchangés.
   */
  const [choix, setChoix] = useState<ActiviteChoisie[]>([]);
  /** Depuis le 30/10/2026, les activités viennent des CHOIX de l'étape (idées ou libellés saisis, activitesSejour.ts) : leur traduction. */
  const activites = activitesDesChoix(choix);
  /** LES ÉVÉNEMENTS DATÉS (étape 4, 22/10/2026) : facultatifs ; chacun a son jour, son moment, son look (evenementsValise.ts). */
  const [evenements, setEvenements] = useState<EvenementValise[]>([]);
  /** Les réponses de la dernière préparation, gardées pour « Réessayer » après un échec. */
  const [dernieresReponses, setDernieresReponses] = useState<{ rep: Reponses; id: string | null } | null>(null);

  const jours = depart && retour && retour >= depart ? joursDuSejour(depart, retour) : [];
  const dureeOk = jours.length > 0 && dateDe(retour) <= dateDe(plusJours(depart, DUREE_MAX_JOURS - 1));
  const nomVille = ville ? ville.name : villeDuLieu(destination.trim());
  const etapes = depart && retour ? etapesRetenues(etapePremiere(destination, ville), autresEtapes, depart, retour) : [];
  const roadTrip = etapes.length > 1;
  /** Une étape ajoutée sans ville, ou dont le jour d'arrivée est déjà pris : on le dit, le bouton attend (jamais écartée en silence). */
  const etapesCompletes =
    autresEtapes.every((e) => e.destination.trim() && etapes.includes(e)) &&
    // Chaque destination a des dates complètes et dans l'ordre (30/10/2026, une destination, ses dates).
    (autresEtapes.length === 0 || periodesDesDestinations(depart, retour, autresEtapes.map((e) => e.arrivee)).every(periodeValide));
  // Une sous-occasion par activité concrète (07/11/2026, brief « Vacances ») : programmeDesChoix, plus programmeDesActivites.
  const programme: ItemProgramme[] = programmeDesChoix(
    choix.map((c) => ({ sousId: sousIdDuChoix(c), jours: (c.jours ?? []).filter((j) => jours.includes(j)) })),
    jours.length || 1
  );

  /**
   * LA MÉTÉO SUR PLACE, DÈS L'ÉTAPE 1 — seulement quand la prévision peut la
   * connaître (départ dans l'horizon de 4 jours). Demandée une fois la
   * destination et les dates posées ; gardée pour la génération, qui ne la
   * redemande pas.
   */
  /**
   * UNE PRÉVISION PAR DESTINATION (05/12/2026, signalé sur une capture : Praia puis São Vicente, la météo ne montrait que Praia) : chaque
   * étape du séjour a sa prévision, demandée pour ses seuls jours quand le premier entre dans l'horizon. Une seule destination : une seule
   * étape, comme avant. Gardées pour la génération, qui ne les redemande pas (previsionGardee).
   */
  const cleEtapes = JSON.stringify(etapes);
  const cleJours = jours.join(",");
  const etapesMeteo = useMemo(
    () =>
      dureeOk
        ? joursParEtape(etapes, jours).flatMap(({ etape: e, jours: js }) => {
            const nom = villeDuLieu(e.destination.trim());
            if (nom.length < 2 || joursEntre(aujourdhui, js[0]) > HORIZON_PREVISION_JOURS) return [];
            const coords = e.lat != null && e.lon != null ? { name: nom, country: "", state: "", lat: e.lat, lon: e.lon } : null;
            return [{ cle: coords ? `${coords.lat},${coords.lon}` : nom.toLowerCase(), nom, ville: coords as VilleSuggeree | null, jours: js }];
          })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dureeOk, cleEtapes, cleJours, aujourdhui]
  );
  const clesPrevision = etapesMeteo.map((e) => e.cle).join("|");
  const [previsions, setPrevisions] = useState<Record<string, Prevision | null>>({});
  useEffect(() => {
    const manquantes = etapesMeteo.filter((e) => !(e.cle in previsions));
    if (!manquantes.length) return;
    let annule = false;
    const t = setTimeout(() => {
      for (const e of manquantes)
        void previsionGardee(e.ville ? e.ville.name : e.nom, e.ville)
          .catch(() => null)
          .then((p) => !annule && setPrevisions((s) => ({ ...s, [e.cle]: p })));
    }, 600);
    return () => {
      annule = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clesPrevision]);

  /**
   * LA MÉTÉO DE CHAQUE JOUR DU SÉJOUR : la prévision quand elle couvre le jour ; sinon (au-delà de l'horizon, ou sans réponse) les
   * TEMPÉRATURES HABITUELLES du lieu à la date du séjour (`climat`, 08/10/2026) — jamais les degrés d'aujourd'hui quand on part ailleurs,
   * plus tard. Sans climatologie : la météo d'aujourd'hui, comme avant. `prevue` dit seulement s'il s'agit d'une prévision.
   */
  const meteosDe = (p: Prevision | null, js: string[] = jours, climat: Climat | null = null): MeteoJour[] =>
    js.map((j) => {
      const m = p ? previsionPour(p, j, "Toute la journée") : null;
      if (m) {
        // Le risque de pluie et l'UV du jour (04/12/2026), quand la prévision les donne : le rappel des conseils les lit.
        const extra = p?.jours?.find((x) => x.cle === j);
        return { jour: j, temp: m.temp, label: m.label, prevue: true, pluie: extra?.pluie ?? null, uv: extra?.uv ?? null };
      }
      if (climat) {
        const temp = Math.round((climat.tempMin + climat.tempMax) / 2);
        return {
          jour: j,
          temp,
          label: climat.pluie >= 0.6 ? "Pluvieux" : climat.tempMax >= 25 ? "Ensoleillé" : "Nuageux",
          prevue: false,
          // Températures habituelles du lieu (31/10/2026) : l'écran du résultat peut les dire, comme telles, hors de l'horizon de prévision.
          habituelle: true,
          tempMin: Math.round(climat.tempMin),
          tempMax: Math.round(climat.tempMax),
        };
      }
      return { jour: j, temp: weather.temp, label: weather.label, prevue: false };
    });
  /** La météo de chaque destination arrivée : sa prévision, sur ses jours ; une destination sans réponse n'a pas de carte. */
  const meteosParDestination = etapesMeteo.flatMap((e) => {
    if (!(e.cle in previsions)) return [];
    const p = previsions[e.cle];
    const meteos = meteosDe(p, e.jours);
    const amplitude = amplitudePrevue(meteos);
    return amplitude ? [{ ...e, p, meteos, amplitude }] : [];
  });

  const etapeValide =
    etape === 1 ? destination.trim().length > 1 && depart >= premierJour && dureeOk && etapesCompletes : etape === 2 ? bagage != null && lavage != null : true;

  const zoneScroll = useRef<HTMLDivElement | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("pieces");
  const cleVue = vue.nom === "look" ? `look${vue.index}` : vue.nom === "piece" ? `piece${vue.id}` : vue.nom;
  useEffect(() => {
    zoneScroll.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [etape, cleVue, onglet]);

  /**
   * LA GÉNÉRATION, EN QUATRE ÉTAPES RÉELLES — chacune cochée quand elle est
   * faite : la météo (prévision du lieu, ou la règle de Planifier), le
   * programme (les situations occasion × météo), la sélection dans le
   * dressing et l'optimisation (composerValise : couvrir, alléger, enrichir,
   * looks finaux). Le calcul prend une fraction de seconde : chaque étape
   * reste affichée un court instant, pour qu'on la lise — rien n'est simulé.
   */
  const [faites, setFaites] = useState(0);
  // Le parcours peut être quitté pendant la génération : on n'écrit plus rien
  // alors. Remis à vrai au montage (le double montage du mode strict passe
  // par un démontage).
  const actif = useRef(true);
  useEffect(() => {
    actif.current = true;
    return () => {
      actif.current = false;
    };
  }, []);
  type Reponses = {
    destination: string;
    ville: VilleSuggeree | null;
    /** Les étapes d'un road trip (au moins deux) ; absentes pour une seule destination. */
    etapes?: EtapeSejour[];
    depart: string;
    retour: string;
    bagage: TailleBagage;
    sejour: TypeSejour | null;
    occasions: OccasionKey[];
    /** Le programme du séjour (absent d'une valise recomposée qui n'en avait pas). */
    programme?: ItemProgramme[];
    /** Les activités choisies, gardées avec la valise pour rouvrir le parcours tel qu'il a été rempli. */
    activites?: ActiviteSejour[];
    /** Les choix de l'étape Activités, avec leur libellé (30/10/2026). */
    choix?: ActiviteChoisie[];
    /** Les événements datés du séjour (étape 4), déjà restreints à ses dates. */
    evenements?: EvenementValise[];
    /** « Uniquement mon dressing » : sans compléter avec la capsule. Absent : le réglage de la valise modifiée, sinon non. */
    uniquementDressing?: boolean;
    /** Le lavage pendant le séjour (étape 2) ; absent d'une valise d'avant le 12/11/2026. */
    lavage?: boolean;
    modeLavage?: ModeLavage;
  };
  /** Une préparation à la fois (22/10/2026) : un double toucher sur « Générer ma valise » ne lance pas deux calculs. */
  const preparationEnCours = useRef(false);
  const lancer = async (rep: Reponses, idCible: string | null) => {
    if (preparationEnCours.current) return;
    preparationEnCours.current = true;
    setDernieresReponses({ rep, id: idCible });
    try {
      await calculer(rep, idCible);
    } catch (err) {
      // Un échec (réseau, calcul) ne perd rien : les réponses sont gardées, l'écran propose de relancer.
      console.error("[valise] préparation interrompue", err);
      if (actif.current) setVue({ nom: "erreur" });
    } finally {
      preparationEnCours.current = false;
    }
  };
  const calculer = async (rep: Reponses, idCible: string | null) => {
    const joursRep = joursDuSejour(rep.depart, rep.retour);
    setFaites(0);
    setVue({ nom: "calcul" });
    /**
     * La météo de chaque jour, VILLE PAR VILLE pour un road trip (30/10/2026) : chaque étape, sa prévision et sa climatologie, sur ses
     * seuls jours. Une seule destination : une seule étape, le calcul d'avant.
     */
    const etapesRep: { nom: string; ville: VilleSuggeree | null; jours: string[] }[] = rep.etapes?.length
      ? joursParEtape(rep.etapes, joursRep).map(({ etape, jours: js }) => ({
          nom: etape.destination,
          ville: etape.lat != null && etape.lon != null ? { name: villeDuLieu(etape.destination), country: "", state: "", lat: etape.lat, lon: etape.lon } : null,
          jours: js,
        }))
      : [{ nom: rep.ville ? rep.ville.name : rep.destination.trim(), ville: rep.ville, jours: joursRep }];
    const [meteosParEtape] = await Promise.all([
      Promise.all(
        etapesRep.map(async (e) => {
          const cle = e.ville ? `${e.ville.lat},${e.ville.lon}` : villeDuLieu(e.nom).toLowerCase();
          const p = cle in previsions ? previsions[cle] : await previsionGardee(e.ville ? e.ville.name : villeDuLieu(e.nom), e.ville).catch(() => null);
          // Les jours que la prévision ne couvre pas : la climatologie du lieu, à la date au milieu de ces jours (un seul appel).
          const sansPrevision = e.jours.filter((j) => !(p && previsionPour(p, j, "Toute la journée")));
          const climat =
            e.ville && sansPrevision.length > 0 ? await fetchClimat({ lat: e.ville.lat, lon: e.ville.lon }, dateDe(sansPrevision[Math.floor(sansPrevision.length / 2)])).catch(() => null) : null;
          return meteosDe(p, e.jours, climat);
        })
      ),
      pause(450),
    ]);
    const meteos = meteosParEtape.flat();
    if (!actif.current) return;
    setFaites(1);
    // Les événements datés ont chacun leur situation, APRÈS celles du programme : les indices de celles-ci ne bougent pas.
    // Les niveaux de formalité des contextes de vacances (PLANCHERS_VACANCES, 11/11/2026) : le trajet en confort, le restaurant et la
    // soirée de vacances en casual chic, une soirée datée en business casual, une cérémonie habillée.
    const situations = [
      ...situationsDuProgramme(rep.programme ?? [], meteos, rep.occasions, { planchersVacances: true }),
      ...situationsDesEvenements(rep.evenements, meteos, { planchersVacances: true }),
    ];
    // Une courte pause entre deux traitements, le temps qu'on lise la ligne cochée : jamais une étape qui n'aurait pas eu lieu.
    await pause(300);
    if (!actif.current) return;
    // LA VALISE CONSTRUITE SUR TOUT LE SÉJOUR (11/11/2026, validé : leviers A, B, P et R, mesurés par scripts/valise-variete.audit.ts) :
    // composerValiseVariee remplace composerValise puis completerAvecCapsule — variété des pièces principales, tenues adaptées à leur
    // activité, la capsule en suggestions quand le dressing convient mal. « Uniquement mon dressing » : la capsule n'entre pas.
    // Tenues complètes seulement (12/11/2026, levier `complets`, mesuré par scripts/valise-complets.audit.ts : trajets d'un séjour avec
    // randonnée couverts 0 → 100 % en S et M, sans recul ailleurs).
    const seulDressing = rep.uniquementDressing ?? (idCible ? state.valises.find((v) => v.id === idCible)?.uniquementDressing === true : false);
    // Le vrai catalogue, 15 s au plus ; sans lui, la capsule n'entre pas (jamais des pièces du catalogue de secours dans une valise gardée).
    for (let i = 0; i < 60 && !seulDressing && !catalogueRef.current; i++) {
      await pause(250);
      if (!actif.current) return;
    }
    const capsuleDuMoment = !seulDressing && catalogueRef.current ? capsuleDeRef.current(situations) : [];
    const r = composerValiseVariee(dressing, capsuleDuMoment, situations, capaciteDe(rep.bagage), generer, { variete: true, adaptation: !seulDressing, complets: true, trajetHorsCapacite: true }, undefined, cibleDeVolume(rep.bagage));
    setFaites(2);
    await pause(300);
    if (!actif.current) return;
    setFaites(3);
    await pause(300);
    if (!actif.current) return;
    const id = idCible ?? nouvelIdLocal();
    const ancienne = idCible ? state.valises.find((v) => v.id === idCible) : undefined;
    const cochees = (ancienne?.cochees ?? []).filter((x) => r.pieceIds.includes(x));
    sauver({
      version: 2,
      id,
      destination: rep.etapes?.length ? libelleItineraire(rep.etapes) : rep.ville ? rep.ville.name : villeDuLieu(rep.destination.trim()),
      ...(rep.etapes && rep.etapes.length > 1 ? { etapes: rep.etapes } : {}),
      // Le lieu et ses coordonnées (31/10/2026) : recomposer et modifier le reprennent, sans quoi la valise perd les températures
      // habituelles de ses dates.
      ...(!rep.etapes?.length && rep.ville ? { lieu: { name: rep.ville.name, country: rep.ville.country, lat: rep.ville.lat, lon: rep.ville.lon } } : {}),
      depart: rep.depart,
      retour: rep.retour,
      bagage: rep.bagage,
      sejour: rep.sejour,
      occasions: rep.occasions,
      ...(rep.programme?.length ? { programme: rep.programme } : {}),
      ...(rep.activites?.length ? { activites: rep.activites } : {}),
      ...(rep.choix?.length ? { choix: rep.choix } : {}),
      ...(rep.evenements?.length ? { evenements: rep.evenements } : {}),
      // La check-list suit la valise recomposée : seules les pièces encore présentes restent cochées.
      ...(cochees.length ? { cochees } : {}),
      // Les affaires de voyage de la personne (cochées, ajoutées, masquées) suivent la valise recomposée.
      ...(ancienne?.affaires ? { affaires: ancienne.affaires } : {}),
      // Les activités déplacées par la personne (06/11/2026) suivent aussi : celles qui ne valent plus (dates ou fréquence changées)
      // retrouvent d'elles-mêmes la répartition automatique (planningDuProgramme).
      ...(ancienne?.placements ? { placements: ancienne.placements } : {}),
      meteos,
      situations,
      ...r,
      ...(r.suggestionIds.length ? {} : { suggestionIds: undefined }),
      ...(seulDressing ? { uniquementDressing: true } : {}),
      ...(typeof rep.lavage === "boolean" ? { lavage: rep.lavage } : {}),
      ...(rep.modeLavage ? { modeLavage: rep.modeLavage } : {}),
      // Les quantités réglées à la main suivent la valise recomposée (quantitesValides ne garde que les pièces encore présentes).
      ...(quantitesValides(ancienne?.quantites, r.pieceIds) ? { quantites: quantitesValides(ancienne?.quantites, r.pieceIds) } : {}),
      // Les pièces du dressing au moment du calcul : une pièce ajoutée
      // ensuite se reconnaît, et l'écran propose de recomposer.
      dressingIds: dressing.map((i) => i.id),
    });
    actions.afficherValise(id);
    setIdEnModification(null);
    setOnglet("pieces");
    setVue({ nom: "resultat" });
  };
  const preparer = () => {
    if (!bagage) return;
    // Les occasions que reçoit le moteur sont les MÈRES du programme (occasionsDuProgramme) : une sous-occasion hérite des
    // règles de son occasion mère, le moteur ne connaît pas autre chose.
    const retenu = programme;
    // Les événements hors des dates (les dates ont changé depuis leur ajout) ne partent pas avec la valise.
    const evts = evenementsDuSejour(evenements, jours);
    const meres = occasionsDuProgramme([...retenu, ...evts.map((e) => ({ id: e.type, frequence: 1 }))]);
    void lancer(
      { destination, ville, ...(roadTrip ? { etapes } : {}), depart, retour, bagage, sejour: null, occasions: occasionsRetenues(meres, null), programme: retenu, activites, choix, evenements: evts, ...(lavage != null ? { lavage } : {}), ...(modeLavage ? { modeLavage } : {}) },
      idEnModification
    );
  };
  /**
   * Le lieu d'une valise d'une destination : celui qu'elle a gardé, sinon (valise d'avant le 31/10/2026) la ville trouvée pour son nom
   * (villePourLeNom). null : introuvable — la valise se compose alors comme avant, sans climatologie.
   */
  const villeDeLaValise = async (v: ValiseGardee): Promise<VilleSuggeree | null> =>
    v.lieu ? { ...v.lieu, state: "" } : villePourLeNom(await fetchVilles(v.destination).catch(() => null), v.destination);
  /**
   * Recomposer la valise affichée avec le dressing d'aujourd'hui (des pièces y ont été ajoutées) : mêmes réponses, même valise, MÊME
   * LIEU (31/10/2026, signalé sur Toubab Dialaw : la recomposition repartait sans coordonnées, donc sans les températures habituelles
   * de ses dates — la météo d'aujourd'hui chez soi écartait les pièces d'été d'un séjour au Sénégal).
   */
  const recomposer = async (uniquementDressing?: boolean) => {
    if (!valise) return;
    const ville = valise.etapes?.length ? null : await villeDeLaValise(valise);
    void lancer(
      {
        destination: valise.destination,
        ville,
        ...(valise.etapes ? { etapes: valise.etapes } : {}),
        depart: valise.depart,
        retour: valise.retour,
        bagage: valise.bagage,
        sejour: valise.sejour,
        occasions: valise.occasions,
        programme: valise.programme,
        activites: valise.activites,
        choix: valise.choix,
        evenements: valise.evenements,
        uniquementDressing: uniquementDressing ?? valise.uniquementDressing === true,
        ...(typeof valise.lavage === "boolean" ? { lavage: valise.lavage } : {}),
        ...(valise.modeLavage ? { modeLavage: valise.modeLavage } : {}),
      },
      valise.id
    );
  };

  /** Nouvelles pièces : les looks sont recomptés par le moteur. */
  const avecPieces = (v: ValiseGardee, ids: number[]): ValiseGardee => {
    // Le pool compte les suggestions de capsule que la valise porte : sans elles, le moteur perdrait leurs looks à chaque modification.
    const pool = poolDeLaValise(dressing, v.suggestionIds, [...defaultCapsule, ...vestiairePool]);
    const restantes = (v.suggestionIds ?? []).filter((id) => ids.includes(id));
    const cochees = (v.cochees ?? []).filter((id) => ids.includes(id));
    return { ...v, ...looksDeLaValise(ids, pool, v.situations, generer, v.looks), suggestionIds: restantes.length ? restantes : undefined, cochees: cochees.length ? cochees : undefined };
  };
  const retirer = (ids: number[]) => valise && sauver(avecPieces(valise, valise.pieceIds.filter((x) => !ids.includes(x))));
  const ajouter = (id: number) => valise && sauver(avecPieces(valise, [...valise.pieceIds, id]));
  /** « Ajouter une tenue » : la tenue et les pièces qu'elle demande entrent dans la valise, sans recomposer le reste. */
  const ajouterTenue = (t: TenueProposee, situation: number) => valise && sauver({ ...valise, ...avecTenue(valise, t, situation) });
  const remplacer = (ancien: number, nouveau: number) => valise && sauver(avecPieces(valise, [...valise.pieceIds.filter((x) => x !== ancien), nouveau]));
  /**
   * CHANGER LA TAILLE d'une valise déjà préparée : la sélection est CONSERVÉE (aucune pièce n'est retirée en silence) ; seule la capacité
   * change. Plus petite et dépassée : l'écran le dit et propose d'alléger (« On allège un peu ? »). Plus grande : la sélection reste, et
   * l'écran propose de recomposer pour profiter de la place.
   */
  const changerBagage = (t: TailleBagage) => valise && sauver({ ...valise, bagage: t });
  /** Les affaires de voyage : ce que la personne coche, ajoute ou masque est gardé avec la valise (appareil et compte). */
  /** Les jours choisis pour les activités réparties (06/11/2026) ; undefined rend la répartition automatique. */
  /** Les choix de la valise (leurs dates), modifiés depuis l'onglet Tenues (06/11/2026). */
  const majChoix = (choix: ActiviteChoisie[]) => {
    if (!valise) return;
    sauver({ ...valise, choix });
  };
  /** Une modification de la valise affichée, gardée aussitôt (quantités : 07/11/2026). */
  const majValise = (f: (v: ValiseGardee) => ValiseGardee) => {
    if (!valise) return;
    sauver(f(valise));
  };
  const majPlacements = (p?: PlacementsPlanning) => {
    if (!valise) return;
    sauver({ ...valise, placements: p && Object.keys(p).length ? p : undefined });
  };
  const majAffaires = (f: (e: EtatAffaires) => EtatAffaires) => {
    if (!valise) return;
    const e = f(valise.affaires ?? {});
    const propre: EtatAffaires = {
      ...(e.cochees?.length ? { cochees: e.cochees } : {}),
      ...(e.ajoutees?.length ? { ajoutees: e.ajoutees } : {}),
      ...(e.masquees?.length ? { masquees: e.masquees } : {}),
      ...(e.quantites && Object.keys(e.quantites).length ? { quantites: e.quantites } : {}),
    };
    sauver({ ...valise, affaires: Object.keys(propre).length ? propre : undefined });
  };
  /** Coche ou décoche une pièce de la check-list : l'état vit avec la valise (appareil et compte). */
  const cocherPiece = (id: number) => {
    if (!valise) return;
    const actuelles = (valise.cochees ?? lireChecklistHeritee(valise.id)).filter((x) => valise.pieceIds.includes(x));
    const suivantes = actuelles.includes(id) ? actuelles.filter((x) => x !== id) : [...actuelles, id];
    sauver({ ...valise, cochees: suivantes.length ? suivantes : undefined });
  };

  /** « Nouvelle valise » : la précédente reste dans « Mes planifications ». */
  const recommencer = () => {
    // La limite de valises gardées en offre gratuite (23/11/2026, premium.ts) : comme à l'ouverture (ouvrirValise).
    if (!peutCreerValise(etatPremium, state.valises.length)) return actions.goPremium("valise");
    actions.afficherValise(null);
    setIdEnModification(null);
    setDestination("");
    setVille(null);
    setAutresEtapes([]);
    setDepart("");
    setRetour("");
    setBagage(null);
    setModeLavage(null);
    setChoix([]);
    setEvenements([]);
    setVue({ nom: "etape" });
    setEtape(1);
  };

  const supprimer = () => {
    if (!valise) return;
    actions.supprimerValise(valise.id);
    actions.quitterValise();
  };

  /** Reprendre les réponses de la valise affichée, pour la modifier. */
  const modifier = () => {
    if (!valise) return;
    // Un road trip reprend sa première ville comme destination, les autres comme étapes (avec leurs coordonnées).
    const [premiere, ...suivantes] = valise.etapes ?? [];
    setDestination(premiere ? premiere.destination : valise.destination);
    setVille(
      premiere && premiere.lat != null && premiere.lon != null
        ? { name: villeDuLieu(premiere.destination), country: premiere.pays ?? "", state: "", lat: premiere.lat, lon: premiere.lon, ...(premiere.pays ? { capitaleDe: villeDuLieu(premiere.destination) } : {}) }
        : valise.lieu
          ? { ...valise.lieu, state: "" }
          : null
    );
    // Une valise d'avant le 31/10/2026 n'a pas gardé son lieu : il est retrouvé par son nom, sans attendre (la ville choisie l'emporte).
    if (!premiere && !valise.lieu) {
      void villeDeLaValise(valise).then((v) => v && setVille((actuelle) => actuelle ?? v));
    }
    setAutresEtapes(suivantes);
    setDepart(valise.depart);
    setRetour(valise.retour);
    setBagage(valise.bagage);
    setModeLavage(modeLavageDe(valise));
    // Les activités qu'évoque le programme gardé ; une valise d'avant la refonte n'a que ses occasions mères.
    // Rouvrir l'étape fait passer la valise à la planification manuelle (06/11/2026) : chaque activité montre ses dates, ou « À planifier ».
    setChoix(choixDeLaValise(valise.choix, valise.activites ?? activitesDuProgramme(valise.programme ?? programmeDepuisOccasions(valise.occasions, valise.meteos.length || 1))).map((c) => ({ ...c, jours: c.jours ?? [] })));
    setEvenements(valise.evenements ?? []);
    setIdEnModification(valise.id);
    setVue({ nom: "etape" });
    setEtape(1);
  };

  const revenir = () => {
    if (vue.nom === "etape" && etape > 1) setEtape(etape - 1);
    else if (vue.nom === "look") setVue({ nom: "resultat" });
    else if (vue.nom === "piece") setVue(vue.depuis);
    else if (vue.nom === "etape" && idEnModification && valise) {
      // Modification abandonnée : retour à la valise telle qu'elle était.
      setIdEnModification(null);
      setVue({ nom: "resultat" });
    } else actions.quitterValise();
  };
  const libelleRetour =
    vue.nom === "etape" && etape > 1
      ? "Revenir à l'étape précédente"
      : vue.nom === "look"
        ? "Revenir à ta valise"
        : vue.nom === "piece"
          ? vue.depuis.nom === "look"
            ? "Revenir à la tenue"
            : "Revenir à ta valise"
          : state.valiseRetour === "planifier"
            ? "Revenir à Planifier"
            : "Revenir à l'accueil";

  /**
   * LE MINIMUM POUR UNE NOUVELLE VALISE (27/09/2026) : de quoi remplir une
   * valise S. En dessous, les questions ne s'ouvraient pas. Depuis le
   * 05/11/2026 (« une valise devrait être entièrement faite si besoin avec
   * les pièces de la capsule »), la capsule complète ce qui manque : l'écran
   * « Ton dressing d'abord » ne reste que si la capsule est vide elle aussi.
   * Une valise existante reste consultable et modifiable.
   */
  const pret = pretPourUneValise(dressing);
  const bloquee = vue.nom === "etape" && !idEnModification && !pret.pret && defaultCapsule.length === 0;
  const questions = vue.nom === "etape" && !bloquee;

  // ── Rendu ──
  return (
    <div className="absolute inset-0 flex flex-col bg-cream">
      <div className="flex-shrink-0 px-6 pt-[6px]">
        {/* « Ma valise. » dans le bandeau, sur toutes les vues (13/11/2026, tableau validé) ; la question de l'étape reste dessous. */}
        <AppHeader onBack={vue.nom === "calcul" ? undefined : revenir} backLabel={libelleRetour} titre={<>Ma <span className="italic">valise</span></>} />
      </div>
      {questions && (
        <div className="flex-shrink-0 flex justify-center px-6 pb-[2px]">
          <FilEtapes total={DERNIERE_ETAPE} courante={etape - 1} />
        </div>
      )}

      <div
        ref={zoneScroll}
        className={"scrollarea flex-1 min-h-0 overflow-y-auto px-6 pt-4 " + (vue.nom === "etape" || vue.nom === "calcul" ? "pb-5" : "pb-safe-nav")}
      >
        {/* ── AVANT LA PREMIÈRE QUESTION : LE MINIMUM ── */}
        {bloquee && (
          <>
            <TitreEtape a="Ton dressing" b="d'abord" />
            <div className="t-chapeau text-muted-3 mt-2">
              Ta valise se compose uniquement avec tes pièces. Pour la préparer, il en faut au moins {MINIMUM_PIECES_VALISE}
              {"\u00a0"}: de quoi remplir une valise S.
            </div>
            <Card className="mt-5 p-[16px]">
              <div className="flex items-baseline justify-between">
                <span className="t-titre-section text-ink">
                  {Math.min(dressing.length, MINIMUM_PIECES_VALISE)} / {MINIMUM_PIECES_VALISE} pièces
                </span>
                {pret.manquePieces > 0 && (
                  <span className="text-[12px] text-terracotta">
                    encore {pret.manquePieces} {pret.manquePieces > 1 ? "pièces" : "pièce"}
                  </span>
                )}
              </div>
              <div className="h-[5px] rounded-full mt-3 overflow-hidden" style={{ background: "var(--color-chip-soft-bg)" }} aria-hidden="true">
                <div className="h-full rounded-full bg-terracotta-deep" style={{ width: `${(Math.min(dressing.length, MINIMUM_PIECES_VALISE) / MINIMUM_PIECES_VALISE) * 100}%` }} />
              </div>
              {pret.manqueBase.length > 0 && (
                <>
                  <div className="text-[12px] text-ink leading-[1.45] mt-4">
                    Il manque aussi la base d&apos;une tenue{"\u00a0"}:
                  </div>
                  <div className="flex flex-wrap gap-[6px] mt-[8px]">
                    {pret.manqueBase.map((m) => (
                      <button
                        key={m}
                        onClick={() => actions.openAddForCategory(m === "bas" ? "pantalon" : m)}
                        aria-label={`Ajouter ${m === "bas" ? "un bas" : m === "haut" ? "un haut" : "des chaussures"} à ton dressing`}
                        className="inline-flex items-center gap-[5px] rounded-full border border-terracotta text-terracotta px-[12px] text-[12px] cursor-pointer"
                        style={{ minHeight: 38 }}
                      >
                        {G_PLUS} {m === "bas" ? "un bas" : m === "haut" ? "un haut" : "des chaussures"}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </Card>
          </>
        )}

        {/* ── 1. DESTINATION ── */}
        {questions && etape === 1 && (
          <>
            <Surtitre>Étape 1 / 3</Surtitre>
            <TitreEtape a="Ton prochain" b="voyage" />
            <div className="text-[13px] text-muted leading-[1.5] mt-2">Choisis tes destinations et les dates de ton voyage.</div>
            {/* L'ORGANISATION DE LA CAPTURE PARTAGÉE (30/10/2026, demandé) : chaque destination, sa ville puis ses dates
                (DestinationsDuVoyage) ; le même choix de ville que « Planifier une tenue », sans villes récentes ni position. */}
            <DestinationsDuVoyage
              destination={destination}
              onChoisirPremiere={(v, libelle) => {
                setVille(v);
                setDestination(libelle);
              }}
              paysPrefere={ville?.capitaleDe ? ville.country || undefined : undefined}
              autres={autresEtapes}
              setAutres={setAutresEtapes}
              depart={depart}
              retour={retour}
              setDates={(d, r) => {
                setDepart(d);
                setRetour(r);
              }}
              aujourdhui={aujourdhui}
              premierJour={premierJour}
            />
            {autresEtapes.some((e) => !e.destination.trim()) && (
              <div className="text-[12px] text-muted mt-3">Choisis la ville de ta nouvelle destination, ou retire-la, pour continuer.</div>
            )}
            {autresEtapes.some((e) => e.destination.trim()) && !etapesCompletes && (
              <div className="text-[12px] text-muted mt-3">Choisis les dates de chaque destination pour continuer.</div>
            )}
            {jours.length > 0 && (
              <div className="text-[12px] text-muted mt-3">{dureeOk ? libelleDuree(jours.length) : `Un séjour de ${DUREE_MAX_JOURS} jours au plus.`}</div>
            )}

            {/* Les saisies invalides sont dites, jamais corrigées en silence : le bouton reste grisé tant qu'elles le sont. */}
            {depart && depart < premierJour && (
              <div role="alert" className="text-[12px] text-terracotta mt-2">
                La date de départ est passée : choisis une date à venir.
              </div>
            )}
            {sejourCommence && (
              <div className="text-[12px] text-muted leading-[1.5] mt-2">
                Ton séjour a déjà commencé : touche ta date de départ, puis ta nouvelle date de retour.
              </div>
            )}
            {destination.trim().length > 1 && (!depart || !retour) && (
              <div className="text-[12px] text-muted mt-2">Choisis les dates de ton voyage pour continuer.</div>
            )}
            {/* Le résumé météo n'existe que si la prévision a répondu pour au
                moins un jour du séjour — jamais une température supposée. */}
            {meteosParDestination.map((d) => (
              <Card key={d.cle} className="flex items-start gap-[12px] mt-5 px-[16px] py-[14px]">
                <span className="flex-shrink-0 text-terracotta mt-[2px]">{G_METEO}</span>
                <div className="min-w-0">
                  <div className="text-[13px] text-ink">{d.nom}</div>
                  <div className="t-titre-ligne text-ink mt-[2px]">
                    {libelleAmplitude(d.amplitude)} prévus
                    {d.amplitude.jours < d.jours.length && (
                      <span className="text-[12px] text-muted font-sans">
                        {" "}
                        · {d.amplitude.jours} {d.amplitude.jours > 1 ? "premiers jours" : "premier jour"}
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-muted leading-[1.45] mt-[4px]">{conseilMeteo(d.meteos)}</div>
                  {couvertureMeteo(d.meteos).sansPrevision.length > 0 && (
                    <div className="text-[12px] text-muted-3 leading-[1.45] mt-[6px]">
                      {couvertureMeteo(d.meteos).sansPrevision.join(", ")} : prévisions météo non disponibles. Capsela adapte les tenues selon la saison et le type de séjour.
                    </div>
                  )}
                </div>
              </Card>
            ))}
            {/* LA MÉTÉO JOUR APRÈS JOUR (04/12/2026, demandé en capture d'un planificateur de voyage : « la météo jour après jour sur la durée
                du voyage ») : une carte par jour du séjour que la prévision couvre — le jour, sa date, le temps, la maximale et la minimale.
                Seulement la prévision : un jour qu'elle ne couvre pas n'a pas de carte (la phrase ci-dessus le dit). Plusieurs destinations
                (05/12/2026) : chaque jour lit la prévision de SA ville, et le nom de la ville surmonte ses jours. */}
            {(() => {
              const groupes = meteosParDestination.flatMap((d) => {
                const p = d.p;
                if (!p) return [];
                const cartes = d.jours.flatMap((j) => {
                  const m = previsionPour(p, j, "Toute la journée");
                  return m ? [{ jour: j, m, extra: p.jours?.find((x) => x.cle === j) }] : [];
                });
                return cartes.length ? [{ cle: d.cle, nom: d.nom, cartes }] : [];
              });
              if (groupes.reduce((n, g) => n + g.cartes.length, 0) < 2) return null;
              const plusieurs = groupes.length > 1;
              return (
                <div className="mt-3 -mx-6 px-6 flex gap-[16px] overflow-x-auto pb-1 [scrollbar-width:none]" aria-label="Météo jour après jour">
                  {groupes.map((g) => (
                    <div key={g.cle} className="flex-shrink-0">
                      {plusieurs && <div className="text-[12px] text-muted mb-[6px] truncate max-w-full">{g.nom}</div>}
                      <div className="flex gap-[10px]">
                        {g.cartes.map(({ jour: j, m, extra }) => {
                          const d = dateDe(j);
                          return (
                            <div key={j} className="flex-shrink-0 w-[84px] rounded-[16px] bg-card border border-border px-2 py-[12px] flex flex-col items-center text-center">
                              <span className="t-titre-ligne text-ink">{["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."][d.getDay()]}</span>
                              <span className="text-[11.5px] text-muted">{d.getDate()} {["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][d.getMonth()]}</span>
                              <span className="text-terracotta my-[8px]" aria-hidden="true">
                                <IconeTuile nom={iconeDuTemps(m.label)} taille={26} />
                              </span>
                              <span className="text-[14px] font-semibold text-ink tabular-nums">{degres(m.tempMax)}</span>
                              <span className="text-[12px] text-muted tabular-nums">{degres(m.tempMin)}</span>
                              {extra ? <span className="mt-[6px]"><PluieEtUv pluie={extra.pluie} uv={extra.uv} centre /></span> : null}
                              <span className="sr-only">{plusieurs ? `${g.nom}, ` : ""}{libelle(m.label)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
            {/* Aucune prévision pour ces dates : on le dit, sans température (la prévision ne va pas au-delà de quelques jours). */}
            {jours.length > 0 && dureeOk && meteosParDestination.length === 0 && etapesMeteo.length === 0 && (
              <div className="text-[12px] text-muted-3 leading-[1.5] mt-4">
                Prévisions météo non disponibles pour ces dates. Capsela adapte les tenues selon la saison et le type de séjour.
              </div>
            )}
          </>
        )}

        {/* Dès la première question : d'où viennent les pièces — le dressing d'abord, la capsule pour ce qui manque (05/11/2026,
            completerAvecCapsule). Le nombre dit, et le chemin pour compléter le dressing. Plus rien quand le dressing est vide (04/12/2026,
            demandé : « pas besoin de faire référence au dressing vide puisque tu vas pousser des pièces d'une capsule »). */}
        {questions && etape === 1 && dressing.length > 0 && (
          <div className="mt-5">
            <CarteInfo glyphe={G_CINTRE}>
              {/* Accordé au nombre (13/11/2026, vu sur une capture : « avec les 1 pièce de ton dressing, complétées »). */}
              {dressing.length > 1
                ? `Ta valise sera composée avec les ${dressing.length} pièces de ton dressing, complétées si besoin par ta capsule.`
                : "Ta valise sera composée avec la pièce de ton dressing, complétée si besoin par ta capsule."}{" "}
              <button onClick={actions.openAddEtRevenir} className="text-terracotta cursor-pointer">
                Ajouter des pièces
              </button>
            </CarteInfo>
          </div>
        )}

        {/* ── 2. VALISE ── */}
        {questions && etape === 2 && (
          <>
            <Surtitre>Étape 2 / 3</Surtitre>
            <TitreEtape a="Quel bagage" b="emportes-tu ?" />
            <div className="text-[13px] text-muted leading-[1.5] mt-2">Capsela adapte ta sélection à sa place.</div>
            {/* TROIS FORMATS CONCRETS (12/11/2026, brief 2.3, point 9, valise.ts FORMATS_BAGAGE) au lieu des quatre tailles S à XL. Plus de
                valise « conseillée » d'après la durée du séjour : la taille ne se déduit pas de la durée (brief) ; c'est le remplissage,
                une fois la valise composée, qui dit si un bagage plus grand conviendrait (bagageQuiConvient). */}
            <div role="radiogroup" aria-label="Ton bagage" className="flex flex-col gap-[10px] mt-5">
              {FORMATS_BAGAGE.map((f) => {
                const on = bagage === f.taille;
                return (
                  <button
                    key={f.taille}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setBagage(f.taille)}
                    className={
                      "flex items-center gap-[14px] text-left rounded-feuille px-[14px] py-[12px] cursor-pointer border transition-colors " +
                      (on ? "bg-warm-bg border-terracotta" : "bg-card border-border")
                    }
                    style={{ borderWidth: on ? 1.5 : 1 }}
                  >
                    <span className={"flex-shrink-0 w-[44px] flex justify-center " + (on ? "text-terracotta" : "text-muted-3")}>
                      <VisuelBagage taille={f.taille} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className={"block t-titre-ligne " + (on ? "text-terracotta" : "text-ink")}>{f.nom}</span>
                      <span className="block text-[12px] text-ink-soft mt-[2px]">{f.dimensions}</span>
                      <span className="block text-[12px] text-muted leading-[1.4] mt-[2px]">{f.usage}</span>
                    </span>
                    {on && <Coche />}
                  </button>
                );
              })}
            </div>
            <div className="text-[12px] text-muted-3 leading-[1.5] mt-3">
              Dimensions indicatives : elles varient d&apos;une compagnie à l&apos;autre. La place compte tout ce qui entre dans le bagage,
              vêtements, chaussures et accessoires ; tu pourras ajuster ta sélection ensuite.
            </div>
            {/* LE LAVAGE, EXPLIQUÉ (12/11/2026, brief 2.3, point 8 — la question oui / non du matin ne disait pas à quoi elle sert). Texte du
                brief au tutoiement de l'app. Trois réponses ; les deux « oui » règlent les quantités de la même façon (valises.ts,
                lavageDuMode) : comptées sur quelques jours, puis on lave ; « non » : sur toute la durée du séjour (quantitesProposees.ts).
                Le nombre de looks n'en dépend jamais. */}
            <div className="mt-7">
              <div className="t-surtitre text-muted">Pour optimiser ta valise</div>
              <div id="question-lavage" className="t-titre-ligne text-ink mt-[6px]">
                Pourras-tu laver tes vêtements pendant ton séjour ?
              </div>
              <div className="text-[12px] text-muted leading-[1.5] mt-[6px]">
                Cette information nous permet d&apos;adapter le nombre de vêtements à emporter et de prévoir les rotations de tenues nécessaires.
              </div>
              <div role="radiogroup" aria-labelledby="question-lavage" className="flex flex-col gap-[8px] mt-3">
                {([
                  ["machine", "Oui, j'aurai accès à une machine à laver"],
                  ["service", "Oui, je pourrai faire laver mes vêtements"],
                  ["non", "Non, je ne pourrai pas laver mes vêtements"],
                ] as const).map(([v, libelle]) => {
                  const on = modeLavage === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setModeLavage(v)}
                      className={
                        "flex items-center justify-between gap-3 text-left rounded-tuile border px-[14px] py-[10px] text-[14px] cursor-pointer transition-colors " +
                        (on ? "bg-warm-bg border-terracotta text-terracotta font-semibold" : "bg-card border-border text-ink")
                      }
                      style={{ minHeight: 52, borderWidth: on ? 1.5 : 1 }}
                    >
                      {libelle}
                      {on && <Coche />}
                    </button>
                  );
                })}
              </div>
              {lavage != null && (
                <div className="text-[12px] text-muted leading-[1.5] mt-2">
                  {lavage
                    ? "Les quantités sont comptées sur quelques jours : tu laves, puis tu reportes tes pièces. Tes tenues restent aussi nombreuses."
                    : "Les quantités couvrent toute la durée de ton séjour. Tes tenues restent aussi nombreuses."}
                </div>
              )}
            </div>
          </>
        )}

        {/* ── 3. CE QUE TU AS PRÉVU ── refondue le 30/10/2026 (brief « Refonte UX de l'étape Activités ») : une seule sélection — des
            idées selon la destination, ce que la personne ajoute, son programme (EtapeActivites). FACULTATIVE : sans choix, le programme
            retombe sur le quotidien (programmeDesActivites), comme le moteur le faisait déjà. */}
        {questions && etape === 3 && (
          <>
            <Surtitre>Étape 3 / 3</Surtitre>
            <TitreEtape
              a="Qu'as-tu prévu"
              b={`${roadTrip ? "pendant ton road trip" : (destinationAvecPreposition(ville?.capitaleDe ?? nomVille) ?? "pendant ton séjour")} ?`}
            />
            <div className="text-[13px] text-muted leading-[1.5] mt-2">
              Voici quelques idées pour profiter de ton séjour. Sélectionne celles qui te plaisent, tu peux en ajouter autant que tu veux !
            </div>
            {/* Un road trip : les idées couvrent toutes ses villes (« Lisbonne, Porto, Faro »). */}
            <EtapeActivites requete={roadTrip ? etapes.map((e) => e.destination).join(", ") : destination.trim()} jours={jours} choix={choix} setChoix={setChoix} evenements={evenements} setEvenements={setEvenements} />
          </>
        )}

        {/* ── LA PRÉPARATION N'A PAS ABOUTI ── les réponses sont gardées : on relance sans rien ressaisir. */}
        {vue.nom === "erreur" && (
          <div className="mt-2">
            <Surtitre>Un instant</Surtitre>
            <TitreEtape a="On n'a pas pu" b="préparer ta valise" />
            <div className="text-[13px] text-muted leading-[1.5] mt-2">Tout ce que tu as indiqué est gardé : tu peux réessayer sans rien ressaisir.</div>
          </div>
        )}

        {/* ── 5. GÉNÉRATION ── */}
        {vue.nom === "calcul" && (
          <div className="flex flex-col justify-center" style={{ minHeight: "62vh" }} aria-live="polite">
            <div className="t-titre-ecran text-ink text-center">
              On prépare <span className="italic text-terracotta">ta valise…</span>
            </div>
            <div className="text-[13px] text-muted leading-[1.5] mt-3 text-center max-w-[300px] mx-auto">
              On sélectionne les tenues qui correspondent à ton séjour, à la météo et à ton style.
            </div>
            <ul className="flex flex-col gap-[14px] mt-8 mx-auto" style={{ width: "min(100%, 290px)" }}>
              {ETAPES_CALCUL.map(([glyphe, libelle], i) => {
                const faite = i < faites;
                const enCours = i === faites;
                return (
                  <li
                    key={libelle}
                    className={"flex items-center gap-[12px] text-[13px] transition-opacity duration-300 " + (faite ? "text-ink" : enCours ? "text-muted-3" : "text-muted")}
                    style={{ opacity: faite || enCours ? 1 : 0.55 }}
                  >
                    <span className={faite ? "text-terracotta" : ""}>{glyphe}</span>
                    <span className="flex-1">{libelle}</span>
                    {faite && <Coche />}
                  </li>
                );
              })}
            </ul>
            <div className="text-center text-[12px] text-muted mt-6">Garde l&apos;appli ouverte quelques secondes.</div>
            <div className="h-[3px] rounded-full mt-6 mx-auto overflow-hidden" style={{ width: "min(100%, 290px)", background: "var(--color-chip-soft-bg)" }} aria-hidden="true">
              <div className="h-full bg-terracotta-deep transition-[width] duration-300" style={{ width: `${(faites / ETAPES_CALCUL.length) * 100}%` }} />
            </div>
          </div>
        )}

        {/* ── 6 à 10. RÉSULTAT, LOOK, PIÈCE ── */}
        {(vue.nom === "resultat" || vue.nom === "look" || vue.nom === "piece") && valise && (
          <Resultat
            vue={vue}
            setVue={setVue}
            valise={valise}
            dressing={dressing}
            onglet={onglet}
            setOnglet={setOnglet}
            gardeeOu={gardeeOu}
            generer={generer}
            retirer={retirer}
            ajouter={ajouter}
            ajouterTenue={ajouterTenue}
            remplacer={remplacer}
            changerBagage={changerBagage}
            cocherPiece={cocherPiece}
            majAffaires={majAffaires}
            majPlacements={majPlacements}
            majChoix={majChoix}
            majValise={majValise}
            enregistrerLook={actions.enregistrerIdeeLook}
            ajouterAuDressing={actions.openAddEtRevenir}
            ajouterCategorie={actions.openAddForCategory}
            capsule={capsuleDuSejourAffiche}
            recomposer={recomposer}
            modifier={modifier}
            recommencer={recommencer}
            supprimer={supprimer}
          />
        )}
      </div>

      {questions && (
        <div className="flex-shrink-0 px-6 pt-[10px] pb-[18px] flex flex-col gap-1 border-t border-border">
          <Button onClick={() => (etape < DERNIERE_ETAPE ? etapeValide && setEtape(etape + 1) : preparer())} disabled={!etapeValide}>
            {etape < DERNIERE_ETAPE ? "Continuer" : "Préparer ma valise"}
          </Button>
          {etape === DERNIERE_ETAPE && <div className="text-center text-[12px] text-muted">Tu pourras toujours modifier ta valise ensuite.</div>}
        </div>
      )}

      {vue.nom === "erreur" && (
        <div className="flex-shrink-0 px-6 pt-[10px] pb-[18px] flex flex-col gap-1 border-t border-border">
          <Button onClick={() => dernieresReponses && void lancer(dernieresReponses.rep, dernieresReponses.id)} disabled={!dernieresReponses}>
            Réessayer
          </Button>
          <button
            onClick={() => {
              setVue({ nom: "etape" });
              setEtape(1);
            }}
            className="text-[12px] text-terracotta cursor-pointer py-[10px]"
          >
            Modifier mes réponses
          </button>
        </div>
      )}

      {bloquee && (
        <div className="flex-shrink-0 px-6 pt-[10px] pb-[18px] border-t border-border">
          <Button variante="principal" onClick={actions.openAddEtRevenir}>
            Ajouter une pièce
          </Button>
        </div>
      )}

      {/* Le résultat est une page à part entière : la barre du bas y revient
          (comme le hub de Planifier), les étapes la laissent au bouton. */}
      {(vue.nom === "resultat" || vue.nom === "look" || vue.nom === "piece") && <TabBar />}
    </div>
  );
}

// ── Résultat, détail d'un look, détail d'une pièce ──────────────────────

function Resultat({
  vue,
  setVue,
  valise,
  dressing,
  onglet,
  setOnglet,
  gardeeOu,
  generer,
  retirer,
  ajouter,
  ajouterTenue,
  remplacer,
  changerBagage,
  cocherPiece,
  majAffaires,
  majPlacements,
  majChoix,
  majValise,
  enregistrerLook,
  ajouterAuDressing,
  ajouterCategorie,
  capsule,
  recomposer,
  modifier,
  recommencer,
  supprimer,
}: {
  vue: Vue;
  setVue: (v: Vue) => void;
  valise: ValiseGardee;
  dressing: Item[];
  onglet: Onglet;
  setOnglet: (o: Onglet) => void;
  gardeeOu: "compte" | "appareil" | null;
  generer: ReturnType<typeof generateurMoteur>;
  retirer: (ids: number[]) => void;
  ajouter: (id: number) => void;
  ajouterTenue: (t: TenueProposee, situation: number) => void;
  remplacer: (ancien: number, nouveau: number) => void;
  changerBagage: (t: TailleBagage) => void;
  cocherPiece: (id: number) => void;
  majAffaires: (f: (e: EtatAffaires) => EtatAffaires) => void;
  majPlacements: (p?: PlacementsPlanning) => void;
  majChoix: (choix: ActiviteChoisie[]) => void;
  majValise: (f: (v: ValiseGardee) => ValiseGardee) => void;
  enregistrerLook: (ids: number[], occasion: OccasionKey) => void;
  ajouterAuDressing: () => void;
  ajouterCategorie: (c: CategoryKey) => void;
  capsule: Item[];
  recomposer: (uniquementDressing?: boolean) => void;
  modifier: () => void;
  recommencer: () => void;
  supprimer: () => void;
}) {
  const { vestiairePool } = useCapsela();
  /** Le dressing plus les suggestions de capsule que la valise porte : ce que le moteur et l'affichage résolvent. */
  const base = useMemo(() => poolDeLaValise(dressing, valise.suggestionIds, [...capsule, ...vestiairePool]), [dressing, valise.suggestionIds, capsule, vestiairePool]);
  const suggestions = new Set(valise.suggestionIds ?? []);
  /** Les pièces de la capsule notées « achat à prévoir » (07/11/2026). */
  const [indexLook, setIndexLook] = useState(0);
  /** La feuille « À compléter » (20/11/2026) : la liste détaillée, ouverte depuis sa ligne. */
  const [voirACompleter, setVoirACompleter] = useState(false);
  const [feuille, setFeuille] = useState<{ type: "ajuster" } | { type: "ajouter" } | { type: "supprimer" } | { type: "remplacer"; id: number } | { type: "retirer"; id: number } | { type: "alleger" } | { type: "tenue" } | null>(null);
  const [enregistres, setEnregistres] = useState<string[]>([]);
  /** Les filtres des onglets (07/11/2026) : la famille de pièces d'« À emporter », la sous-occasion des « Tenues ». */
  const [filtreFamille, setFiltreFamille] = useState("tous");
  const [filtreTenues, setFiltreTenues] = useState("tous");
  const toucher = useRef<number | null>(null);

  const capacite = capaciteDe(valise.bagage);
  // Une pièce supprimée du dressing depuis n'est plus dans la valise.
  const pieces = valise.pieceIds.map((id) => base.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const ids = pieces.map((p) => p.id);
  // Un look de valise a toujours chaussures et sac (lookAChaussuresEtSac) : les valises gardées avant cette règle ne montrent plus
  // les looks qui n'en ont pas — « Recomposer » en refait avec.
  const looks = valise.looks.filter((l) => l.ids.every((id) => ids.includes(id)) && lookAChaussuresEtSac(l.ids, pieces, lookChezSoi(l, valise.situations)));
  // Le planning jour par jour est calculé ICI, avant les vues d'une pièce ou d'un look : le glisser-déposer (06/11/2026) a besoin de
  // ses crochets à chaque rendu (règles des hooks).
  const joursDuSejourValise = joursDuSejour(valise.depart, valise.retour);
  const planning: CreneauPlanning[] = planningDeLaValise(valise, joursDuSejourValise, looks, pieces);
  const aPlanning = planning.length > 0;
  /** Déplacer une activité répartie vers un autre jour (06/11/2026) : seule l'activité bouge, le reste du planning est gardé tel quel. */
  const manuelle = planificationManuelle(valise.choix);
  const deplacer = (cle: string, de: string, vers: string) => {
    // Une activité datée par la personne : ses dates changent. Une activité répartie : les placements.
    if (cle.startsWith("choix:")) {
      const c = deplacerActiviteDatee(valise.choix ?? [], Number(cle.slice(6)), de, vers);
      if (c) majChoix(c);
      return;
    }
    const p = deplacerActivite(planning, cle, de, vers);
    if (p) majPlacements(p);
  };
  /** Planification manuelle : les activités sans date (« À planifier »), et celle dont on choisit les jours. */
  const aPlanifier = manuelle ? activitesAPlanifier(valise.choix ?? [], joursDuSejourValise) : [];
  /**
   * LA TENUE DE CHAQUE ACTIVITÉ SANS DATE (12/11/2026, demandé : « afficher une tenue pour chaque activité choisie sans attendre de les
   * avoir planifiées, en proposant des tenues composées avec les pièces de la valise », « sans jour indiqué »). Le look de la valise qui
   * répond à l'activité (looksDesActivites) ; sinon une tenue que le moteur compose avec les seules pièces de la valise, complète
   * (chaussures et sac) — rien n'est ajouté à la valise.
   */
  const tenuesSansDate = looksDesActivites(aPlanifier, valise.choix ?? [], valise.situations, looks, planning);
  const cleComposees = `${valise.id}|${ids.join(",")}|${tenuesSansDate.map((t) => `${t.situation}:${t.look}`).join(",")}`;
  const tenuesComposees = useMemo(() => {
    const out = new Map<number, number[]>();
    for (const t of tenuesSansDate) {
      if (t.look != null || t.situation == null) continue;
      const s = valise.situations[t.situation];
      for (let n = 0; n < 8; n++) {
        const r = generer(pieces, s);
        const tenue = r ? [...new Set(r.ids)].filter((id) => ids.includes(id)) : [];
        if (tenue.length && lookAChaussuresEtSac(tenue, pieces, lookChezSoi({ situations: [t.situation] }, valise.situations))) {
          out.set(t.choix, tenue);
          break;
        }
      }
    }
    return out;
    // La clé dit tout ce dont la tenue dépend (la valise, ses pièces, les activités sans tenue) : le moteur ne retire pas à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleComposees, generer]);
  const [aDater, setADater] = useState<number | null>(null);
  const { saisie, poignee } = useGlisserVersJour(deplacer);
  const [aDeplacer, setADeplacer] = useState<{ sousId: string; de: string; libelle: string } | null>(null);
  const parPiece = looksParPiece(looks);
  const couvertes = occasionsCouvertes(looks, valise.situations);
  /** Les affaires de voyage : celles du séjour (programme, météo) moins les masquées, plus celles que la personne a ajoutées. */
  const contexteAffaires = { programme: valise.programme ?? [], meteos: valise.meteos, sousTypes: pieces.flatMap((p) => (p.subtype ? [p.subtype] : [])) };
  const affaires = affairesAffichees(contexteAffaires, valise.affaires);
  /**
   * LES QUANTITÉS (12/11/2026, étape 3 du brief Vacances, option 3 retenue par la propriétaire). Le linge (sous-vêtements, chaussettes) :
   * un par jour, sur quelques jours avec lavage, sur toute la durée sans lavage — et il compte dans le remplissage, à UNITE_LINGE par
   * article. Les pièces : proposées d'après le planning (quantitesProposees.ts) ; un réglage à la main passe toujours devant. Si le
   * bagage déborde, seuls les exemplaires en plus proposés sont retirés : jamais une tenue, jamais un réglage de la personne.
   */
  const lavage = typeof valise.lavage === "boolean" ? valise.lavage : null;
  const lingeParJour = quantiteLinge(joursDuSejourValise.length || valise.meteos.length, lavage);
  const quantiteAffaire = (id: string) =>
    valise.affaires?.quantites?.[id] != null || !LINGE_PAR_JOUR.includes(id) ? quantiteDe(valise.affaires?.quantites, id) : lingeParJour;
  const volumeLinge = affaires.filter((a) => LINGE_PAR_JOUR.includes(a.id)).reduce((t, a) => t + quantiteAffaire(a.id) * UNITE_LINGE, 0);
  const manuelles = quantitesValides(valise.quantites, ids);
  // La tenue du trajet ne compte pas (16/11/2026, arbitré, volumePorteAuTrajet) : portée pendant le voyage, elle n'est pas dans le
  // bagage. Le bagage offre donc sa capacité EN PLUS d'elle — pour les quantités proposées, « Alléger » et « Remplacer ».
  const porteAuTrajet = volumePorteAuTrajet(looks, valise.situations, (id) => unitesDe(pieces.find((p) => p.id === id)?.cat ?? "haut"));
  const capaciteUtile = capacite + porteAuTrajet;
  const { quantites } = quantitesDeLaValise({ pieces, planning, looks, situations: valise.situations, lavage, manuelles, capacite: capaciteUtile, volumeLinge });
  // Le remplissage compte les quantités (07/11/2026) et le linge (12/11/2026) : il suit ce qui est réellement emporté — la tenue du
  // trajet en moins.
  const volumePieces = volumeAvecQuantites(pieces, quantites) - porteAuTrajet;
  const volume = volumePieces + volumeLinge;
  const depasse = etatJauge(volume, capacite) === "depassee";
  // « Alléger » ne propose de retirer des pièces que si les PIÈCES elles-mêmes débordent : le linge seul ne fait perdre aucune tenue.
  const aAlleger = volumePieces > capacite ? allegement(ids, looks, capaciteUtile, (id) => unitesDe(pieces.find((p) => p.id === id)?.cat ?? "haut")) : [];
  /** La valise pleine dit la taille qui conviendrait (option 3) ; null : même la plus grande déborde. */
  const tailleQuiConvient = depasse ? bagageQuiConvient(volume, valise.bagage) : null;
  const tauxRemplissage = Math.round((volume / capacite) * 100);
  const nbJours = valise.meteos.length;
  const pieceDe = (id: number) => pieces.find((p) => p.id === id);
  const occasionsDemandees = [...new Set(valise.situations.map((s) => s.occasion))];
  const occasionsSansLook = occasionsDemandees.filter((o) => !couvertes.includes(o));
  /** Occasions couvertes seulement par des looks « élargis » : le dressing n'a pas de pièce déclarée pour elles. */
  const occasionsElargies = occasionsDemandees.filter((o) => {
    const siens = looks.filter((l) => occasionsDuLook(l, valise.situations).includes(o));
    // Une occasion déjà complétée par une suggestion de capsule de la valise n'est plus à compléter.
    return siens.length > 0 && siens.every((l) => l.elargie) && !siens.some((l) => l.ids.some((id) => suggestions.has(id)));
  });
  const occasionsAManque = [...occasionsSansLook, ...occasionsElargies];
  const index = Math.min(indexLook, Math.max(0, looks.length - 1));
  /** Pièces ajoutées au dressing depuis le calcul de la valise. */
  const nouvelles = valise.dressingIds ? dressing.filter((i) => !valise.dressingIds!.includes(i.id)).length : 0;
  /** Ce qui manque au dressing pour les occasions restées sans look — le moteur le dit, sur la capsule. */
  const cleSansLook = occasionsAManque.join(",");
  const manques = useMemo(
    () =>
      categoriesPourCompleter(
        // Le dressing ET les suggestions déjà dans la valise : une pièce de capsule déjà retenue n'est pas proposée une seconde fois.
        base,
        capsule,
        valise.situations,
        valise.situations.map((_, i) => i).filter((i) => cleSansLook.split(",").includes(valise.situations[i].occasion)),
        generer
      ),
    [base, capsule, valise.situations, cleSansLook, generer]
  );
  const peuDeLooks = looks.length > 0 && looks.length < nbJours;
  const numero = (i: number) => String(i + 1).padStart(2, "0");

  /**
   * LA MÉTÉO AFFICHÉE EST CELLE D'AUJOURD'HUI, pas celle du calcul (04/10/2026, « sois juste sur la météo ») : la
   * prévision de l'application (fetchPrevisionByCity, comme Planifier et la création de la valise) est redemandée à
   * l'ouverture, pour les jours qui ne sont pas passés et dans son horizon. `valise.meteos` reste ce que le moteur a
   * reçu ; il ne sert plus à dire « prévu ».
   */
  const aujourdhui = jourLocal();
  const joursAVenir = valise.meteos.map((m) => m.jour).filter((j) => j >= aujourdhui);
  /**
   * UN ROAD TRIP : CHAQUE VILLE, SA PRÉVISION (05/12/2026, signalé : Praia puis São Vicente, seule Praia était lue — et deux tenues de
   * São Vicente étaient dites contraires à la météo de Praia). Chaque jour à venir lit la prévision de SA ville (etapesSejour.ts) ;
   * jamais l'itinéraire entier, qui n'est pas un lieu. Une ville dont le premier jour dépasse l'horizon n'est pas demandée.
   */
  const villesPrevision = [...new Set(joursAVenir.map((j) => destinationDuJour(valise, j)))].filter((v) => {
    const premier = joursAVenir.find((j) => destinationDuJour(valise, j) === v);
    return premier != null && joursEntre(aujourdhui, premier) <= HORIZON_PREVISION_JOURS;
  });
  const cleVilles = villesPrevision.join("|");
  const [previsionsVives, setPrevisionsVives] = useState<Record<string, Prevision | null>>({});
  useEffect(() => {
    let annule = false;
    for (const v of villesPrevision)
      void previsionGardee(v)
        .catch(() => null)
        .then((p) => !annule && setPrevisionsVives((s) => ({ ...s, [v]: p })));
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleVilles]);
  /** Les jours du séjour que la prévision du moment couvre — vide tant qu'elle n'est pas arrivée, ou si elle manque. */
  // Chaque ville sur ses seuls jours : la prévision de Lisbonne ne dit rien des jours à Porto.
  const meteosPrevues = villesPrevision
    .flatMap((v) => (v in previsionsVives ? meteosPrevuesDuSejour(previsionsVives[v], joursAVenir.filter((j) => destinationDuJour(valise, j) === v)) : []))
    .sort((x, y) => x.jour.localeCompare(y.jour));
  const amplitude = amplitudePrevue(meteosPrevues);
  // Les tenues qu'aucun jour prévu ne permet de porter (30/11/2026, meteoDuLook.ts) : seulement sur la prévision, jamais sur l'habituel.
  // Un calcul léger (quelques looks, quelques jours) : sans mémo.
  const joursPrevus = meteosPrevues.filter((m) => m.prevue);
  const looksContreLaMeteo = joursPrevus.length
    ? looks.filter((l) => {
        const p = l.ids.map((id) => pieces.find((i) => i.id === id)).filter((i): i is Item => !!i);
        return joursPrevus.every((m) => lookContreLaMeteo(p, m));
      })
    : [];
  const previsionAttendue = villesPrevision.some((v) => !(v in previsionsVives));
  /** Un écran étroit (moins de 360 px) : « Indispensables » y devient « Essentiels », le même onglet. */
  const etroit = typeof window !== "undefined" && window.innerWidth < 360;
  const rangeeOnglets = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const actif = rangeeOnglets.current?.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
    actif?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [onglet]);
  // Hors de l'horizon de prévision (dates passées ou lointaines, 31/10/2026) : les températures habituelles du lieu que le calcul a
  // reçues, dites comme telles — jamais « prévus ». Une valise composée sans climatologie (repli sur la météo d'aujourd'hui) n'en a pas.
  const habituelles = amplitudeHabituelle(valise.meteos);

  // Les looks de chaque pièce de remplacement sont comptés par le moteur à
  // l'ouverture de la feuille — pas avant, c'est le calcul le plus coûteux.
  const idRemplacee = feuille?.type === "remplacer" ? feuille.id : null;
  const alts = useMemo(
    () => (idRemplacee != null ? alternatives(idRemplacee, valise.pieceIds, base, valise.situations, generer, 6, capaciteUtile) : []),
    [idRemplacee, valise.pieceIds, valise.situations, base, generer, capaciteUtile]
  );

  // « Alléger » : les pièces cochées ; « Ajouter une tenue » : la proposition du moteur pour la situation choisie (calculée au
  // choix, pas à l'ouverture — c'est un calcul du moteur) ; « Check-list » : les pièces cochées, gardées sur l'appareil.
  const [retirees, setRetirees] = useState<number[]>([]);
  const [proposition, setProposition] = useState<{ situation: number; tenue: TenueProposee | null; proposees: number[][] } | null>(null);
  /** La check-list : les pièces préparées, gardées AVEC la valise ; seules celles qui sont encore dans la valise comptent. */
  const piecesCochees = (valise.cochees ?? lireChecklistHeritee(valise.id)).filter((id) => valise.pieceIds.includes(id));
  const cocher = cocherPiece;
  const [tailleOuverte, setTailleOuverte] = useState(false);
  const affairesCochees = cocheesValides(affaires, valise.affaires);
  const affairesCachees = affairesMasquees(contexteAffaires, valise.affaires);
  /** Les articles de la checklist : pièces et affaires (checklistValise.ts), lus séparément ci-dessous. */
  const articles = articlesChecklist(pieces, piecesCochees, affaires, affairesCochees);
  /**
   * VÊTEMENTS ET INDISPENSABLES À PART (30/10/2026, brief « Refonte de l'écran Ma valise ») : les vêtements se cochent dans l'onglet
   * Vêtements, les affaires de voyage dans l'onglet Indispensables. Depuis le 04/11/2026 (demandé : « la checklist doit compter les
   * suggestions, avec un label Capsule »), les suggestions de la capsule en font partie : elles partent dans la valise comme le reste,
   * et se cochent de même. Mêmes données qu'avant (cochees, affaires.cochees) : rien de nouveau n'est gardé.
   */
  const progressionVetements = progressionChecklist(articles.filter((a) => a.piece));
  const articlesAffaires = articles.filter((a) => a.affaire);
  const progressionAffaires = progressionChecklist(articlesAffaires);
  const [filtreChecklist, setFiltreChecklist] = useState<FiltreChecklist>("tout");
  /** Les sections repliées : gardées le temps de l'écran (on passe d'un onglet à l'autre sans les rouvrir). */
  const [repliees, setRepliees] = useState<SectionChecklist[]>([]);
  /**
   * RETIRER UNE PIÈCE DIT CE QUE DEVIENNENT LES LOOKS (19/10/2026, refonte) : la valise recompose déjà ses looks avec les pièces
   * restantes (avecPieces → looksDeLaValise) ; l'écran le dit, avec le nombre avant et après — jamais un look incomplet en silence.
   */
  const [retrait, setRetrait] = useState<{ nb: number; looksAvant: number } | null>(null);
  const [retraitDit, setRetraitDit] = useState<string | null>(null);
  const retirerEtDire = (ids: number[]) => {
    setRetrait({ nb: ids.length, looksAvant: looks.length });
    retirer(ids);
  };
  /** Une pièce que des tenues portent n'est pas retirée en silence (30/10/2026) : la feuille dit lesquelles et propose de la remplacer. */
  const demanderRetrait = (id: number) => ((parPiece.get(id) ?? 0) > 0 ? setFeuille({ type: "retirer", id }) : retirerEtDire([id]));
  const nbLooks = looks.length;
  useEffect(() => {
    if (!retrait) return;
    const { nb, looksAvant } = retrait;
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setRetrait(null);
    setRetraitDit(
      `${nb > 1 ? `${nb} pièces retirées` : "Pièce retirée"} · ${looksAvant === nbLooks ? `${nbLooks} ${nbLooks > 1 ? "tenues" : "tenue"}, inchangées` : `tenues recomposées : ${looksAvant} → ${nbLooks}`}.`
    );
    // Seul le changement de la valise déclenche le message (le nombre de looks recalculé après le retrait).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valise.pieceIds.join(",")]);
  const [nouvelleAffaire, setNouvelleAffaire] = useState("");
  const [voirMasquees, setVoirMasquees] = useState(false);
  const basculer = (liste: string[] | undefined, id: string) => ((liste ?? []).includes(id) ? (liste ?? []).filter((x) => x !== id) : [...(liste ?? []), id]);
  const ajouterAffaire = () => {
    const libelle = libelleAjoutValide(nouvelleAffaire, affaires);
    if (!libelle) return;
    majAffaires((e) => ({ ...e, ajoutees: [...(e.ajoutees ?? []), { id: `perso-${Date.now().toString(36)}`, libelle }] }));
    setNouvelleAffaire("");
  };
  const masquerAffaire = (id: string) =>
    majAffaires((e) =>
      id.startsWith("perso-")
        ? { ...e, ajoutees: (e.ajoutees ?? []).filter((a) => a.id !== id), cochees: (e.cochees ?? []).filter((x) => x !== id) }
        : { ...e, masquees: [...(e.masquees ?? []), id], cochees: (e.cochees ?? []).filter((x) => x !== id) }
    );
  /**
   * RETIRER UN ARTICLE DE LA CHECKLIST, AVEC « ANNULER » (20/10/2026) : la croix masque une affaire proposée (réaffichable plus bas) ou
   * supprime une affaire ajoutée à la main — définitif. Le geste reste celui d'avant ; un « Annuler » de quelques secondes rattrape
   * un toucher malheureux, dans les deux cas.
   */
  const [annulation, setAnnulation] = useState<{ libelle: string; avant: EtatAffaires } | null>(null);
  const retirerDeLaChecklist = (a: { id: string; libelle: string }) => {
    setAnnulation({ libelle: a.libelle, avant: valise.affaires ?? {} });
    masquerAffaire(a.id);
  };
  useEffect(() => {
    if (!annulation) return;
    const t = setTimeout(() => setAnnulation(null), 6000);
    return () => clearTimeout(t);
  }, [annulation]);
  const noteLiquides = noteCabine(valise.bagage);
  const [retourTaille, setRetourTaille] = useState<string | null>(null);
  // « Autre tenue » : jamais une tenue déjà proposée ici, une autre base d'abord (23/12/2026) ; plus rien de nouveau, elle reste et on le dit.
  // La première tenue d'une occasion est libre ; « Autre tenue » décompte, comme partout (24/12/2026). Revenir à une occasion déjà ouverte
  // rend la tenue qu'on y avait laissée : changer d'occasion ne contourne pas la limite.
  const quota = useQuotaTenues();
  const laissees = useRef(new Map<number, { tenue: TenueProposee | null; proposees: number[][] }>());
  const poserProposition = (situation: number, tenue: TenueProposee | null, proposees: number[][]) => {
    const p = { tenue, proposees: tenue ? [...proposees, tenue.ids] : proposees };
    laissees.current.set(situation, p);
    setProposition({ situation, ...p });
  };
  const chercher = (situation: number, proposees: number[][]) =>
    nouvelleTenue(valise.situations[situation], valise.pieceIds, base, valise.looks, generer, 12, proposees);
  const proposer = (situation: number) => {
    const laissee = laissees.current.get(situation);
    if (laissee) {
      // Les pièces à ajouter se relisent sur la valise telle qu'elle est maintenant.
      const tenue = laissee.tenue && { ...laissee.tenue, ajouts: laissee.tenue.ids.filter((id) => !valise.pieceIds.includes(id)) };
      return setProposition({ situation, tenue, proposees: laissee.proposees });
    }
    poserProposition(situation, chercher(situation, []), []);
  };
  const autreProposition = () => {
    if (!proposition) return;
    const { situation, proposees } = proposition;
    const tenue = chercher(situation, proposees);
    if (!tenue) return afficherToast("Pas d'autre tenue avec les pièces de ton dressing pour cette occasion.");
    void quota.demander(() => poserProposition(situation, tenue, proposees));
  };
  /** Une situation, dite comme le programme : ses occasions (« Plage · Piscine »), à défaut l'occasion de Capsela. */
  const libelleSituation = (i: number) => {
    const s = valise.situations[i];
    const noms = (s.sousIds ?? []).flatMap((id) => elementProgramme(id)?.libelle ?? []);
    return noms.length ? noms.join(" · ") : occasionShortLabel(s.occasion);
  };

  // Les vêtements d'abord, les accessoires ensuite : les miniatures montrent les pièces principales (07/11/2026, dansLOrdreDuLook).
  const piecesDuLook = (l: LookValise) => dansLOrdreDuLook(l.ids.map(pieceDe).filter((i): i is Item => !!i));
  /*
   * LE LOOK D'UN JOUR ET SA COUCHE EXTÉRIEURE (04/11/2026, arbitrage A ; coucheExterieure.ts). La température est celle des jours que
   * le look habille : la prévision quand elle les couvre, sinon les températures habituelles du lieu (climatologie de la valise) —
   * la plus fraîche, puisque le manteau doit couvrir le jour le plus froid. Sous le seuil du moteur, le manteau se montre à part ;
   * il reste dans la valise (pièces, checklist, poids), seul l'affichage du look change. Sans météo réelle, rien n'est séparé.
   */
  const exterieurDuLook = (lk: LookValise) => {
    const jours = new Set(lk.situations.flatMap((i) => valise.situations[i]?.jours ?? []));
    const prevue = amplitudePrevue(meteosPrevues.filter((m) => jours.has(m.jour)));
    const habituelle = prevue ? null : amplitudeHabituelle(valise.meteos.filter((m) => jours.has(m.jour)));
    const temperature = prevue?.min ?? habituelle?.min ?? null;
    return {
      ...separerCoucheExterieure(piecesDuLook(lk), temperature),
      temperature,
      quand: prevue ? "prévus" : "habituels à ces dates",
    };
  };
  const ouvrirPiece = (id: number) => setVue({ nom: "piece", id, depuis: vue });

  const feuilles = (
    <>
      {/* AJUSTER MA VALISE (refonte du 19/10/2026) : les mêmes actions qu'avant, regroupées par intention — mes tenues, ma sélection, mon
          départ — et la suppression à part, en bas, toujours derrière sa confirmation. Aucune action nouvelle, aucun sous-menu. */}
      <BottomSheet title="Ajuster ma valise" open={feuille?.type === "ajuster"} onClose={() => setFeuille(null)}>
        {(
          [
            ["Mes tenues", [[G_CINTRE, "Ajouter une tenue", "Compléter le programme du séjour.", () => setFeuille({ type: "tenue" })]]],
            [
              "Ma sélection",
              [
                [G_ETINCELLE, "Optimiser ma valise", "Voir les pièces qu'on peut retirer, avant de le faire.", () => setFeuille({ type: "alleger" })],
                [G_PLUS, "Ajouter une pièce", "Depuis ton dressing ; les tenues sont recomposées avec elle.", () => setFeuille({ type: "ajouter" })],
                [G_ECHANGE, "Gérer les pièces", "Retirer ou remplacer une pièce de la sélection.", () => (setOnglet("pieces"), setVue({ nom: "resultat" }))],
              ],
            ],
            [
              "Mon départ",
              [
                [G_COCHE(18), "Préparer ma valise", "Cocher les articles au fur et à mesure.", () => (setOnglet("checklist"), setVue({ nom: "resultat" }))],
                [G_CALENDRIER, "Modifier mon séjour", "Destination, dates, valise ou programme.", modifier],
              ],
            ],
          ] as const
        ).map(([groupe, actions], gi) => (
          <section key={groupe} className={gi ? "mt-4" : ""}>
            <h3 className="t-surtitre text-terracotta">{groupe}</h3>
            <div className="flex flex-col gap-2 mt-2">
              {actions.map(([glyphe, titre, sous, f]) => (
                <button
                  key={titre}
                  onClick={() => {
                    setFeuille(null);
                    f();
                  }}
                  className="flex items-center gap-3 text-left bg-card border border-border rounded-tuile px-[14px] py-[9px] cursor-pointer"
                  style={{ minHeight: 56 }}
                >
                  <span className="w-[22px] flex justify-center flex-shrink-0 text-terracotta">{glyphe}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13px] text-ink leading-[1.3]">{titre}</span>
                    <span className="block text-[12px] text-muted-3 leading-[1.35] mt-[1px]">{sous}</span>
                  </span>
                  <span aria-hidden="true" className="text-placeholder flex-shrink-0">{chevron("d")}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
        {/* Supprimer : séparée des actions courantes ; une confirmation explicite suit (feuille « Supprimer cette valise ? »). */}
        <div className="border-t border-divider mt-5 pt-2">
          <button
            onClick={() => setFeuille({ type: "supprimer" })}
            className="w-full inline-flex items-center justify-center gap-[8px] text-[13px] text-rust cursor-pointer"
            style={{ minHeight: 48 }}
          >
            {G_POUBELLE} Supprimer cette valise
          </button>
        </div>
      </BottomSheet>

      <BottomSheet title="Supprimer cette valise ?" open={feuille?.type === "supprimer"} onClose={() => setFeuille(null)}>
        <div className="text-[13px] text-muted-3 leading-[1.5]">
          <span className="block text-ink">
            {valise.destination} · {libellePeriode(valise.depart, valise.retour)}
          </span>
          Elle disparaît de « Mes planifications ». Tes pièces restent dans ton dressing.
        </div>
        <div className="flex gap-2 mt-5">
          <Button variante="secondaire" pleine={false} className="flex-1 bg-card" onClick={() => setFeuille(null)}>
            Garder
          </Button>
          <Button variante="principal" pleine={false} className="flex-1"
            onClick={() => {
              setFeuille(null);
              supprimer();
            }}
          >
            Supprimer
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet title="Ajouter une pièce" open={feuille?.type === "ajouter"} onClose={() => setFeuille(null)}>
        {GROUPES_VALISE.map(([titre, cats]) => {
          const dispo = dressing.filter((p) => cats.includes(p.cat) && !ids.includes(p.id));
          if (!dispo.length) return null;
          return (
            <section key={titre} className="mb-4">
              <h3 className="t-surtitre text-muted">{titre}</h3>
              <div className="flex flex-col gap-2 mt-2">
                {dispo.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      ajouter(p.id);
                      setFeuille(null);
                    }}
                    aria-label={`Ajouter ${p.name} à la valise`}
                    className="flex items-center gap-3 text-left bg-card border border-border rounded-tuile p-[7px] cursor-pointer"
                  >
                    <Vignette it={p} taille={40} />
                    <span className="flex-1 min-w-0 text-[13px] text-ink truncate">{p.name}</span>
                    <span className="text-terracotta px-2">{G_PLUS}</span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
        {dressing.every((p) => ids.includes(p.id)) && <div className="text-[13px] text-muted">Toutes les pièces de ton dressing sont déjà dans la valise.</div>}
      </BottomSheet>

      <BottomSheet title="Ton bagage" open={tailleOuverte} onClose={() => setTailleOuverte(false)}>
        <div className="text-[12px] text-muted leading-[1.45] mb-3">
          Ta sélection est conservée : aucune pièce n&apos;est retirée sans toi. Si la nouvelle valise est plus petite, Capsela te propose d&apos;alléger.
        </div>
        <div role="radiogroup" aria-label="Taille de la valise" className="flex flex-col gap-2">
          {/* Les trois formats ; la S d'une valise ancienne reste affichée tant qu'elle est la sienne. */}
          {[...(valise.bagage === "S" ? [{ taille: "S" as TailleBagage, nom: "Bagage cabine souple", dimensions: "Ancien format", usage: "" }] : []), ...FORMATS_BAGAGE].map(({ taille: t, nom, dimensions }) => {
            const on = valise.bagage === t;
            return (
              <button
                key={t}
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setTailleOuverte(false);
                  if (on) return;
                  changerBagage(t);
                  const place = volume - capaciteDe(t);
                  setRetourTaille(
                    place > 0
                      ? `${NomBagage(t)} : ta sélection ne tient plus (environ ${Math.max(1, Math.ceil(place / UNITES_MOYENNES_PAR_PIECE))} ${place / UNITES_MOYENNES_PAR_PIECE > 1 ? "pièces" : "pièce"} de trop). Elle est conservée telle quelle.`
                      : capaciteDe(t) > capacite
                        ? `${NomBagage(t)} : ta sélection est conservée. Il reste de la place : « Recomposer ma valise » en profiterait.`
                        : `${NomBagage(t)} : ta sélection est conservée et tient dedans.`
                  );
                }}
                className={"flex items-center gap-3 text-left rounded-tuile border px-[14px] cursor-pointer " + (on ? "bg-warm-bg border-terracotta" : "bg-card border-border")}
                style={{ minHeight: 56 }}
              >
                <span className={"flex-shrink-0 w-[40px] flex justify-center " + (on ? "text-terracotta" : "text-muted-3")}>
                  <VisuelBagage taille={t} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className={"block text-[13px] font-semibold " + (on ? "text-terracotta" : "text-ink")}>{nom}</span>
                  <span className="block text-[11px] text-muted">{dimensions}</span>
                </span>
                {on && <Coche />}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* RETIRER UNE PIÈCE QUE DES TENUES PORTENT (30/10/2026) : les tenues touchées sont nommées, d'après le planning ; on peut la remplacer
          plutôt que la retirer. Rien n'est supprimé avant le choix. */}
      <BottomSheet title={feuille?.type === "retirer" ? `Retirer ${pieceDe(feuille.id)?.name ?? "la pièce"} ?` : "Retirer"} open={feuille?.type === "retirer"} onClose={() => setFeuille(null)}>
        {feuille?.type === "retirer" &&
          (() => {
            const id = feuille.id;
            const n = parPiece.get(id) ?? 0;
            const touches = creneauxDeLaPiece(planningDeLaValise(valise, joursDuSejour(valise.depart, valise.retour), looks, pieces), looks, id);
            return (
              <>
                <div className="text-[13px] text-ink leading-[1.5]">
                  Elle sert dans {n} {n > 1 ? "tenues" : "tenue"} de ta valise.{touches.length ? " Au programme :" : ""}
                </div>
                {touches.length > 0 && (
                  <ul className="mt-2 flex flex-col gap-[4px]">
                    {touches.slice(0, 6).map((c) => (
                      <li key={c.jour + c.creneau + c.sousId} className="text-[12px] text-ink-soft">
                        {dateCourte(c.jour)} · {libelleCreneau(c)}
                      </li>
                    ))}
                    {touches.length > 6 && <li className="text-[12px] text-muted">et {touches.length - 6} de plus</li>}
                  </ul>
                )}
                <div className="text-[12px] text-muted leading-[1.5] mt-3">Sans elle, Capsela recompose ces tenues avec le reste de ta valise. Tu peux aussi la remplacer par une autre pièce de ton dressing.</div>
                <Button variante="principal" className="mt-4" onClick={() => setFeuille({ type: "remplacer", id })}>
                  La remplacer
                </Button>
                <Button
                  variante="secondaire"
                  className="mt-2 bg-card"
                  onClick={() => {
                    setFeuille(null);
                    retirerEtDire([id]);
                  }}
                >
                  La retirer quand même
                </Button>
                <button onClick={() => setFeuille(null)} className="mt-[10px] w-full text-center text-[13px] text-muted py-[10px] cursor-pointer">
                  Annuler
                </button>
              </>
            );
          })()}
      </BottomSheet>

      <BottomSheet title={idRemplacee != null ? `Remplacer ${pieceDe(idRemplacee)?.name ?? "la pièce"}` : "Remplacer"} open={idRemplacee != null} onClose={() => setFeuille(null)}>
        {alts.length === 0 ? (
          <EmptyState>Aucune autre pièce de cette famille dans ton dressing.</EmptyState>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="text-[12px] text-muted leading-[1.45] mb-1">Avec chacune, la valise compterait ce nombre de tenues (aujourd&apos;hui : {looks.length}).</div>
            {alts.map(({ item, looks: n, tient }) => (
              <button
                key={item.id}
                disabled={!tient}
                onClick={() => {
                  if (idRemplacee != null) remplacer(idRemplacee, item.id);
                  setFeuille(null);
                  if (vue.nom === "piece") setVue(vue.depuis);
                }}
                className="flex items-center gap-3 text-left bg-card border border-border rounded-tuile p-[7px] cursor-pointer disabled:cursor-default disabled:opacity-60"
              >
                <Vignette it={item} taille={40} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] text-ink truncate">{item.name}</span>
                  <span className={"block text-[11px] " + (n ? "text-terracotta" : "text-muted")}>
                    {n} {n > 1 ? "tenues" : "tenue"}
                  </span>
                  {!tient && <span className="block text-[11px] text-muted">Prendrait trop de place dans ton {nomBagage(valise.bagage)}</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </BottomSheet>

      {/* ALLÉGER MA VALISE : on voit l'avant et l'après AVANT de retirer. Les pièces proposées sont celles qui n'atteignent pas
          le seuil de polyvalence (SEUIL_POLYVALENTE) ; l'aperçu compte les looks conservés (un plancher : à l'enregistrement
          le moteur recompose avec les pièces restantes). */}
      <BottomSheet title="Optimiser ma valise" open={feuille?.type === "alleger"} onClose={() => (setFeuille(null), setRetirees([]))}>
        {(() => {
          const candidates = piecesAllegeables(pieces, looks);
          if (!candidates.length) return <EmptyState>Chaque pièce de ta valise revient dans au moins {SEUIL_POLYVALENTE} looks : rien à retirer sans perdre de variété.</EmptyState>;
          const a = apercuAllegement(ids, looks, valise.situations, retirees);
          return (
            <>
              <div className="text-[12px] text-muted leading-[1.45] mb-3">Choisis les pièces à retirer : tu vois ce que ta valise garde avant de valider.</div>
              <div className="flex flex-col gap-2">
                {candidates.map((c) => {
                  const p = pieceDe(c.id);
                  if (!p) return null;
                  const coche = retirees.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setRetirees(coche ? retirees.filter((x) => x !== c.id) : [...retirees, c.id])}
                      aria-pressed={coche}
                      className={"flex items-center gap-3 text-left bg-card border rounded-tuile p-[7px] cursor-pointer " + (coche ? "border-terracotta-deep" : "border-border")}
                    >
                      <Vignette it={p} taille={40} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] text-ink truncate">{p.name}</span>
                        <span className="block text-[11px] text-muted">
                          {LIBELLE_RAISON[c.raison]}
                          {c.looks > 0 ? ` · ${c.looks} ${c.looks > 1 ? "tenues" : "tenue"}` : ""}
                        </span>
                      </span>
                      <span aria-hidden="true" className={"w-[22px] h-[22px] rounded-full flex items-center justify-center flex-shrink-0 mr-2 " + (coche ? "bg-terracotta-deep text-cream" : "border border-border text-transparent")}>
                        {G_COCHE(12, "currentColor")}
                      </span>
                    </button>
                  );
                })}
              </div>
              <Card rayon="tuile" className="mt-4 p-[14px]">
                <div className="t-label text-muted">Avant → après</div>
                {(
                  [
                    ["Pièces", a.piecesAvant, a.piecesApres],
                    ["Tenues conservées", a.looksAvant, a.looksApres],
                  ] as const
                ).map(([libelle, avant, apres]) => (
                  <div key={libelle} className="flex items-baseline justify-between mt-2">
                    <span className="text-[13px] text-ink">{libelle}</span>
                    <span className="text-[13px] text-ink">
                      {avant} → <span className="t-titre-carte">{apres}</span>
                    </span>
                  </div>
                ))}
                {a.occasionsPerdues.length > 0 && (
                  <div className="text-[12px] text-terracotta leading-[1.45] mt-3">
                    Plus aucun look pour : {a.occasionsPerdues.map((o) => occasionShortLabel(o)).join(", ")}.
                  </div>
                )}
                <div className="text-[11px] text-muted leading-[1.45] mt-3">Une fois retirées, Capsela recompose les tenues avec les pièces restantes : tu peux en retrouver davantage.</div>
              </Card>
              <Button
                variante="principal"
                className="mt-4"
                disabled={!retirees.length}
                onClick={() => {
                  retirerEtDire(retirees);
                  setRetirees([]);
                  setFeuille(null);
                }}
              >
                {retirees.length ? `Retirer ${retirees.length} ${retirees.length > 1 ? "pièces" : "pièce"}` : "Choisis une pièce"}
              </Button>
            </>
          );
        })()}
      </BottomSheet>

      {/* AJOUTER UNE TENUE : pour une occasion du séjour, une tenue de plus — d'abord avec la valise, sinon avec le reste du
          dressing, et la sheet dit alors quelles pièces s'ajoutent. Le moteur compose ; rien n'est inventé. */}
      <BottomSheet title="Ajouter une tenue" open={feuille?.type === "tenue"} onClose={() => (setFeuille(null), setProposition(null))}>
        {valise.situations.length === 0 ? (
          <EmptyState>Aucune occasion à couvrir pour cette valise.</EmptyState>
        ) : (
          <>
            <div className="text-[12px] text-muted leading-[1.45] mb-3">Pour quelle occasion ?</div>
            <div className="flex flex-wrap gap-2">
              {valise.situations.map((_, i) => {
                const nb = looks.filter((l) => l.situations.includes(i)).length;
                const actif = proposition?.situation === i;
                return (
                  <button
                    key={i}
                    onClick={() => proposer(i)}
                    aria-pressed={actif}
                    className={"rounded-full border px-[14px] text-[12px] cursor-pointer " + (actif ? "bg-terracotta-deep text-cream border-terracotta-deep" : "bg-card text-ink border-border")}
                    style={{ minHeight: 44 }}
                  >
                    {libelleSituation(i)} · {nb} {nb > 1 ? "tenues" : "tenue"}
                  </button>
                );
              })}
            </div>
            {proposition &&
              (proposition.tenue ? (
                (() => {
                  const t = proposition.tenue;
                  const piecesT = dansLOrdreDuLook(t.ids.map((id) => base.find((x) => x.id === id)).filter((x): x is Item => !!x));
                  const idsTotal = new Set([...valise.pieceIds, ...t.ids]);
                  const total = volumeDe(base.filter((x) => idsTotal.has(x.id))) - porteAuTrajet;
                  return (
                    <Card rayon="tuile" className="mt-4 p-[14px]">
                      <div className="flex gap-[3px]">
                        {piecesT.slice(0, 5).map((x) => (
                          <Vignette key={x.id} it={x} taille={44} />
                        ))}
                      </div>
                      <div className="text-[13px] text-ink leading-[1.35] mt-3">{resumeLook(piecesT)}</div>
                      <div className="text-[12px] text-muted-3 leading-[1.45] mt-[6px]">
                        {t.ajouts.length
                          ? `Elle demande ${t.ajouts.length} ${t.ajouts.length > 1 ? "pièces" : "pièce"} de ton dressing : ${t.ajouts.map((id) => base.find((x) => x.id === id)?.name ?? "").join(", ")}.`
                          : "Elle se fait avec les pièces de ta valise."}
                      </div>
                      {total > capacite && (
                        <div className="text-[12px] text-terracotta leading-[1.45] mt-[6px]">
                          Ta valise dépasserait la place de ton {nomBagage(valise.bagage)}.
                        </div>
                      )}
                      <div className="flex gap-2 mt-4">
                        <Button variante="secondaire" pleine={false} className="flex-1 bg-card" disabled={quota.tirageEnCours} onClick={autreProposition}>
                          Autre tenue
                        </Button>
                        <Button
                          variante="principal"
                          pleine={false}
                          className="flex-1"
                          onClick={() => {
                            ajouterTenue(t, proposition.situation);
                            // La valise a changé : les tenues laissées de côté ne valent plus.
                            laissees.current.clear();
                            setProposition(null);
                            setFeuille(null);
                          }}
                        >
                          Ajouter
                        </Button>
                      </div>
                    </Card>
                  );
                })()
              ) : (
                <div className="mt-4">
                  <EmptyState>Aucune autre tenue possible pour cette occasion avec ton dressing.</EmptyState>
                </div>
              ))}
          </>
        )}
      </BottomSheet>
      {/* La limite d'« Autre tenue » : la même feuille partout, par-dessus celle-ci (QuotaTenues). */}
      {quota.feuille}

    </>
  );

  // ── DÉTAIL D'UNE PIÈCE ──
  if (vue.nom === "piece") {
    const p = pieceDe(vue.id);
    if (!p) return feuilles;
    const img = resolveItemImage(p);
    const sesLooks = looks.map((l, i) => ({ l, i })).filter(({ l }) => l.ids.includes(p.id));
    const occ = occasionsDeLaPiece(p.id, looks, valise.situations);
    return (
      <>
        <Surtitre>Détail d&apos;une pièce</Surtitre>
        <div className="flex gap-[14px] mt-3">
          <div
            className="flex-shrink-0 rounded-carte overflow-hidden"
            style={{ width: "42%", aspectRatio: "4 / 5", ...(img.url ? { background: "var(--color-photo-bg)", padding: img.kind === "photo" ? 0 : 8 } : { background: p.hex }) }}
          >
            {img.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img.url} alt={p.name} className={"w-full h-full " + (img.kind === "photo" ? "object-cover" : "object-contain")} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="t-titre-section text-ink" style={{ textWrap: "balance" }}>
              {p.name}
            </div>
            <div className="text-[12px] text-terracotta mt-[6px]">
              {sesLooks.length ? `Dans ${sesLooks.length} ${sesLooks.length > 1 ? "tenues" : "tenue"}` : "Dans aucune tenue de la valise"}
            </div>
            {sesLooks.length > 0 && (
              <div className="grid grid-cols-3 gap-[6px] mt-3">
                {sesLooks.slice(0, 3).map(({ l, i }) => (
                  <button
                    key={l.ids.join(",")}
                    onClick={() => setVue({ nom: "look", index: i })}
                    aria-label={`Voir la tenue ${numero(i)}`}
                    className="rounded-champ bg-warm-bg p-[3px] cursor-pointer grid grid-cols-2 gap-[2px] overflow-hidden"
                    style={{ height: 78 }}
                  >
                    {/* À cette taille, une composition ne se lit plus : un aperçu
                        de ses pièces, comme les rappels de tenues planifiées. */}
                    {piecesDuLook(l)
                      .slice(0, 4)
                      .map((it) => {
                        const im = resolveItemImage(it);
                        return im.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={it.id} src={im.url} alt="" loading="lazy" className="w-full h-full object-contain min-h-0" />
                        ) : (
                          <span key={it.id} className="block w-full h-full rounded-[3px]" style={{ background: it.hex }} />
                        );
                      })}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {occ.length > 0 && (
          <>
            <div className="text-[13px] text-ink mt-6">Occasions couvertes</div>
            <div className="flex flex-wrap gap-[6px] mt-2">
              {occ.map((o) => (
                <PuceOccasion key={o} occasion={o} />
              ))}
            </div>
          </>
        )}

        <div className="flex gap-2 mt-6">
          <button
            onClick={() => setFeuille({ type: "remplacer", id: p.id })}
            className="flex-1 rounded-full border border-border bg-card text-ink text-[12px] cursor-pointer inline-flex items-center justify-center gap-[6px]"
            style={{ minHeight: 44 }}
          >
            {G_ECHANGE} Remplacer
          </button>
          <button
            onClick={() => {
              retirerEtDire([p.id]);
              setVue(vue.depuis.nom === "look" ? { nom: "resultat" } : vue.depuis);
            }}
            className="flex-1 rounded-full border border-border bg-card text-ink text-[12px] cursor-pointer inline-flex items-center justify-center gap-[6px]"
            style={{ minHeight: 44 }}
          >
            {G_CROIX} Retirer de la valise
          </button>
        </div>
        {feuilles}
      </>
    );
  }

  // ── DÉTAIL D'UN LOOK ──
  if (vue.nom === "look") {
    const l = looks[vue.index];
    if (!l) return feuilles;
    const sep = exterieurDuLook(l);
    const items = sep.principal;
    const occ = occasionsDuLook(l, valise.situations);
    const cle = l.ids.join(",");
    const enregistre = enregistres.includes(cle);
    return (
      <>
        {/* LES MÊMES BLOCS QUE LE DÉTAIL D'UN LOOK (20/11/2026, demandé : « reprends les mêmes éléments que la page détaillée du look ») :
            le nombre de pièces et les occasions, la carte du look (planche, texte éditorial, couleurs), puis les lignes des pièces
            (DetailLook.tsx). Le titre qui énumérait les pièces est retiré : la liste dessous les nomme déjà. */}
        <Surtitre>
          Look {numero(vue.index)} · {looks.length} dans ta valise
        </Surtitre>
        <div className="mt-[10px] flex flex-wrap items-center gap-x-3 gap-y-2">
          {occ.map((o) => (
            <PuceOccasion key={o} occasion={o} />
          ))}
          <span className="text-[12px] text-muted-3">
            {items.length} {items.length === 1 ? "pièce" : "pièces"}
          </span>
        </div>
        {l.elargie && <div className="text-[11px] text-muted mt-2">Occasion élargie : ton dressing n&apos;a pas de pièce déclarée pour cette occasion.</div>}
        <CarteDuLook pieces={items} occasion={occ[0] ?? null} onPiece={(it) => ouvrirPiece(it.id)} className="mt-4" />
        {sep.exterieur && sep.temperature != null && (
          <div className="mt-3">
            <PourLExterieur piece={sep.exterieur} temperature={sep.temperature} quand={sep.quand} onClick={() => ouvrirPiece(sep.exterieur!.id)} />
          </div>
        )}
        <div className="flex items-center justify-between mt-3">
          <button
            onClick={() => setVue({ nom: "look", index: vue.index - 1 })}
            disabled={vue.index === 0}
            aria-label="Tenue précédente"
            className="w-[44px] h-[44px] flex items-center justify-center text-terracotta cursor-pointer disabled:opacity-30 disabled:cursor-default"
          >
            {chevron("g")}
          </button>
          <span className="text-[12px] text-muted">
            {vue.index + 1} / {looks.length}
          </span>
          <button
            onClick={() => setVue({ nom: "look", index: vue.index + 1 })}
            disabled={vue.index >= looks.length - 1}
            aria-label="Tenue suivante"
            className="w-[44px] h-[44px] flex items-center justify-center text-terracotta cursor-pointer disabled:opacity-30 disabled:cursor-default"
          >
            {chevron("d")}
          </button>
        </div>

        <h2 className="t-titre-carte text-ink mt-6 mb-3">Les pièces de la tenue</h2>
        <div className="flex flex-col gap-[10px]">
          {items.map((p) => {
            const n = parPiece.get(p.id) ?? 0;
            // « Suggestion » : une pièce de la capsule, à ajouter au dressing ; la ligne dit dans combien de tenues de la valise elle sert.
            return <LignePieceLook key={p.id} piece={p} suggeree={suggestions.has(p.id)} detail={`Dans ${n} ${n > 1 ? "tenues" : "tenue"} de la valise`} onClick={() => ouvrirPiece(p.id)} />;
          })}
        </div>
        {/* L'action réelle derrière le cœur de la maquette : enregistrer le look dans « Mes looks ». */}
        <Button
          variante={enregistre ? "secondaire" : "contour"}
          className="mt-7"
          onClick={() => {
            if (enregistre) return;
            enregistrerLook(l.ids, occ[0] ?? "quotidien");
            setEnregistres((e) => [...e, cle]);
          }}
          disabled={enregistre}
        >
          {enregistre ? "Enregistré dans mes looks" : "Enregistrer dans mes looks"}
        </Button>
        {feuilles}
      </>
    );
  }

  // ── RÉSULTAT « TA VALISE » ──

  // Rien à emporter : ni pièce du dressing, ni suggestion de la capsule — on le dit, avec l'action qui débloque. Un dressing vide ne
  // suffit plus (06/11/2026, signalé : une valise pour Bali, composée avec la capsule, affichait « Ton dressing est vide ») : depuis le
  // 05/11/2026, la capsule complète la valise jusqu'au besoin entier, même sans aucune pièce au dressing.
  if (!pieces.length) {
    return (
      <>
        <Surtitre>
          {valise.destination} · {libellePeriode(valise.depart, valise.retour)}
        </Surtitre>
        {/* Le bon message (20/11/2026, signalé : « Ton dressing est vide » sur une valise enregistrée dont les pièces venaient d'un catalogue
            pas encore chargé) : « Uniquement mon dressing » avec un dressing vide, c'est bien le dressing ; sinon, la valise a perdu ses
            pièces — on propose de la recomposer, avec le dressing et la capsule. */}
        {valise.uniquementDressing ? (
          <EmptyState forme="carte" className="mt-4" titre="Ton dressing est vide" action={{ libelle: "Ajouter une pièce →", onClick: ajouterAuDressing }}>
            La valise se prépare avec les pièces que tu possèdes. Ajoute-les à ton dressing, et Capsela choisira celles à emporter.
          </EmptyState>
        ) : (
          <EmptyState forme="carte" className="mt-4" titre="Ta valise est vide" action={{ libelle: "Recomposer ma valise →", onClick: () => recomposer() }}>
            Ses pièces ne sont plus disponibles. Recompose-la : Capsela choisira de nouveau les pièces à emporter, dans ton dressing et ta
            capsule.
          </EmptyState>
        )}
        <Pied gardeeOu={gardeeOu} ajuster={modifier} recommencer={recommencer} />
      </>
    );
  }

  const l = looks[index];
  const pluie = pluieAnnoncee(meteosPrevues);
  /** La température d'un look : seulement celle des jours PRÉVUS qu'il habille — jamais une météo de repli présentée comme une prévision. */
  const tempDuLook = (lk: LookValise) => {
    const jours = new Set(lk.situations.flatMap((i) => valise.situations[i]?.jours ?? []));
    return amplitudePrevue(meteosPrevues.filter((m) => jours.has(m.jour)));
  };
  /**
   * « PRÊTE » n'est dit que si elle l'est (04/10/2026, signalé : « prête » pour 1 pièce et 0 look, puis « on est partie
   * sur un nombre de pièces par type de valise ») : au moins un look pour chaque occasion demandée, ET la cible de pièces
   * du type de valise atteinte (cibleDePieces, 70 % de la capacité), sans dépasser la capacité. Sinon elle est à
   * compléter, et l'écran dit par quoi.
   */
  const cible = cibleDeVolume(valise.bagage);
  const manqueVolume = Math.max(0, cible - volume);
  /** Environ combien de pièces ordinaires combleraient ce volume — dit « environ », jamais comme un compte exact. */
  const manquePieces = manqueVolume > 0 ? Math.max(1, Math.ceil(manqueVolume / UNITES_MOYENNES_PAR_PIECE)) : 0;
  const prete = looks.length > 0 && occasionsAManque.length === 0 && manquePieces === 0 && !depasse;
  /** Le séjour est couvert : une valise prête, et de quoi varier sur la durée. C'est ce que dit le bloc de validation, rien de plus. */
  const sejourCouvert = prete && !peuDeLooks;
  const piecesRepetees = looks.length > 1 && pieces.some((p) => (parPiece.get(p.id) ?? 0) > 1);
  /** Les vêtements UNIQUES à emporter (par identifiant) et les suggestions à ajouter, à part (valiseVetements.ts). Les tenues ne bougent pas. */
  const { aEmporter, aAjouter } = vetementsDeLaValise(valise.pieceIds, looks, valise.suggestionIds, pieceDe);
  /** La checklist des vêtements (onglet Vêtements) : les pièces possédées ET les suggestions de la capsule, chacune dite « Capsule » (04/11/2026). */
  const famillesChecklist = vetementsParFamille([...aEmporter, ...aAjouter]);
  /** Toutes les pièces de la valise, quantités comprises : les possédées et les suggestions de capsule (07/11/2026). */
  const totalAEmporter = nombreDePieces([...aEmporter, ...aAjouter].map((v) => v.item), quantites);
  /** Les activités prévues, dites par leur sous-occasion, une fois chacune, sans le trajet. */
  const activitesPrevues = [...new Set((valise.programme ?? []).filter((p) => p.id !== "trajet").flatMap((p) => elementProgramme(p.id)?.libelle ?? []))];
  const aOptimiser = nouvelles === 0 && (occasionsAManque.length > 0 || peuDeLooks);
  /**
   * LES LOOKS JOUR PAR JOUR (phase B, 04/10/2026) : le programme réparti sur les jours, un look de la valise par créneau
   * (planningDuProgramme, pur et déterministe — recalculé ici, jamais stocké). Il n'existe que pour une valise préparée avec
   * un programme ET dont les situations portent leurs occasions ; sinon, les looks s'affichent en carrousel, comme avant.
   */
  const planningParJour = joursDuSejourValise
    .map((jour, i) => ({ jour, numero: i + 1, creneaux: planning.filter((c) => c.jour === jour) }))
    // Pendant un glisser (06/11/2026), les jours libres s'affichent aussi : on peut y déposer une activité.
    .filter((j) => j.creneaux.length > 0 || saisie != null);
  /**
   * LES CARTES DE TENUES DE L'APERÇU (30/10/2026) : le jour et l'occasion de chaque créneau qui a sa tenue, d'après le planning ; sans
   * planning (valise d'avant le jour par jour), une carte par tenue avec sa première occasion. Le visuel, ce sont les vraies pièces.
   */
  const cartesTenues: { cle: string; look: number; quand: string; quoi: string; filtre: string }[] = aPlanning
    ? planning.flatMap((c) =>
        c.look == null
          ? []
          : [
              {
                cle: c.jour + c.creneau + c.sousId + (c.choix ?? ""),
                look: c.look,
                // « Jour 2 · mer. 25 nov. » (07/11/2026, maquette de la refonte).
                quand: `Jour ${joursDuSejourValise.indexOf(c.jour) + 1} · ${dateCourte(c.jour)}`,
                quoi: c.evenement ? libelleCreneau(c) : c.creneau === "soir" ? `${c.libelle} · soir` : c.libelle,
                filtre: c.evenement ? "Événements" : c.libelle,
              },
            ]
      ).concat(
        // Les activités sans date (12/11/2026, demandé : « on affiche toutes les tenues par activité mais sans jour indiqué »).
        tenuesSansDate.flatMap((t) => (t.look == null ? [] : [{ cle: `activite-${t.choix}`, look: t.look, quand: "Sans date", quoi: t.libelle, filtre: t.libelle }]))
      )
    : looks.map((lk, i) => {
        const quoi = occasionsDuLook(lk, valise.situations).map((o) => occasionShortLabel(o))[0] ?? "";
        return { cle: `look-${i}`, look: i, quand: `Tenue ${i + 1}`, quoi, filtre: quoi };
      });
  /** Les sous-occasions des tenues, pour les filtrer (07/11/2026) : celles qui ont au moins une tenue, dans l'ordre du séjour. */
  const filtresTenues = [...new Set(cartesTenues.map((c) => c.filtre).filter(Boolean))];
  const filtreTenuesActif = filtresTenues.includes(filtreTenues) ? filtreTenues : "tous";
  /**
   * « À COMPLÉTER » (30/10/2026) : ce qui n'est pas dans le dressing. D'abord les suggestions de la capsule que des tenues portent déjà,
   * avec la tenue qui les demande ; puis ce que le moteur a repéré pour une occasion sans tenue ou élargie (l'ancien « Optimise ta
   * valise »). Jamais affiché vide, jamais ajouté sans toi : chaque pièce s'ajoute au dressing d'un geste.
   */
  /**
   * « UNIQUEMENT MON DRESSING » (04/11/2026, demandé : « le même principe que [la tenue planifiée] avec uniquement mon dressing »). Le
   * même réglage que le résultat de Planifier, avec un effet immédiat : la valise est recomposée sans la capsule, ou de nouveau avec elle.
   * Il n'est montré que s'il change quelque chose : une valise qui porte des suggestions, ou une valise déjà composée sans la capsule.
   */
  const seulDressing = valise.uniquementDressing === true;
  const reglageDressingSeul =
    seulDressing || (valise.suggestionIds?.length ?? 0) > 0 ? (
      <LigneInterrupteur titre="Uniquement mon dressing" texte="Sans compléter avec des pièces de ta capsule." actif={seulDressing} onClick={() => recomposer(!seulDressing)} className="mt-5" />
    ) : null;
  /*
   * « À COMPLÉTER » TIENT SUR UNE LIGNE (20/11/2026, demandé : « quelle est la pertinence de la strate à compléter ? Elle ne fait
   * qu'alourdir le parcours » ; arbitré : une ligne « Voir »). Les pièces à ajouter au dressing sont déjà marquées « Suggestion » dans
   * « À emporter » : la page n'en garde qu'un résumé, et « Voir » ouvre la même liste (avec « À mon dressing » et l'alerte
   * « Nécessaire » d'une occasion sans look) dans une feuille.
   */
  const contenuACompleter = (
    <>
        {aAjouter.length > 0 && (
          <div className="flex flex-col gap-2 mt-3">
            {aAjouter.map(({ item: p, tenues }) => {
              const pour = creneauxDeLaPiece(planning, looks, p.id)[0];
              const raison = pour
                ? `Pour ta tenue ${libelleCreneau(pour)} du ${dateCourte(pour.jour).toLowerCase()}`
                : `Pour ${tenues.length > 1 ? `${tenues.length} de tes tenues` : "une de tes tenues"}`;
              return (
                <Card key={p.id} rayon="tuile" className="px-[10px] py-[10px]">
                  <div className="flex items-center gap-[10px]">
                    <Vignette it={p} taille={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] text-ink leading-[1.2] break-words">{p.name}</span>
                      <span className="block text-[11px] text-muted leading-[1.3] mt-[2px]">{raison.endsWith(".") ? raison : `${raison}.`}</span>
                      <span className="block text-[11px] text-terracotta mt-[1px]">Pas encore dans ton dressing</span>
                    </span>
                  </div>
                  {/* Un geste : l'ajouter au dressing — jamais dite possédée. « Achat à prévoir » est retiré (11/11/2026, demandé : « ne parle pas
                      d'achat à prévoir ni d'achat prévu comme on ne met rien derrière cette action ») ; `achats` reste lisible en base, plus affiché. */}
                  <div className="flex gap-2 mt-[10px]">
                    <button
                      onClick={() => ajouterCategorie(p.cat)}
                      aria-label={`Ajouter ${p.name} à ton dressing`}
                      className="flex-1 rounded-full bg-terracotta-deep text-cream t-cta cursor-pointer inline-flex items-center justify-center gap-[6px]"
                      style={{ minHeight: 40 }}
                    >
                      {G_PLUS} À mon dressing
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
        {aOptimiser && (
          <div className="flex flex-col gap-4 mt-4">
                {occasionsAManque.map((o) => {
                  const m = manques.find((x) => x.occasion === o);
                  const elargie = occasionsElargies.includes(o);
                  return (
                    <div key={o}>
                      <div className="t-label text-terracotta">Nécessaire</div>
                      <div className="text-[12px] text-ink leading-[1.45] mt-[3px]">
                        {elargie
                          ? `Tes tenues ${occasionShortLabel(o)} empruntent des pièces pensées pour d'autres occasions${m?.categories.length ? " : ces pièces les compléteraient." : "."}`
                          : m?.capacite
                            ? `Pas encore de tenue ${occasionShortLabel(o)} : ta valise manque de place pour elle.`
                            : m?.categories.length
                              ? `Il manque une pièce pour couvrir ${occasionShortLabel(o)}.`
                              : `Pas encore de tenue ${occasionShortLabel(o)}.`}
                      </div>
                      {m && m.pieces.length > 0 && (
                        <div className="grid grid-cols-1 gap-[8px] mt-[10px]">
                          {m.pieces.map((p) => (
                            <Card key={p.id} rayon="tuile" className="relative">
                              <button
                                onClick={() => ajouterCategorie(p.cat)}
                                aria-label={`Ajouter ${p.name} à ton dressing`}
                                className="w-full flex items-center gap-[10px] text-left pl-[10px] pr-[44px] py-[10px] min-h-[62px] cursor-pointer"
                              >
                                <Vignette it={p} taille={44} />
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[13px] text-ink leading-[1.2] break-words">{p.name}</span>
                                  <span className="block text-[11px] text-muted leading-[1.3] mt-[2px]">
                                    À ajouter · compose un look {occasionShortLabel(o)} avec ton dressing
                                  </span>
                                </span>
                                <span aria-hidden="true" className="absolute right-[10px] top-1/2 -translate-y-1/2 w-[26px] h-[26px] rounded-full bg-terracotta-deep text-cream flex items-center justify-center">
                                  {G_PLUS}
                                </span>
                              </button>
                            </Card>
                          ))}
                        </div>
                      )}
                      {m && m.pieces.length === 0 && m.categories.length > 0 && (
                        <div className="grid grid-cols-1 gap-[8px] mt-[10px]">
                          {m.categories.map((c) => (
                            <Card key={c} rayon="tuile" className="relative">
                              <button
                                onClick={() => ajouterCategorie(c)}
                                aria-label={`Ajouter ${nomCategorie(c)} à ton dressing`}
                                className="w-full flex items-center gap-[10px] text-left pl-[10px] pr-[44px] py-[10px] min-h-[62px] cursor-pointer"
                              >
                                <span aria-hidden="true" className="w-[40px] h-[40px] rounded-champ bg-warm-bg text-terracotta flex items-center justify-center flex-shrink-0">
                                  {G_CINTRE}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[13px] text-ink leading-[1.2] break-words first-letter:uppercase">{nomCategorie(c)}</span>
                                  <span className="block text-[11px] text-muted leading-[1.3] mt-[2px]">pour {occasionShortLabel(o)}</span>
                                </span>
                                <span aria-hidden="true" className="absolute right-[10px] top-1/2 -translate-y-1/2 w-[26px] h-[26px] rounded-full bg-terracotta-deep text-cream flex items-center justify-center">
                                  {G_PLUS}
                                </span>
                              </button>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {peuDeLooks && (
                  <div>
                    <div className="t-label text-muted">Optionnel</div>
                    <div className="text-[12px] text-ink leading-[1.45] mt-[3px]">
                      Quelques pièces de plus ajouteraient de la variété à tes tenues : {looks.length} {looks.length > 1 ? "tenues" : "tenue"} pour {nbJours} jours.
                    </div>
                  </div>
                )}
              </div>
        )}
    </>
  );
  const nbAAjouter = aAjouter.length;
  const resumeACompleter =
    nbAAjouter > 0
      ? `${nbAAjouter} ${nbAAjouter > 1 ? "pièces de tes tenues ne sont" : "pièce de tes tenues n'est"} pas encore dans ton dressing.`
      : occasionsAManque.length > 0
        ? `${occasionsAManque.length > 1 ? "Des occasions" : "Une occasion"} de ton séjour ${occasionsAManque.length > 1 ? "attendent" : "attend"} encore une tenue.`
        : `${looks.length} ${looks.length > 1 ? "tenues" : "tenue"} pour ${nbJours} jours : quelques pièces ajouteraient de la variété.`;
  const blocACompleter =
    aAjouter.length > 0 || aOptimiser ? (
      <button
        type="button"
        onClick={() => setVoirACompleter(true)}
        aria-haspopup="dialog"
        className="mt-7 w-full flex items-center gap-3 text-left bg-card border border-border rounded-bloc px-[14px] py-[12px] cursor-pointer"
      >
        <span className="flex-1 min-w-0">
          <span className="block t-titre-ligne text-ink">À compléter</span>
          <span className="block text-[12px] text-muted-3 mt-[2px]">{resumeACompleter}</span>
        </span>
        <span className="flex-shrink-0 text-[13px] font-semibold text-terracotta">Voir</span>
      </button>
    ) : null;
  /** Une journée du planning : ses créneaux, chacun avec le look de la valise qui lui répond. */
  const carteJour = (j: (typeof planningParJour)[number]) => (
    <Card
      key={j.jour}
      rayon="carte"
      data-jour-planning={j.jour}
      className={
        "px-[14px] pt-[12px] pb-[6px] transition-shadow " +
        (saisie && saisie.cible === j.jour && saisie.cible !== saisie.de && joursPossibles(planning, saisie.sousId, joursDuSejourValise).includes(j.jour)
          ? "ring-2 ring-terracotta"
          : "")
      }
    >
      <div className="t-label text-terracotta">
        Jour {j.numero} · {dateCourte(j.jour)}
      </div>
      <div className="flex flex-col">
        {j.creneaux.length === 0 && <div className="py-[10px] min-h-[44px] text-[12px] text-muted-3">Journée libre</div>}
        {j.creneaux.map((c) => {
          const lk = c.look != null ? looks[c.look] : null;
          const items = lk ? piecesDuLook(lk) : [];
          const saisi = saisie?.sousId === cleDeplacement(c) && saisie.de === c.jour;
          const ligne = lk ? (
            <button
              key={c.creneau + c.sousId + (c.choix ?? "")}
              onClick={() => setVue({ nom: "look", index: c.look as number })}
              aria-label={`${libelleCreneau(c)} : voir la tenue ${numero(c.look as number)}`}
              className="flex-1 min-w-0 flex items-center gap-3 py-[8px] text-left cursor-pointer min-h-[60px] transition-opacity active:opacity-70"
            >
              {/* Les vraies pièces du look, trois au plus, en miniatures plus grandes (19/10/2026, refonte). */}
              <span className="flex gap-[3px] flex-shrink-0">
                {items.slice(0, 3).map((p) => (
                  <Vignette key={p.id} it={p} taille={42} />
                ))}
              </span>
              <span className="flex-1 min-w-0">
                <span className={"block t-label " + (c.evenement ? "text-terracotta" : "text-muted")}>{libelleCreneau(c)}</span>
                <span className="block text-[13px] text-ink leading-[1.3] mt-[2px] truncate">{resumeLook(items)}</span>
              </span>
              <span aria-hidden="true" className="text-muted flex-shrink-0">{chevron("d")}</span>
            </button>
          ) : (
            <div key={c.creneau + c.sousId + (c.choix ?? "")} className="flex-1 min-w-0 py-[10px] min-h-[52px]">
              <span className={"block t-label " + (c.evenement ? "text-terracotta" : "text-muted")}>{libelleCreneau(c)}</span>
              {/* Mariage, cérémonie (06/11/2026, demandé : « on peut dire qu'il n'y a pas de tenues dans le dressing pour cette occasion
                  s'il n'y en a pas ») : une tenue habillée qui tient compte de la morphologie, de la colorimétrie et du style ne s'invente
                  pas — la valise ne la complète pas, elle le dit. */}
              <span className="block text-[12px] text-muted-3 leading-[1.4] mt-[2px]">
                {c.sousId === "ceremonie"
                  ? "Ton dressing n'a pas encore de tenue pour un mariage ou une cérémonie."
                  : "Aucune tenue de ta valise ne répond encore à cette occasion."}
              </span>
            </div>
          );
          // Une activité répartie se déplace (06/11/2026) : appui long pour la glisser, ou le bouton « Déplacer ». Trajets et
          // événements datés gardent leur jour.
          return (
            <div
              key={c.creneau + c.sousId + (c.choix ?? "")}
              className={"flex items-center gap-1 border-t border-divider first:border-t-0 " + (c.deplacable ? "select-none [-webkit-touch-callout:none] " : "") + (saisi ? "opacity-40" : "")}
              {...(c.deplacable ? poignee(cleDeplacement(c), c.jour, c.libelle) : {})}
            >
              {ligne}
              {c.deplacable && (
                <button
                  onClick={() => setADeplacer({ sousId: cleDeplacement(c), de: c.jour, libelle: c.libelle })}
                  aria-label={`Déplacer ${c.libelle} à un autre jour`}
                  // Discrète (06/11/2026, demandé : « l'icône déplacer discret ») : le geste principal est l'appui long ; la cible garde 44 px.
                  className="w-11 h-11 -mr-[10px] flex items-center justify-center text-muted flex-shrink-0 cursor-pointer rounded-full active:bg-sand"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M8 4v15M8 4L4.5 7.5M8 4l3.5 3.5M16 20V5M16 20l-3.5-3.5M16 20l3.5-3.5" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
  /**
   * LES ACTIVITÉS SANS DATE (06/11/2026 ; 12/11/2026, demandé : une tenue pour chaque activité choisie, « sans jour indiqué », puis
   * « pas besoin de faire une section dédiée aux activités sans date, affiche les entre les deux trajets »). Une carte sans jour, entre
   * le trajet aller et le jour du retour : chaque activité y montre sa tenue — un look de la valise, ou une tenue composée avec ses
   * pièces. Un toucher l'ouvre ; « Jours » la date, sans obligation.
   */
  const carteSansDate =
    tenuesSansDate.length > 0 ? (
      <Card key="sans-date" rayon="carte" className="px-[14px] pt-[6px] pb-[6px]">
        <div className="flex flex-col">
          {tenuesSansDate.map((t) => {
            const composee = tenuesComposees.get(t.choix);
            const lk = t.look != null ? looks[t.look] : composee ? { ids: composee, situations: [], elargie: false } : null;
            const items = lk ? piecesDuLook(lk) : [];
            const contenu = (
              <>
                {items.length > 0 && (
                  <span className="flex gap-[3px] flex-shrink-0">
                    {items.slice(0, 3).map((p) => (
                      <Vignette key={p.id} it={p} taille={42} />
                    ))}
                  </span>
                )}
                <span className="flex-1 min-w-0">
                  <span className="block t-label text-muted">{t.libelle}</span>
                  <span className={"block leading-[1.3] mt-[2px] " + (items.length ? "text-[13px] text-ink truncate" : "text-[12px] text-muted-3")}>
                    {items.length ? resumeLook(items) : "Aucune tenue de ta valise ne répond encore à cette activité."}
                  </span>
                </span>
              </>
            );
            return (
              <div key={t.choix} className="flex items-center gap-1 border-t border-divider first:border-t-0">
                {t.look != null ? (
                  <button
                    type="button"
                    onClick={() => setVue({ nom: "look", index: t.look as number })}
                    aria-label={`${t.libelle} : voir la tenue ${numero(t.look)}`}
                    className="flex-1 min-w-0 flex items-center gap-3 py-[8px] text-left cursor-pointer min-h-[60px] transition-opacity active:opacity-70"
                  >
                    {contenu}
                  </button>
                ) : (
                  <div className="flex-1 min-w-0 flex items-center gap-3 py-[8px] min-h-[60px]">{contenu}</div>
                )}
                <button
                  type="button"
                  onClick={() => setADater(t.choix)}
                  aria-label={`${t.libelle} : choisir les jours`}
                  className="flex-shrink-0 text-[12px] text-terracotta underline underline-offset-[3px] cursor-pointer min-h-[44px] px-[6px]"
                >
                  Jours
                </button>
              </div>
            );
          })}
        </div>
      </Card>
    ) : null;
  /** Les journées, la carte sans date avant celle du retour (le dernier jour du séjour) ; sans jour du retour, à la fin. */
  const cartesJours = (() => {
    const cartes = planningParJour.map(carteJour);
    if (!carteSansDate) return cartes;
    const retour = planningParJour.findIndex((j) => j.jour === joursDuSejourValise[joursDuSejourValise.length - 1]);
    const k = retour > 0 ? retour : cartes.length;
    return [...cartes.slice(0, k), carteSansDate, ...cartes.slice(k)];
  })();
  const nbPieces = (n: number) => `${n} ${n > 1 ? "pièces" : "pièce"}`;

  return (
    <>
      {/* 1 · OÙ VAIS-JE ? La destination est le premier élément éditorial. */}
      {/* L'EN-TÊTE ALLÉGÉ (17/12/2026, proposition C choisie : « il y a beaucoup trop de textes ») : les dates et la météo sur une seule
          ligne au-dessus de la destination ; la synthèse chiffrée passe dans les onglets, les activités dans « L'esprit du séjour », la
          carte « Environ N pièces de plus » devient la jauge du bagage et un bouton. Le chiffre des indispensables n'est plus affiché
          (demandé : « on n'a pas besoin du chiffre pour les indispensables »). */}
      <div className="t-surtitre text-muted">
        {[
          libellePeriode(valise.depart, valise.retour),
          amplitude ? libelleAmplitude(amplitude) : !previsionAttendue && habituelles ? `${libelleAmplitude(habituelles)} habituels` : null,
          amplitude && pluie ? "pluie annoncée" : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </div>
      <h1 className="t-display text-terracotta mt-[4px] break-words" style={{ textWrap: "balance" }}>
        {valise.destination}
      </h1>

      {/* 2 · TA VALISE EST-ELLE PRÊTE ? Trop pleine, elle est « à ajuster », pas « à compléter » (12/11/2026 : le linge compté, un long
          séjour sans lavage remplit la valise). */}
      <div className="t-titre-ecran text-ink mt-[14px] flex items-center flex-wrap gap-x-[10px]">
        <span>
          Ta valise <span className="italic">{prete ? "est prête\u00a0!" : depasse ? "à ajuster" : "à compléter"}</span>
        </span>
        {prete && (
          <span aria-hidden="true" className="w-[26px] h-[26px] rounded-full bg-terracotta-deep text-cream flex items-center justify-center flex-shrink-0">
            {G_COCHE(14, "var(--color-cream)")}
          </span>
        )}
      </div>
      {prete && <div className="t-chapeau text-muted-3 mt-[6px]">{"On a sélectionné les tenues et les indispensables pour ton séjour. À toi de les ajuster\u00a0!"}</div>}
      {/* LA MÉTÉO PRÉVUE CONTREDIT DES TENUES (30/11/2026, signalé : sandales et débardeur pour l'Italie par 3 à 5° ; arbitré : B). Seulement sur
          la PRÉVISION du moment (jamais les températures habituelles) et seulement pour un look qu'aucun jour prévu ne permet de porter
          (meteoDuLook.ts, les règles dures du moteur). L'action est celle qui existe : recomposer avec le dressing et la capsule. */}
      {looksContreLaMeteo.length > 0 && amplitude && (
        <Card className="mt-4 p-[16px]">
          <div className="t-titre-carte text-ink">
            {looksContreLaMeteo.length > 1 ? `${looksContreLaMeteo.length} tenues ne conviennent pas à la météo prévue` : "Une tenue ne convient pas à la météo prévue"}
          </div>
          <div className="text-[12px] text-muted-3 leading-[1.5] mt-[5px]">
            {`Avec ${libelleAmplitude(amplitude)} prévus, ${looksContreLaMeteo.length > 1 ? "elles ne se portent" : "elle ne se porte"} aucun jour du séjour. Recompose ta valise pour qu'elle en tienne compte.`}
          </div>
          <Button variante="principal" className="mt-3" onClick={() => recomposer()}>
            Recomposer ma valise
          </Button>
        </Card>
      )}

      {/* 3 · EST-ELLE ADAPTÉE ? Sans tenue complète, on le dit ; sinon la jauge du bagage, et le bouton quand des pièces manquent. */}
      {!sejourCouvert && looks.length === 0 && (
        <div className="mt-4">
          <CarteInfo glyphe={G_AMPOULE}>
            Aucune tenue complète avec ces pièces pour l&apos;instant : ajoute des pièces à ton dressing, Capsela composera tes tenues avec elles.
          </CarteInfo>
        </div>
      )}

      {/* LA JAUGE DU BAGAGE (17/12/2026) : sa taille, son remplissage, « Changer ». Les nombres sont ceux de la sélection enregistrée. */}
      <Card className="mt-4 px-[16px] pt-[12px] pb-[14px]">
        <div className="flex items-center justify-between gap-3">
          <span className="t-titre-ligne text-ink min-w-0">
            {NomBagage(valise.bagage)} · {depasse ? "trop plein" : `${tauxRemplissage}\u00a0%`}
          </span>
          <button onClick={() => setTailleOuverte(true)} className="t-lien text-terracotta underline underline-offset-[3px] cursor-pointer min-h-[44px] flex-shrink-0">
            Changer
          </button>
        </div>
        <div className="h-[8px] rounded-full bg-warm-bg overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, tauxRemplissage)} aria-label="Remplissage du bagage">
          <div className="h-full rounded-full bg-terracotta-deep" style={{ width: `${Math.min(100, Math.max(depasse ? 100 : tauxRemplissage, 2))}%` }} />
        </div>
      </Card>
      {!sejourCouvert && looks.length > 0 && manquePieces > 0 && (
        <Button variante="contour" className="mt-3" onClick={() => setFeuille({ type: "ajouter" })}>
          {`Ajouter ${nbPieces(manquePieces)}`}
        </Button>
      )}
      {retourTaille && (
        <div role="status" className="text-[12px] text-ink-soft leading-[1.45] mt-2">
          {retourTaille}
        </div>
      )}
      {/* LA VALISE PLEINE (12/11/2026, option 3) : les tenues restent, l'écran dit la taille qui conviendrait. Si les pièces elles-mêmes
          débordent, l'allègement reste proposé, comme avant. */}
      {depasse && (
        <div role="status" className="text-[12px] text-terracotta leading-[1.45] mt-2">
          {aAlleger.length > 0 ? (
            <>
              Ta sélection dépasse la place de ton {nomBagage(valise.bagage)}. Rien n&apos;est retiré sans toi :{" "}
              <button onClick={() => setOnglet("pieces")} className="underline underline-offset-[3px] cursor-pointer">
                voir ce qu&apos;on peut alléger
              </button>
              {tailleQuiConvient ? `, ou passer à un ${nomBagage(tailleQuiConvient)}.` : "."}
            </>
          ) : (
            <>
              Ton {nomBagage(valise.bagage)} est plein avec le linge du séjour.{" "}
              {tailleQuiConvient ? `Un ${nomBagage(tailleQuiConvient)} conviendrait.` : valise.bagage === "XL" ? "Tu peux réduire les quantités." : "Même un grand bagage en soute serait juste : tu peux réduire les quantités."}
            </>
          )}
        </div>
      )}

      {retraitDit && (
        <div role="status" className="text-[12px] text-ink-soft leading-[1.45] mt-2">
          {retraitDit}
        </div>
      )}

      {/* LES ONGLETS (07/11/2026, refonte : « la liste des pièces à emporter doit devenir le contenu principal ») : À emporter, ouvert
          par défaut, Tenues, Indispensables, chacun avec son nombre. L'Aperçu est supprimé : ce qu'il montrait est dans ces trois onglets. */}
      {/* Quatre onglets (05/12/2026) : la rangée défile plutôt que de couper un libellé ; l'onglet choisi vient se placer en vue. */}
      <div ref={rangeeOnglets} className="mt-5 -mx-6 px-6 overflow-x-auto [scrollbar-width:none]">
        <SegmentedControl
          ariaLabel="Contenu de la valise"
          serre
          defilant
          segments={[
            { key: "pieces", label: `À emporter · ${totalAEmporter}` },
            { key: "looks", label: `Tenues · ${looks.length}` },
            // « Indispensables · 32 » ne tient pas à côté des autres sous 360 px : « Essentiels », le même onglet. Avec l'onglet Conseils
            // (05/12/2026), sous 385 px : mesuré, la rangée tient tout juste à 390 px.
            // Sans chiffre depuis le 17/12/2026 (demandé : « on n'a pas besoin du chiffre pour les indispensables »).
            { key: "checklist", label: typeof window !== "undefined" && etroit ? "Essentiels" : "Indispensables" },
            // L'ESPRIT DU SÉJOUR (05/12/2026, cahier des charges de la propriétaire) : les conseils de la valise ont leur onglet, sans
            // compteur ; la note et le rappel, qui allongeaient l'en-tête, n'y sont plus.
            { key: "esprit", label: "L'esprit du séjour" },
          ]}
          actif={onglet}
          onChange={setOnglet}
        />
      </div>

      {/* 4 · QU'EST-CE QUE JE VAIS PORTER ? Une grande carte éditoriale à la fois. */}
      {/* L'ESPRIT DU SÉJOUR (05/12/2026) : rédigé pour cette valise (conseilsValise.ts), demandé à l'ouverture de l'onglet. */}
      {onglet === "esprit" && <EspritDuSejour valise={{ ...valise, looks }} pieces={pieces} nbJours={nbJours} activites={activitesPrevues} />}

      {onglet === "looks" && (
        <>
        {/* LES TENUES DU SÉJOUR (07/11/2026, refonte) : en galerie, filtrables par sous-occasion ; chaque carte ouvre la tenue. Puis le
            planning jour par jour, inchangé. Les cartes sont celles de l'ancien Aperçu (PlancheLook, la règle unique de composition). */}
        {cartesTenues.length > 0 && (
          <section className="mt-6" aria-labelledby="titre-galerie">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titre-galerie" className="t-titre-section text-ink">
                Tes tenues pour le séjour
              </h2>
              <span className="text-[12px] text-muted flex-shrink-0">{looks.length} {looks.length > 1 ? "tenues" : "tenue"}</span>
            </div>
            {filtresTenues.length > 1 && (
              <div className="mt-3 -mx-6 px-6 overflow-x-auto scrollarea" style={{ scrollbarWidth: "none" }}>
                <SegmentedControl
                  ariaLabel="Filtrer les tenues par sous-occasion"
                  variante="pastilles"
                  defilant
                  segments={[{ key: "tous", label: "Tous" }, ...filtresTenues.map((f) => ({ key: f, label: f }))]}
                  actif={filtreTenuesActif}
                  onChange={setFiltreTenues}
                />
              </div>
            )}
            <ul className="grid grid-cols-2 gap-[10px] mt-3 list-none p-0">
              {cartesTenues
                .filter((c) => filtreTenuesActif === "tous" || c.filtre === filtreTenuesActif)
                .map((c) => (
                  <li key={c.cle} className="min-w-0">
                    <button
                      onClick={() => setVue({ nom: "look", index: c.look })}
                      aria-label={`${c.quoi}, ${c.quand} : voir la tenue`}
                      className="w-full text-left bg-card border border-border rounded-carte overflow-hidden cursor-pointer active:opacity-80"
                    >
                      <span className="block h-[170px] px-[8px] py-[10px]" style={{ background: "var(--color-hero-background)" }}>
                        <PlancheLook pieces={piecesDuLook(looks[c.look])} />
                      </span>
                      <span className="block px-[10px] py-[9px]">
                        <span className="block t-label text-terracotta truncate">{c.quoi}</span>
                        <span className="block text-[11.5px] text-muted mt-[3px] truncate">{c.quand}</span>
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        )}
        <section className="mt-8" aria-labelledby="titre-looks">
          {aPlanning ? (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="titre-looks" className="t-titre-section text-ink">
                  Tes tenues par activité
                </h2>
                <span className="text-[12px] text-muted flex-shrink-0">{looks.length} {looks.length > 1 ? "tenues" : "tenue"}</span>
              </div>
              <div className="t-chapeau text-muted-3 mt-[4px]">Chaque journée, et chaque soir, avec une tenue de ta valise.</div>
              {planning.some((c) => c.deplacable) && (
                <div className="text-[12px] text-muted-3 leading-[1.5] mt-[6px]">Appuie longuement sur une activité pour la glisser vers un autre jour.</div>
              )}
              <div className="flex flex-col gap-2 mt-3">{cartesJours}</div>
              <FeuilleJoursActivite
                libelle={aDater != null ? (valise.choix?.[aDater]?.libelle ?? null) : null}
                jours={joursDuSejourValise}
                choisis={aDater != null ? (valise.choix?.[aDater]?.jours ?? []) : []}
                occupation={(jour) => planning.filter((c) => c.jour === jour && c.choix !== aDater).map(libelleCreneau)}
                onBasculer={(jour) => aDater != null && majChoix(basculerJour(valise.choix ?? [], aDater, jour))}
                onClose={() => setADater(null)}
              />
              {valise.placements && !manuelle && (
                <button onClick={() => majPlacements(undefined)} className="block mx-auto mt-3 text-[13px] text-terracotta underline underline-offset-2 cursor-pointer min-h-[44px]">
                  Rétablir la répartition automatique
                </button>
              )}
              {saisie && <FantomeSaisie saisie={saisie} />}
              <BottomSheet title="Déplacer l'activité" open={aDeplacer != null} onClose={() => setADeplacer(null)}>
                {aDeplacer && (
                  <>
                    <div className="t-label text-muted">
                      {aDeplacer.libelle} · Jour {joursDuSejourValise.indexOf(aDeplacer.de) + 1} · {dateCourte(aDeplacer.de)}
                    </div>
                    <div className="text-[13px] text-muted leading-[1.5] mt-[4px]">Choisis un autre jour.</div>
                    <div className="flex flex-col mt-2">
                      {joursPossibles(planning, aDeplacer.sousId, joursDuSejourValise).map((jour) => {
                        const deja = planning.filter((c) => c.jour === jour).map(libelleCreneau);
                        return (
                          <button
                            key={jour}
                            onClick={() => {
                              deplacer(aDeplacer.sousId, aDeplacer.de, jour);
                              setADeplacer(null);
                            }}
                            className="flex items-center gap-3 py-[10px] min-h-[52px] border-t border-divider first:border-t-0 text-left cursor-pointer active:opacity-70"
                          >
                            <span className="flex-1 min-w-0">
                              <span className="block t-label text-terracotta">
                                Jour {joursDuSejourValise.indexOf(jour) + 1} · {dateCourte(jour)}
                              </span>
                              {deja.length > 0 && <span className="block text-[12px] text-muted-3 mt-[2px] truncate">{deja.join(" · ")}</span>}
                            </span>
                            <span aria-hidden="true" className="text-muted flex-shrink-0">{chevron("d")}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </BottomSheet>
              {piecesRepetees && (
                <div className="text-[12px] text-muted-3 leading-[1.5] text-center mt-3">
                  Certaines pièces sont pensées pour être portées plusieurs fois et combinées différemment.
                </div>
              )}
            </>
          ) : (
            <>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="titre-looks" className="t-titre-section text-ink">
              Tes tenues pour le séjour
            </h2>
            {l && (
              <span className="text-[12px] text-muted flex-shrink-0" aria-live="polite">
                {index + 1} / {looks.length}
              </span>
            )}
          </div>
          <div className="t-chapeau text-muted-3 mt-[4px]">Des tenues pensées à partir de ton dressing.</div>

          {!l ? (
            <EmptyState className="mt-4">Aucune tenue complète avec les pièces de cette valise.</EmptyState>
          ) : (
            <>
              <Card
                rayon="hero"
                className="mt-4 p-[10px]"
                onTouchStart={(e) => (toucher.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  const dx = e.changedTouches[0].clientX - (toucher.current ?? e.changedTouches[0].clientX);
                  toucher.current = null;
                  if (Math.abs(dx) < 40) return;
                  setIndexLook(Math.max(0, Math.min(looks.length - 1, index + (dx < 0 ? 1 : -1))));
                }}
              >
                <div className="relative">
                  <button
                    onClick={() => setVue({ nom: "look", index })}
                    aria-label={`Voir la tenue ${numero(index)} : ${resumeLook(exterieurDuLook(l).principal)}`}
                    className="block w-full rounded-carte px-[12px] py-[14px] cursor-pointer"
                    style={{ height: "clamp(270px, 80vw, 340px)", background: "var(--color-hero-background)" }}
                  >
                    <PlancheLook pieces={exterieurDuLook(l).principal} />
                  </button>
                  {looks.length > 1 && (
                    <>
                      <button
                        onClick={() => setIndexLook(index - 1)}
                        disabled={index === 0}
                        aria-label="Tenue précédente"
                        className="absolute left-[8px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-full bg-cream border border-border text-terracotta flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
                      >
                        {chevron("g")}
                      </button>
                      <button
                        onClick={() => setIndexLook(index + 1)}
                        disabled={index >= looks.length - 1}
                        aria-label="Tenue suivante"
                        className="absolute right-[8px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-full bg-cream border border-border text-terracotta flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
                      >
                        {chevron("d")}
                      </button>
                    </>
                  )}
                </div>

                <div className="px-[6px] pt-[14px] pb-[4px]">
                  <div className="t-label text-terracotta">
                    Look {index + 1} / {looks.length}
                  </div>
                  <div className="t-titre-section text-ink mt-[5px]">{resumeLook(exterieurDuLook(l).principal)}</div>

                  <div className="flex flex-wrap items-center gap-[6px] mt-[10px]">
                    {(() => {
                      const t = tempDuLook(l);
                      return t ? (
                        <span className="inline-flex items-center gap-[5px] text-[12px] text-ink mr-1">
                          <span className="text-terracotta">{G_METEO_PETIT}</span>
                          {libelleAmplitude(t)}
                        </span>
                      ) : null;
                    })()}
                    {occasionsDuLook(l, valise.situations).map((o) => (
                      <PuceOccasion key={o} occasion={o} />
                    ))}
                  </div>
                  {l.elargie && <div className="text-[11px] text-muted mt-2">Occasion élargie</div>}

                  {(() => {
                    const sep = exterieurDuLook(l);
                    return (
                      <>
                        <div className="text-[13px] text-ink mt-4">{nbPieces(sep.principal.length)} de ta valise</div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {sep.principal.map((p) => (
                            <button key={p.id} onClick={() => ouvrirPiece(p.id)} aria-label={`Voir la pièce : ${p.name}`} className="rounded-champ cursor-pointer">
                              <Vignette it={p} taille={52} />
                            </button>
                          ))}
                        </div>
                        {sep.exterieur && sep.temperature != null && (
                          <div className="mt-3">
                            <PourLExterieur piece={sep.exterieur} temperature={sep.temperature} quand={sep.quand} onClick={() => ouvrirPiece(sep.exterieur!.id)} />
                          </div>
                        )}
                      </>
                    );
                  })()}

                  <Button variante="contour" className="mt-4" onClick={() => setVue({ nom: "look", index })}>
                    Voir le look complet →
                  </Button>
                </div>
              </Card>

              {looks.length > 1 && (
                <div role="group" aria-label="Choisir une tenue" className="flex flex-wrap justify-center mt-2">
                  {looks.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setIndexLook(i)}
                      aria-label={`Tenue ${i + 1} sur ${looks.length}`}
                      aria-current={i === index ? "true" : undefined}
                      className="w-[24px] h-[24px] flex items-center justify-center cursor-pointer"
                    >
                      <span className={"block rounded-full " + (i === index ? "w-[8px] h-[8px] bg-terracotta-deep" : "w-[7px] h-[7px] border border-placeholder")} />
                    </button>
                  ))}
                </div>
              )}
              {/* La répétition d'une pièce est le principe de la capsule : elle est dite comme telle. */}
              {piecesRepetees && (
                <div className="text-[12px] text-muted-3 leading-[1.5] text-center mt-2">
                  Certaines pièces sont pensées pour être portées plusieurs fois et combinées différemment.
                </div>
              )}
            </>
          )}

            </>
          )}

        </section>
        </>
      )}

      {/* ── PIÈCES ── regroupées, chacune justifiée par ses looks */}
      {onglet === "pieces" && (
        <>
      {/* Au retour d'un ajout au dressing : la proposition de recomposer. */}
      {nouvelles > 0 && (
        <Card className="mt-5 p-[16px]">
          <div className="t-titre-carte text-ink">
            {nouvelles > 1 ? `${nouvelles} nouvelles pièces dans ton dressing` : "Une nouvelle pièce dans ton dressing"}
          </div>
          <div className="text-[12px] text-muted-3 leading-[1.5] mt-[5px]">Recompose ta valise pour que Capsela en tienne compte.</div>
          <Button variante="principal" className="mt-3" onClick={() => recomposer()}>
            Recomposer ma valise
          </Button>
        </Card>
      )}

          {/* LES VÊTEMENTS (30/10/2026) : chaque pièce une fois, par famille, avec sa provenance, ses tenues et son état — à emporter ou
              déjà dans la valise. Cocher, c'est le même état qu'avant (cochees). Les suggestions de la capsule y sont aussi, dites « Capsule » (04/11/2026),
              et restent dans « À compléter », plus bas, pour l'ajout au dressing. */}
          {progressionVetements.total > 0 && (
            <div className="mt-5">
              <BarrePreparation titre="Dans ta valise" p={progressionVetements} />
            </div>
          )}
          {aAlleger.length > 0 && (
            <Card className="mt-4 p-[14px]">
              <div className="t-titre-carte text-ink">On allège un peu ?</div>
              <div className="text-[12px] text-muted-3 leading-[1.45] mt-[4px]">
                Ta valise dépasse la place de ton {nomBagage(valise.bagage)}. Voici les pièces qui servent
                le moins.
              </div>
              <div className="flex flex-col gap-2 mt-3">
                {aAlleger.map(({ id, looksPerdus }) => {
                  const p = pieceDe(id);
                  if (!p) return null;
                  return (
                    <div key={id} className="flex items-center gap-3">
                      <Vignette it={p} taille={38} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] text-ink truncate">{p.name}</span>
                        <span className="block text-[11px] text-muted">
                          {looksPerdus ? `${looksPerdus} ${looksPerdus > 1 ? "tenues" : "tenue"} en moins sans elle` : "Dans aucune tenue de la valise"}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <Button variante="principal" className="mt-3" onClick={() => retirerEtDire(aAlleger.map((a) => a.id))}>
                Optimiser
              </Button>
            </Card>
          )}
          {/* À EMPORTER (07/11/2026, refonte : « afficher directement les pièces individuelles sous forme de cartes visuelles »). Les
              familles du dressing, filtrables ; chaque pièce une fois, quel que soit le nombre de ses tenues, en carte : sa photo, son nom,
              sa provenance (Dressing, Capsule, Vacances), sa quantité (− / +), sa coche (déjà dans la valise) et sa croix (la retirer). */}
          {famillesChecklist.length > 1 && (
            <div className="mt-5 -mx-6 px-6 overflow-x-auto scrollarea" style={{ scrollbarWidth: "none" }}>
              <SegmentedControl
                ariaLabel="Filtrer les pièces par catégorie"
                variante="pastilles"
                defilant
                segments={[{ key: "tous", label: "Tous" }, ...famillesChecklist.map((f) => ({ key: f.titre, label: f.titre }))]}
                actif={famillesChecklist.some((f) => f.titre === filtreFamille) ? filtreFamille : "tous"}
                onChange={setFiltreFamille}
              />
            </div>
          )}
          {famillesChecklist
            .filter((f) => filtreFamille === "tous" || f.titre === filtreFamille || !famillesChecklist.some((x) => x.titre === filtreFamille))
            .map(({ titre, vetements }) => {
            const duGroupe = vetements.map((v) => v.item);
            return (
              <section key={titre} className="mt-5" aria-label={titre}>
                <div className="flex items-baseline justify-between">
                  <h3 className="t-titre-ligne text-ink">
                    {titre} <span className="text-muted font-normal">({nombreDePieces(duGroupe, quantites)})</span>
                  </h3>
                </div>
                <ul className="grid grid-cols-3 gap-[8px] mt-[10px] list-none p-0">
                  {duGroupe.map((p) => {
                    const n = parPiece.get(p.id) ?? 0;
                    const dedans = piecesCochees.includes(p.id);
                    const q = quantiteDe(quantites, p.id);
                    // La provenance (brief : « Dressing, Capsule, Vacances ») : une pièce de vacances du catalogue, une suggestion de la
                    // capsule, ou une pièce possédée. Une pièce qui n'est pas au dressing n'est jamais dite « Dressing ». Les libellés
                    // « À toi » / « Suggestion », essayés le 11/11/2026, ont été retirés le même jour (demandé : « remets les anciens libellés »).
                    // Depuis le 20/11/2026 (arbitré : un seul libellé dans toute l'app, « Suggestion »), la pièce de la capsule se dit
                    // « Suggestion » ici comme ailleurs ; « Dressing » et « Vacances » ne changent pas.
                    const provenance = estPieceDeValise(p) ? "Vacances" : suggestions.has(p.id) ? "Suggestion" : "Dressing";
                    return (
                      <li key={p.id} className="min-w-0">
                        <Card rayon="tuile" className="relative p-[6px] flex flex-col h-full">
                          <button onClick={() => ouvrirPiece(p.id)} aria-label={`${p.name}, ${provenance.toLowerCase()}, dans ${n} ${n > 1 ? "tenues" : "tenue"}. Voir la pièce`} className="block w-full cursor-pointer">
                            <PhotoPiece piece={p} ratio={0.9} rayon={10} className={dedans ? "opacity-60" : ""} />
                          </button>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={dedans}
                            onClick={() => cocher(p.id)}
                            aria-label={`${p.name} : ${dedans ? "déjà dans la valise" : "à emporter"}`}
                            className="absolute top-[2px] right-[2px] w-[36px] h-[36px] flex items-center justify-center cursor-pointer"
                          >
                            <span className={"w-[22px] h-[22px] rounded-full border flex items-center justify-center " + (dedans ? "bg-terracotta-deep border-terracotta-deep" : "border-placeholder bg-card")}>
                              {dedans && G_COCHE(12, "var(--color-cream)")}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => demanderRetrait(p.id)}
                            aria-label={`Retirer ${p.name} de la valise`}
                            className="absolute top-[2px] left-[2px] w-[36px] h-[36px] flex items-center justify-center cursor-pointer"
                          >
                            <span className="w-[22px] h-[22px] rounded-full bg-card/90 text-muted flex items-center justify-center">{G_CROIX}</span>
                          </button>
                          <div className="mt-[6px] px-[2px]">
                            <Badge tone={provenance === "Dressing" ? "possede" : provenance === "Suggestion" ? "doux" : "plein"} taille="s">
                              {provenance}
                            </Badge>
                          </div>
                          <div className={"text-[12px] leading-[1.3] line-clamp-2 mt-[5px] px-[2px] break-words " + (dedans ? "text-muted" : "text-ink")}>{p.name}</div>
                          <div className="text-[11px] text-muted px-[2px] mt-[2px]">{libelleQuantite(q)}</div>
                          <div className="mt-auto pt-[6px] flex justify-center">
                            <ControleQuantite compact valeur={q} libelle={p.name} onChange={(d) => majValise((v) => ({ ...v, quantites: reglerQuantite(quantitesValides(v.quantites, v.pieceIds), p.id, q + d) }))} />
                          </div>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <button
            onClick={() => setFeuille({ type: "ajouter" })}
            className="w-full mt-4 rounded-full border border-border bg-card text-[12px] text-ink cursor-pointer inline-flex items-center justify-center gap-[6px]"
            style={{ minHeight: 44 }}
          >
            {G_PLUS} Ajouter une pièce de ton dressing
          </button>
          {/* Deux ajouts différents, dits comme tels : ci-dessus une pièce du
              dressing entre dans la valise ; ici, une pièce qu'on n'a pas
              encore entre dans le dressing. */}
          <div className="text-[12px] text-muted leading-[1.5] mt-4 text-center">
            Une pièce qui n&apos;est pas encore dans ton dressing ?{" "}
            <button onClick={ajouterAuDressing} className="text-terracotta cursor-pointer">
              L&apos;ajouter à mon dressing
            </button>
          </div>
          {blocACompleter}
          <BottomSheet title="À compléter" open={voirACompleter} onClose={() => setVoirACompleter(false)}>
            <div className="t-chapeau text-muted-3">Quelques pièces pourraient encore améliorer tes tenues.</div>
            {contenuACompleter}
          </BottomSheet>
          {reglageDressingSeul}
        </>
      )}

      {/* ── INDISPENSABLES ── (depuis le 30/10/2026, les affaires de voyage seules : les vêtements se cochent dans l'onglet Vêtements) — par
          section repliable avec sa progression, filtrées Tout / À préparer / Préparés. Cocher = « préparé physiquement » : rien n'est
          ajouté, retiré ni recomposé. L'état est celui que la valise garde déjà (appareil et compte). */}
      {onglet === "checklist" && (
        <div className="mt-5">
          <BarrePreparation titre="Tes indispensables" p={progressionAffaires} />
          {progressionAffaires.total > 0 && progressionAffaires.restantes === 0 && progressionVetements.restantes === 0 && (
            <div role="status" className="flex items-center gap-[10px] rounded-tuile bg-success-bg px-[14px] py-[10px] mt-3">
              <span aria-hidden="true" className="w-[22px] h-[22px] rounded-full bg-success text-cream flex items-center justify-center flex-shrink-0">
                {G_COCHE(12, "var(--color-cream)")}
              </span>
              <span className="text-[13px] text-ink">Ta valise est prête à partir.</span>
            </div>
          )}
          <div className="mt-4">
            <SegmentedControl
              ariaLabel="Filtrer la checklist"
              variante="pastilles"
              segments={[
                // Sans compte dans les libellés : à 320 px « À préparer · 42 » était coupé ; les nombres sont dans l'en-tête.
                { key: "tout", label: "Tout" },
                { key: "a_preparer", label: "À préparer" },
                { key: "preparees", label: "Préparés" },
              ]}
              actif={filtreChecklist}
              onChange={setFiltreChecklist}
            />
          </div>
          {annulation && (
            <div role="status" className="flex items-center justify-between gap-3 rounded-tuile bg-ink text-cream px-[14px] mt-3" style={{ minHeight: 48 }}>
              <span className="text-[13px] min-w-0 truncate">{annulation.libelle} retiré de la checklist</span>
              <button
                type="button"
                onClick={() => {
                  const avant = annulation.avant;
                  majAffaires(() => avant);
                  setAnnulation(null);
                }}
                className="t-cta text-cream underline underline-offset-[3px] cursor-pointer flex-shrink-0"
                style={{ minHeight: 44 }}
              >
                Annuler
              </button>
            </div>
          )}
          {progressionAffaires.total === 0 && <EmptyState className="mt-4">Rien à préparer pour l&apos;instant.</EmptyState>}
          {progressionAffaires.total > 0 && filtreChecklist === "preparees" && progressionAffaires.preparees === 0 && (
            <div className="text-[12px] text-muted-3 mt-4">Aucun article préparé pour l&apos;instant : coche-les au fil de ta préparation.</div>
          )}
          <div className="flex flex-col gap-2 mt-4">
            {/* Sous un filtre, une section sans article concerné ne s'affiche pas : la liste montre ce qu'on cherche, rien d'autre. */}
            {sectionsChecklist(articlesAffaires, filtreChecklist)
              .filter((sec) => filtreChecklist === "tout" || sec.articles.length > 0)
              .map((sec) => {
              const repliee = repliees.includes(sec.id);
              // Une raison partagée par TOUS les articlesAffaires de la section (« Trajet au programme ») est dite une fois, sous son titre,
              // plutôt que répétée sur chaque ligne (19/10/2026, demandé).
              // Une raison portée par plusieurs articlesAffaires de la section (« Plage au programme ») est dite une fois, sous son titre ; une
              // raison propre à un article (« Pluie annoncée ») reste sous lui (raisonsPartagees, 20/10/2026).
              const partagees = raisonsPartagees(articlesAffaires.filter((x) => x.section === sec.id));
              return (
                <Card key={sec.id} rayon="tuile" className="px-[12px]">
                  <button
                    onClick={() => setRepliees((r) => (repliee ? r.filter((x) => x !== sec.id) : [...r, sec.id]))}
                    aria-expanded={!repliee}
                    className="w-full flex items-center gap-[10px] text-left cursor-pointer"
                    style={{ minHeight: 48 }}
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] text-ink font-medium">{sec.libelle}</span>
                      {partagees.length > 0 && <span className="block text-[11px] text-terracotta">{partagees.join(" · ")}</span>}
                    </span>
                    <span className={"text-[12px] " + (sec.progression.restantes === 0 ? "text-success" : "text-muted")}>
                      {sec.progression.preparees} / {sec.progression.total}
                    </span>
                    <span aria-hidden="true" className="text-muted">{chevronBas(!repliee)}</span>
                  </button>
                  {!repliee && (
                    <div className="border-t border-divider pb-[4px]">
                      {sec.articles.map((art) => {
                        const p = art.piece;
                        const a = art.affaire;
                        const basculerArticle = () => (p ? cocher(p.id) : a && majAffaires((e) => ({ ...e, cochees: basculer(e.cochees, a.id) })));
                        const raisonPropre = a?.raison && !partagees.includes(a.raison) ? a.raison : null;
                        /*
                         * TROIS ZONES DISTINCTES (20/10/2026, demandé : la coche et la croix trop proches). Depuis le 22/10/2026 (demandé) :
                         * la croix à GAUCHE de la ligne, la coche à DROITE — le contenu entre les deux, les deux actions aux deux bouts.
                         * Deux boutons frères de 44 × 44, jamais imbriqués : un toucher n'en déclenche qu'un. Une pièce de la valise n'a pas
                         * de croix (on la retire depuis l'onglet Pièces) : sa ligne commence par sa vignette, et les coches restent alignées à droite.
                         */
                        const croix = a ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              retirerDeLaChecklist(a);
                            }}
                            aria-label={`Retirer ${a.libelle} de la checklist`}
                            className="w-[44px] h-[44px] -ml-[12px] flex items-center justify-center rounded-full text-muted cursor-pointer focus-visible:outline-2 focus-visible:outline-terracotta"
                          >
                            {G_CROIX}
                          </button>
                        ) : null;
                        return (
                          <div
                            key={art.cle}
                            className="grid items-center border-b border-divider last:border-b-0"
                            style={{ gridTemplateColumns: a ? "32px minmax(0, 1fr) auto 44px" : "minmax(0, 1fr) 44px", columnGap: 8, minHeight: 52 }}
                          >
                            {croix}
                            <div className="flex items-center gap-[10px] min-w-0 py-[6px]">
                              {p ? <Vignette it={p} taille={40} /> : null}
                              <span className="flex-1 min-w-0">
                                <span className={"block text-[13px] leading-[1.3] line-clamp-2 break-words " + (art.prete ? "text-muted line-through" : "text-ink")}>{art.libelle}</span>
                                {/* Une suggestion de la capsule se dit « Suggestion » (20/11/2026, arbitré : un seul libellé dans l'app ; « Capsule »
                                    avant) ; l'en-tête de la valise explique qu'elle est à ajouter au dressing. */}
                                {p && suggestions.has(p.id) && <span className="block text-[11px] text-terracotta">Suggestion</span>}
                                {raisonPropre && <span className="block text-[11px] text-terracotta truncate">{raisonPropre}</span>}
                              </span>
                            </div>
                            {/* La quantité d'un indispensable (07/11/2026, refonte) : 1 par défaut, réglable, gardée avec la valise. */}
                            {a && (
                              <ControleQuantite
                                compact
                                valeur={quantiteAffaire(a.id)}
                                libelle={a.libelle}
                                onChange={(d) => majAffaires((e) => ({ ...e, quantites: reglerQuantite(e.quantites, a.id, quantiteAffaire(a.id) + d) }))}
                              />
                            )}
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={art.prete}
                              onClick={basculerArticle}
                              aria-label={`Marquer ${art.libelle} comme ${art.prete ? "non préparé" : "préparé"}`}
                              className="w-[44px] h-[44px] flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-terracotta"
                            >
                              <span aria-hidden="true" className={"w-[26px] h-[26px] rounded-full flex items-center justify-center " + (art.prete ? "bg-terracotta-deep text-cream" : "border-[1.5px] border-muted text-transparent")}>
                                {G_COCHE(13, "currentColor")}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                      {sec.id === "toilette" && noteLiquides && <div className="text-[11px] text-muted-3 leading-[1.45] py-[8px]">{noteLiquides}</div>}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* TOUT COCHER (07/11/2026, maquette de la refonte) : tous les indispensables affichés préparés d'un geste ; tout décocher s'ils le sont. */}
          {affaires.length > 0 && (
            <Button
              variante={progressionAffaires.restantes === 0 ? "secondaire" : "principal"}
              className="mt-4"
              onClick={() => majAffaires((e) => ({ ...e, cochees: progressionAffaires.restantes === 0 ? [] : [...new Set([...(e.cochees ?? []), ...affaires.map((x) => x.id)])] }))}
            >
              {progressionAffaires.restantes === 0 ? "Tout décocher" : "Tout cocher"}
            </Button>
          )}

          {/* Ajouter une affaire : elle rejoint « Équipement du séjour », le total et la progressionAffaires ; gardée avec la valise. */}
          <div className="mt-5">
            <form
              className="flex items-center gap-2 mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                ajouterAffaire();
              }}
            >
              <Input
                value={nouvelleAffaire}
                onChange={(e) => setNouvelleAffaire(e.target.value)}
                placeholder="Ajouter une affaire (ex. appareil photo)"
                aria-label="Ajouter une affaire de voyage"
                maxLength={60}
              />
              <Button variante="secondaire" pleine={false} className="bg-card flex-shrink-0" disabled={!libelleAjoutValide(nouvelleAffaire, affaires)} onClick={ajouterAffaire}>
                Ajouter
              </Button>
            </form>

            {affairesCachees.length > 0 && (
              <div className="mt-3">
                <button onClick={() => setVoirMasquees((v) => !v)} aria-expanded={voirMasquees} className="t-lien text-terracotta underline underline-offset-[3px] cursor-pointer min-h-[44px]">
                  {voirMasquees ? "Cacher les affaires masquées" : affairesCachees.length > 1 ? `Afficher les ${affairesCachees.length} affaires masquées` : "Afficher l'affaire masquée"}
                </button>
                {voirMasquees && (
                  <div className="flex flex-col gap-2 mt-1">
                    {affairesCachees.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-3 bg-card border border-border rounded-tuile px-[12px]" style={{ minHeight: 44 }}>
                        <span className="text-[13px] text-muted">{a.libelle}</span>
                        <button
                          onClick={() => majAffaires((e) => ({ ...e, masquees: (e.masquees ?? []).filter((x) => x !== a.id) }))}
                          className="t-lien text-terracotta cursor-pointer min-h-[44px]"
                        >
                          Réafficher
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <button onClick={recommencer} className="block mx-auto mt-6 t-lien text-terracotta underline underline-offset-[3px] cursor-pointer py-[10px]">
        Créer une autre valise
      </button>
      {/* Supprimer, visible sur la page (30/11/2026, signalé : « je dois avoir la possibilité de supprimer une valise ») : elle n'était qu'en
          bas de la feuille « Ajuster ma valise », introuvable. Même confirmation (BottomSheet, jamais de modale centrée). */}
      <button onClick={() => setFeuille({ type: "supprimer" })} className="block mx-auto t-lien text-rust cursor-pointer min-h-[44px] px-[10px]">
        Supprimer cette valise
      </button>
      <div className="text-[11px] text-muted leading-[1.5] mt-2 text-center">
        <div>{`${dateCourte(valise.depart)} → ${dateCourte(valise.retour)}`}</div>
        {gardeeOu === "compte" && <div>Enregistrée dans ton compte.</div>}
        {gardeeOu === "appareil" && <div>Enregistrée sur cet appareil seulement.</div>}
      </div>

      {/* 6 · QUE PUIS-JE FAIRE MAINTENANT ? L'action dominante reste sous le pouce, COLLÉE à la barre du bas (30/10/2026, demandé : « tous les
          boutons flottants doivent être collés au menu » — rien ne défile plus entre les deux). Dernier élément de la page : arrivé en bas,
          elle reste à sa place. Mesuré dans Chromium : le décalage d'un élément sticky part du padding du conteneur (pb-safe-nav), d'où
          -16 px pour retirer la marge de confort en cours de défilement, et la même marge négative en bas de page. */}
      <div className="sticky z-10 -mx-6 px-6 pt-[10px] pb-[10px] mt-4 bg-cream border-t border-border" style={{ bottom: -16, marginBottom: -16 }}
      >
        <Button onClick={() => setFeuille({ type: "ajuster" })}>Ajuster ma valise</Button>
      </div>
      {feuilles}
    </>
  );
}

function Pied({ gardeeOu, ajuster, recommencer, periode }: { gardeeOu: "compte" | "appareil" | null; ajuster: () => void; recommencer: () => void; periode?: string }) {
  return (
    <>
      {/* « Ajuster » dit qu'on retouche la sélection générée ; « Nouvelle valise » repart de zéro. */}
      <div className="flex gap-2 mt-7">
        <Button variante="secondaire" pleine={false} className="flex-1 bg-card" onClick={ajuster}>
          Ajuster ma valise
        </Button>
        <Button variante="principal" pleine={false} className="flex-1" onClick={recommencer}>
          Nouvelle valise
        </Button>
      </div>
      <div className="text-[11px] text-muted leading-[1.5] mt-4">
        {periode && <div>{periode}</div>}
        {/* Où elle est gardée, tel que c'est : avant la migration 0038, ou
            sans réseau, elle ne suit pas sur un autre appareil. */}
        {gardeeOu === "compte" && <div>Enregistrée dans ton compte.</div>}
        {gardeeOu === "appareil" && <div>Enregistrée sur cet appareil seulement.</div>}
      </div>
    </>
  );
}

/** Les icônes des trois conseils : un trait fin, comme les autres glyphes de la valise. */
const G_DOUCEUR = svg(<path d="M19.5 4.5C12 4.5 6.5 9 6 17.5M6 17.5l-2 2M6 17.5c5.5 0 10-3.5 11-9.5M10 13.5h4.5" {...trait} />, 18);
const G_PAS = svg(<path d="M3.5 17.5h17v-1.2c0-1.3-.9-2.3-2.2-2.6l-4.3-1-2.5-3.7L8 10.2 4.6 8.5 3.5 17.5zM7 13.5l1.5-1M10 13l1.5-1" {...trait} />, 18);
const G_ASSOCIER = svg(
  <>
    <circle cx="9.5" cy="12" r="5" {...trait} />
    <circle cx="14.5" cy="12" r="5" {...trait} />
  </>,
  18
);

/**
 * L'ESPRIT DU SÉJOUR (05/12/2026, demandé : « le texte de cette note est beaucoup trop mécanique, il faudrait le présenter de façon plus
 * premium », puis un cahier des charges) : une carte éditoriale — la signature, un titre en deux temps (Bodoni, le second en italique
 * terracotta), la destination et la période, puis trois conseils d'une phrase, chacun avec son icône : « Tout en douceur », « Le bon
 * pas », « L'art d'associer ». Rédigés par l'IA pour cette valise et contrôlés (conseilsValise.ts) ; une rubrique n'apparaît que si elle
 * a été rédigée. Sans réponse de l'IA : les faits du rappel, tels quels — jamais un conseil générique de remplacement.
 */
function EspritDuSejour({ valise, pieces, nbJours, activites = [] }: { valise: ValiseGardee; pieces: Item[]; nbJours: number; activites?: string[] }) {
  const faits = useMemo(() => rappelsDeLaValise(valise, pieces, nbJours), [valise, pieces, nbJours]);
  const donnees = useMemo(() => donneesConseils(valise, pieces, nbJours, faits), [valise, pieces, nbJours, faits]);
  const cle = JSON.stringify(donnees);
  const [conseils, setConseils] = useState<{ cle: string; c: Conseils | null } | null>(null);
  useEffect(() => {
    let annule = false;
    void conseilsDeLaValise(donnees).then((c) => !annule && setConseils({ cle, c }));
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  const c = conseils?.cle === cle ? conseils.c : null;
  const enAttente = conseils?.cle !== cle;
  // Les pièces citées entre ** ** passent en demi-gras : le contrôle a vérifié qu'elles sont bien dans la valise.
  const enGras = (texte: string) => texte.split(/\*\*(.+?)\*\*/g).map((bout, i) => (i % 2 ? <span key={i} className="font-semibold text-ink">{bout}</span> : bout));
  if (!c && !faits.length && !enAttente) return <div className="text-[13px] text-muted leading-[1.5] mt-5">Pas de conseil pour cette valise pour le moment.</div>;
  const rubriques = c
    ? ([
        [G_DOUCEUR, "Tout en douceur", c.douceur],
        [G_PAS, "Le bon pas", c.pas],
        [G_ASSOCIER, "L'art d'associer", c.associer],
      ] as const).filter(([, , texte]) => texte)
    : [];
  return (
    <Card className="mt-5 mb-4 px-[20px] pt-[20px] pb-[8px] bg-warm-bg border-warm-border">
      <div className="t-surtitre text-terracotta flex items-center gap-[6px]">
        <span aria-hidden="true">{G_ETINCELLE}</span>
        L&apos;esprit du séjour
      </div>
      {c && (
        <h2 className="t-titre-section text-ink mt-[12px]">
          {c.titre} <span className="italic text-terracotta">{c.titreSuite}</span>
        </h2>
      )}
      <div className="text-[12px] text-muted mt-[6px]">
        {valise.destination} · {libellePeriode(valise.depart, valise.retour)}
      </div>
      {/* LES ACTIVITÉS PRÉVUES (17/12/2026) : sorties de l'en-tête, elles disent ici le contexte du séjour, une pastille chacune. */}
      {activites.length > 0 && (
        <ul className="flex flex-wrap gap-[6px] mt-[10px]" aria-label="Activités prévues">
          {activites.map((a) => (
            <li key={a} className="text-[12px] text-ink-soft bg-card border border-warm-border rounded-full px-[10px] py-[4px]">
              {a}
            </li>
          ))}
        </ul>
      )}
      {enAttente ? (
        <div className="mt-[16px] mb-[14px] flex flex-col gap-[8px]" role="status" aria-label="Rédaction des conseils en cours">
          <span className="h-[10px] rounded-full bg-border w-full motion-safe:animate-pulse" />
          <span className="h-[10px] rounded-full bg-border w-[88%] motion-safe:animate-pulse" />
          <span className="h-[10px] rounded-full bg-border w-[64%] motion-safe:animate-pulse" />
        </div>
      ) : rubriques.length ? (
        <ul className="mt-[14px]">
          {rubriques.map(([icone, titre, texte]) => (
            <li key={titre} className="flex gap-[14px] py-[14px] border-t border-warm-border">
              <span aria-hidden="true" className="w-[34px] h-[34px] rounded-full bg-card text-terracotta flex items-center justify-center flex-shrink-0">
                {icone}
              </span>
              <div className="min-w-0">
                <div className="t-titre-ligne text-ink">{titre}</div>
                <p className="text-[13px] text-ink-soft leading-[1.5] mt-[3px]">{enGras(texte)}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-[14px]">
          {faits.map((f) => (
            <li key={f} className="text-[13px] text-ink-soft leading-[1.5] py-[12px] border-t border-warm-border">
              {f}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
