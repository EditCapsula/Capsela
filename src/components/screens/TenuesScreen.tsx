"use client";

import { signalerAchat } from "@/components/QuestionAchat";
import { useContexteRepris, useDefilementRepris, useGarderContexte } from "@/lib/memoireEcrans";
import { t, tn } from "@/lib/langue";
import { libelle } from "@/lib/traductions/libellesDonnees";
import PourquoiCetteTenue from "@/components/PourquoiCetteTenue";
import { styleDuLook, texteEditorialLook, titreEnLigne } from "@/lib/editorialLook";
import { useContexteLook, useRemplacementPiece } from "@/components/RemplacementPiece";
import { useEffect, useMemo, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { lireChoixChaussures, oublierChoixChaussures } from "@/lib/intentionTenue";
import BarreDuJour from "@/components/BarreDuJour";
import { PlansDuJour, usePlanApplique } from "@/components/PlansDuJour";
import { FlatLayCapsela } from "@/components/FlatLayCapsela";
import { useOuvrirPiece } from "@/components/useOuvrirPiece";
import { useQuotaTenues } from "@/components/QuotaTenues";
import SelecteurOccasion, { type OccasionsDeFete } from "@/components/SelecteurOccasion";
import { ecrireChoixFetes, lireChoixFetes } from "@/lib/choixFetes";
import { OCCASIONS_FETES, jourDeLOccasion } from "@/lib/editionFetes";
import { composerFeteDuProfil, poolDeFeteDuProfil } from "@/lib/feteDuProfil";
import { CATLABEL, OCCASIONS, isBag } from "@/lib/data";
import { isCatalogId } from "@/lib/catalog";
import { resolveHeroImage, resolvePhotoCatalogue, resolveItemImage } from "@/lib/catalogImages";
import { computeDefaultCapsule, representativeWeatherFor, saisonCalendairePour, saisonCapsuleDuJour } from "@/lib/capsule";
import { conseilCouleur } from "@/lib/conseilsCouleurs";
import { accordsEcartes, basculerRetour, ecrireRetours, fusionnerRetours, lireRetours, type RetourAccord, type TableRetours } from "@/lib/retoursAccords";
import { ecrireRetourDuCompte, envoyerRetoursAuCompte, lireRetoursDuCompte } from "@/lib/retoursAccordsCompte";
import CarteAccordSaison from "@/components/CarteAccordSaison";
import { useAuth } from "@/lib/auth";
import { useCapsela } from "@/lib/store";
import { autresManteaux, couchesPourLaMaison, manteauxPourLaCouche, separerCoucheExterieure, temperatureEstMinimale, temperatureReelle } from "@/lib/coucheExterieure";
import PourLExterieur, { ConseilManteauPlusLong } from "@/components/PourLExterieur";
import { RailPiecesTenue } from "@/components/HeroTenue";
import { alternativesClassees, estSuggestion, lienAffiliationValide, poolDeRemplacement } from "@/lib/remplacementPiece";
import MentionPartenaire, { REL_PARTENAIRE } from "@/components/MentionPartenaire";
import { momentDeLaCouche, phraseManteauTropLeger } from "@/lib/plafondManteau";
import VariantesTenue, { type ArchitectureTenue, type BlocsTenue, type TraitementComposition, type VarianteTenue } from "@/components/maquettes/VariantesTenue";
import { candidatsDeRemplacement, categoriesManquantes, clePrincipale, computeLookScore, estContexteMaison, fraicheurDuSoir, isCompleteOutfit, SEUIL_MANTEAU, violatesOuterwearRule } from "@/lib/logic";
import { chaussureHabillee, isMetallicFinish, isNeutralColor } from "@/lib/attributes";

/** Première lettre en capitale : « il va faire frais ce soir » en tête de phrase. */
const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);
import { manquesActuels, piecesStructurellesManquantes, statutTenue, surtitreSuggestion } from "@/lib/statutTenue";
import BottomSheet from "@/components/BottomSheet";
import PhotoPiece from "@/components/PhotoPiece";
import { Toggle } from "@/components/screens/PreferencesScreen";
import { piecesDAutresStyles, styleAffiche } from "@/lib/suggestionsAutresStyles";
import { clePieces } from "@/lib/outfitFeedback";
import { titreDuPlan } from "@/lib/heroPlan";
import { estPlanValise } from "@/lib/valiseDuJour";
import { complementTenue, libelleJour, momentMessage, quandPhrase } from "@/lib/jourConsulte";
import { BADGE_RECOMMANDE, BADGE_REGISTRE, outfitBadges } from "@/lib/outfitBadges";
import { emptyStateCopy } from "@/lib/emptyStateCopy";
import { occasionVoisine, sensDuGlissement } from "@/lib/glissementOccasion";
import { missingSuggestionText, occasionElargieText } from "@/lib/outfitCopy";
import { paletteHexes, styleConfigFor, VISUELS_ETAPE_STYLE_FEMME, type Gender, type StyleId } from "@/lib/profile";
import { colorimetrieMoteur } from "@/lib/colorimetrieMoteur";
import { findCompatibleStyles } from "@/lib/styleCoverage";
import type { Item, OccasionKey } from "@/lib/types";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import { degres } from "@/lib/unites";
import { afficherToast, annoncerTenueSauvegardee } from "@/components/ToastCapsela";
import { porteeLe, tenuePorteeLe } from "@/lib/retourPiece";

/** Icônes des CTA de pièce suggérée (recette 23/08/2026) — trait fin, même style que TabBar, jamais d'emoji. */
function PlusIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="4" y1="12" x2="20" y2="12" />
    </svg>
  );
}
/** La carte de la tenue (12/11/2026) : 564 px avant, plus la signature stylistique sous le flat lay — le flat lay garde sa hauteur. */
const HAUTEUR_CARTE = 612;
/** Une action secondaire de la carte (12/11/2026) : du texte et une icône, sans fond ni contour, 44 px de cible. */
// Des BOUTONS, pas des liens (24/11/2026, retour d'une testeuse : « renforcer le côté bouton… avec un chevron comme Voir tout mais en
// gras ») : libellé demi-gras et chevron gras à droite (ChevronAction), à la place des glyphes de tête (♡, ✦, ↻) — les deux ne tenaient
// pas sur la largeur de la carte. Toujours sans fond ni contour : ils ne rivalisent pas avec « Porter cette tenue ».
const ACTION_SECONDAIRE =
  "flex items-center justify-center gap-[4px] min-h-[44px] px-[4px] text-[12px] font-semibold leading-[1.2] text-center text-ink cursor-pointer min-[360px]:whitespace-nowrap disabled:cursor-default disabled:opacity-45";
function ChevronAction() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true" className="flex-shrink-0 text-terracotta" style={{ display: "block" }}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
/**
 * Une pièce proposée pour compléter la tenue (14/10/2026) : sa vignette ouvre la fiche, « Choisir » la met dans la tenue. Une pièce de
 * la capsule garde son traitement de suggestion (atténuée, « Suggérée ») pour ne jamais passer pour une pièce possédée — la seule
 * indication de pertinence montrée : d'où vient la pièce. `pleine` : sur toute la largeur de sa colonne (feuille).
 */
function VignetteChoix({
  it,
  onVoir,
  onChoisir,
  pleine = false,
  autreStyle,
}: {
  it: Item;
  onVoir: () => void;
  onChoisir: () => void;
  pleine?: boolean;
  /** Une pièce d'un autre style que le profil (14/10/2026) : son style à la place de « Suggérée ». */
  autreStyle?: string;
}) {
  const image = resolveItemImage(it);
  const suggeree = isCatalogId(it.id);
  // UNE IMAGE QUI NE SE CHARGE PAS (16/11/2026, signalé en capture : des cases vides dans « Choisir des chaussures », alors que leurs
  // visuels existent — un refus passager du stockage, 429, laissait la case vide pour de bon). En cas d'échec : la photo du catalogue si
  // le visuel posé n'a pas répondu, puis une seconde tentative de la même adresse ; à défaut, la couleur de la pièce.
  const repli = resolvePhotoCatalogue(it).url;
  const essais = [image.url, repli && repli !== image.url ? repli : undefined, image.url ? `${image.url}${image.url.includes("?") ? "&" : "?"}r=1` : undefined].filter(
    (u): u is string => Boolean(u)
  );
  const [essai, setEssai] = useState(0);
  const url = essais[essai];
  return (
    <div className={"flex flex-col " + (pleine ? "min-w-0" : "flex-shrink-0 w-[104px]")}>
      <button
        type="button"
        onClick={onVoir}
        aria-label={t("{nom}. Voir le détail", { nom: it.name })}
        className="relative w-full aspect-square rounded-bloc overflow-hidden cursor-pointer"
        style={{ background: url ? "var(--color-photo-bg)" : it.hex }}
      >
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={url}
            src={url}
            alt=""
            loading="lazy"
            onError={() => setEssai((e) => e + 1)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: image.kind === "photo" ? "cover" : "contain",
              padding: image.kind === "photo" ? 0 : 8,
              boxSizing: "border-box",
              filter: suggeree ? "grayscale(35%) opacity(.85)" : image.kind === "photo" ? "brightness(.94) contrast(1.04) saturate(.9)" : undefined,
            }}
          />
        )}
        <Badge tone={suggeree ? "plein" : "possede"} taille="s" className="absolute top-[7px] left-[7px]">
          {autreStyle ?? (suggeree ? t("Suggestion") : t("Ton dressing"))}
        </Badge>
      </button>
      <div className="text-[12.5px] text-ink leading-[1.3] mt-[7px] line-clamp-2 min-h-[2.6em]">{it.name}</div>
      <button
        type="button"
        onClick={onChoisir}
        aria-label={t("Choisir {nom} pour cette tenue", { nom: it.name })}
        className="mt-[8px] inline-flex items-center justify-center gap-[6px] rounded-full border border-terracotta text-terracotta text-[12px] min-h-[36px] cursor-pointer active:bg-warm-bg"
      >
        <PlusIcon />
        {t("Choisir")}
      </button>
    </div>
  );
}

/**
 * Card style "Explorer d'autres styles" (recette 24/08/2026, direction adaptée
 * d'une proposition externe) — même construction que la card de sélection de
 * style de ProfileSetupScreen (visuel STYLE_CONFIG, badge coché terracotta,
 * label + desc en dessous, bordure terracotta + fond teinté à la sélection) :
 * aucun nouveau pattern visuel, seulement redimensionnée pour un défilement
 * horizontal compact. Repli gracieux si le visuel Storage ne charge pas, même
 * principe que MoodboardCard (OnboardingScreen.tsx).
 */
function ExploreStyleCard({
  id,
  gender,
  selected,
  onClick,
}: {
  id: StyleId;
  gender: Gender | null;
  selected: boolean;
  onClick: () => void;
}) {
  const cfg = styleConfigFor(gender)[id];
  // Les mêmes visuels que l'étape Style de l'onboarding (30/10/2026, demandé) : les flat lays côté femme ; côté homme, ceux du style.
  const visuel = gender !== "homme" ? VISUELS_ETAPE_STYLE_FEMME[id] : cfg.asset;
  const [failed, setFailed] = useState(false);
  return (
    <button
      onClick={onClick}
      className={"relative flex-none w-[124px] text-left rounded-bloc overflow-hidden border-[1.5px] cursor-pointer " + (selected ? "border-terracotta" : "border-border")}
      style={{ background: selected ? "var(--color-selected-bg)" : "var(--color-card)" }}
    >
      <div className="w-full aspect-[4/5] relative" style={{ background: "var(--color-border)" }}>
        {visuel && !failed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={visuel} alt="" onError={() => setFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
        )}
        {selected && (
          <span className="absolute top-[7px] right-[7px] w-[19px] h-[19px] rounded-full bg-terracotta flex items-center justify-center">
            <svg width="10" height="8" viewBox="0 0 11 9" fill="none">
              <path d="M1 4.5L4 7.5L10 1" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </div>
      <div className="px-[10px] py-[9px]">
        <div className="font-semibold text-[13px] text-ink leading-[1.2]">{cfg.label}</div>
        <div className="text-[10px] text-muted mt-[3px] leading-[1.3]">{cfg.desc}</div>
      </div>
    </button>
  );
}

/** Les jours entre aujourd'hui et une date AAAA-MM-JJ (midi à midi, pour ne pas dépendre de l'heure d'été) ; null si elle est passée. */
function ecartEnJours(jour: string): number | null {
  const midi = new Date();
  midi.setHours(12, 0, 0, 0);
  const n = Math.round((new Date(`${jour}T12:00:00`).getTime() - midi.getTime()) / 86400000);
  return n >= 0 ? n : null;
}

/** Les architectures d'essai de la page (19/11/2026, VariantesTenue.tsx) : cinq organisations des mêmes blocs ; absente, la page d'aujourd'hui. */
export type DispositionTenue = ArchitectureTenue;

export default function TenuesScreen({ disposition, traitement = "flatlay" }: { disposition?: DispositionTenue; traitement?: TraitementComposition } = {}) {
  const { state, weather, meteoDuJour, jourConsulte, geoLoading, wardrobePool, vestiairePool, defaultCapsule, actions, sourceMeteo } = useCapsela();
  // En attente tant que la météo du jour consulté n'est pas connue : position,
  // ou prévision d'un jour à venir (navigation par date, 27/09/2026).
  const meteoEnAttente = geoLoading || jourConsulte.previsionEnChargement;
  const { decalage, date: dateConsultee } = jourConsulte;
  const quand = quandPhrase(decalage, dateConsultee);
  // L'évènement de la tenue consultée (édition fêtes, 10/12/2026) : son jour en décalage, pour « Planifier cette tenue ».
  const evenement = state.consultation?.evenement ?? null;
  const jourEvenement = evenement?.jour ? ecartEnJours(evenement.jour) : null;
  // « PLANIFIER CETTE TENUE » (10/12/2026, demandé : « pour toute tenue générée pour un jour autre qu'aujourd'hui ») : un jour à venir,
  // ou un évènement de l'édition fêtes. La tenue part telle quelle dans Planifier, la date et l'occasion préremplies.
  const planifierCetteTenue = evenement || decalage > 0
    ? () => actions.planifierComposition(state.outfit, false, { jour: evenement ? jourEvenement : decalage, occasion: state.occasion && state.occasion !== "all" ? state.occasion : null })
    : null;

  // Limite de générations et Gate « C'est tout pour aujourd'hui » :
  // partagés avec « Pas pour moi » de l'accueil (recette du 26/09/2026), cf.
  // QuotaTenues.tsx — un seul quota, un seul Gate.
  const quota = useQuotaTenues();

  const rejouer = () => {
    if (state.exploredStyleId) actions.viewExploredOutfit();
    else actions.regenOutfit();
  };
  const autreTenue = () => quota.demander(rejouer);
  // La tenue planifiée devenue tenue du jour (option C, 30/09/2026).
  const planApplique = usePlanApplique();
  const ouvrirPiece = useOuvrirPiece();
  // Le retour d'une fiche complète (une page depuis le 13/11/2026) retrouve la position — memoireEcrans.ts, comme l'accueil.
  const zoneTenue = useRef<HTMLDivElement>(null);
  const reprisTenue = useContexteRepris<{ defilement: number }>("tenues");
  const defilementTenue = useDefilementRepris(zoneTenue, reprisTenue?.defilement);
  useGarderContexte("tenues", () => ({ defilement: defilementTenue.position.current }));
  // LE FLAT LAY INTERACTIF (12/11/2026, RemplacementPiece) : toucher une pièce de la tenue ouvre Voir / Remplacer ; le remplacement
  // s'applique à la tenue affichée (remplacerDansTenue), « Annuler » le défait.
  const remplacement = useRemplacementPiece();
  const contexteRemplacement = useContexteLook({ occasion: state.occasion || "all", weather: meteoDuJour });
  const tirageEnCours = quota.tirageEnCours;
  const { profile, userId } = useAuth();
  /*
   * LES AUTRES OCCASIONS DE L'ÉDITION FÊTES (11/12/2026, option A) : sur la tenue d'un évènement de l'édition, la ligne des occasions
   * propose celles de l'édition ; en toucher une compose sa tenue comme la page de l'édition (feteDuProfil.ts, mêmes choix d'ambiance
   * et de pull) et l'ouvre ici, avec sa date. Le choix d'occasion est gardé pour la page de l'édition.
   */
  const [feteEnCours, setFeteEnCours] = useState<string | null>(null);
  const cleFete = state.consultation?.evenement?.cle ?? null;
  const occasionsDeFete: OccasionsDeFete | undefined = cleFete
    ? {
        liste: OCCASIONS_FETES.map((o) => ({ cle: o.cle, libelle: `${t(o.titre)} ${t(o.titreItalique)}` })),
        actif: feteEnCours ?? cleFete,
        choisir: (cle) => {
          const o = OCCASIONS_FETES.find((x) => x.cle === cle);
          if (!o || cle === cleFete || feteEnCours) return;
          setFeteEnCours(cle);
          const choix = lireChoixFetes(userId);
          ecrireChoixFetes(userId, { ...choix, occasion: o.cle });
          // Laisser l'écran dire « Je compose ta tenue… » avant le moteur (une à deux secondes).
          window.setTimeout(() => {
            const contexte = { items: state.items, capsule: defaultCapsule, catalogue: vestiairePool, profile, meteo: representativeWeatherFor("Hiver") };
            const tenue = composerFeteDuProfil(contexte, poolDeFeteDuProfil(contexte, o, choix.pull), o, choix)[0];
            if (tenue) {
              actions.consulterTenue(tenue.ids, o.occasion, null, { libelle: t(o.titre), italique: t(o.titreItalique), jour: jourDeLOccasion(o, new Date()), cle: o.cle });
            }
            setFeteEnCours(null);
          }, 60);
        },
      }
    : undefined;
  const [layeringInfoOpen, setLayeringInfoOpen] = useState(false);
  // "Explorer d'autres styles" (recette 24/08/2026, état vide Tenues) —
  // calcul déclenché uniquement au clic, jamais automatiquement (coûteux :
  // rejoue le moteur pour chaque style candidat). Réinitialisé dès que
  // l'occasion/le sous-choix change (ajustement pendant le rendu, pattern
  // React officiel — pas un effet), pour ne jamais afficher un résultat
  // devenu obsolète à côté d'un état vide différent.
  const [exploring, setExploring] = useState(false);
  const [compatibleStyles, setCompatibleStyles] = useState<StyleId[]>([]);
  /** Chip sélectionnée dans la grille — locale, tant que "Explorer la capsule" n'a pas été validé, exploredStyleId (store) n'est pas touché. */
  const [selectedExploreStyle, setSelectedExploreStyle] = useState<StyleId | null>(null);
  const exploreQueryKey = `${state.occasion}|${state.workMode}|${state.dateContext}`;
  const [lastExploreQueryKey, setLastExploreQueryKey] = useState(exploreQueryKey);
  if (exploreQueryKey !== lastExploreQueryKey) {
    setLastExploreQueryKey(exploreQueryKey);
    setExploring(false);
    setCompatibleStyles([]);
    setSelectedExploreStyle(null);
  }
  function handleExploreStyles() {
    setCompatibleStyles(
      findCompatibleStyles(
        profile,
        meteoDuJour,
        state.occasion || "all",
        state.workMode,
        state.dateContext,
        vestiairePool,
        state.suggestedExcluded,
        state.capsuleSeason
      )
    );
    setSelectedExploreStyle(null);
    setExploring(true);
  }
  function handleConfirmExploredStyle() {
    if (!selectedExploreStyle) return;
    actions.setExploredStyle(selectedExploreStyle);
    actions.goCapsule();
  }
  // "Ajouter à la tenue" (recette 23/08/2026, extension du mécanisme d'achat
  // aux suggestions R-S13/R-S14, révisé le même jour : plus de grande card
  // de confirmation permanente, remplacée par une petite transition de
  // sortie + un toast temporaire) — l'ajout fait sortir la suggestion de
  // lookScore.proactives dès le prochain rendu (sa condition de
  // déclenchement n'est plus vraie), donc son dernier contenu connu reste
  // conservé dans cet état le temps de sa transition de sortie, même une
  // fois disparue de lookScore.proactives. Aucune ref nulle part ici (règle
  // react-hooks/refs — interdit d'en lire une pendant le rendu, y compris
  // indirectement via une fonction appelée depuis un gestionnaire défini au
  // fil du JSX) : les setTimeout ci-dessous s'auto-annulent par comparaison
  // de valeur dans un updater fonctionnel plutôt que via clearTimeout+ref.
  type ProactiveEntry = (typeof lookScore.proactives)[number];
  const [dismissingEntries, setDismissingEntries] = useState<Record<string, { p: ProactiveEntry; suggested?: Item }>>({});
  /** Pièce dont la carte de composition ci-dessous garde un contour terracotta ~1,5s après un ajout, pour la faire remarquer sans rester un état permanent. */
  const [recentlyAddedId, setRecentlyAddedId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ text: string; onUndo: () => void } | null>(null);

  function showToast(text: string, onUndo: () => void) {
    const entry = { text, onUndo };
    setToast(entry);
    setTimeout(() => setToast((current) => (current === entry ? null : current)), 2600);
  }

  function handleAddSuggestedPiece(p: ProactiveEntry, piece: Item) {
    setDismissingEntries((m) => ({ ...m, [p.key]: { p, suggested: piece } }));
    setTimeout(() => {
      setDismissingEntries((m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== p.key)));
    }, 320);
    ajouterALaTenue(piece);
  }

  /**
   * Une pièce entre dans la tenue du jour — et SEULEMENT dans la tenue (addPieceToOutfit) : choisir une paire de la capsule pour
   * compléter un look ne l'ajoute pas au dressing. Toast avec « Annuler », le héros remonte avec son nouveau statut.
   */
  function ajouterALaTenue(piece: Item) {
    actions.addPieceToOutfit(piece.id);
    setRecentlyAddedId(piece.id);
    setTimeout(() => setRecentlyAddedId((current) => (current === piece.id ? null : current)), 1500);
    // "Ajouté à la tenue : {nom}" plutôt que "{nom} ajouté(e)" — le nom d'une
    // pièce catalogue est un texte libre dont le genre/nombre n'est jamais
    // fiable à deviner (contrairement à agreeColor/nounInfoOf, qui n'accordent
    // que la couleur d'après la catégorie/le sous-type structurés, jamais un
    // nom entier) ; cette forme reste grammaticalement correcte quel que soit
    // le nom de la pièce, sans jamais inventer un accord.
    // La tenue mise à jour se montre : le héros, juste au-dessus, remonte
    // dans la vue avec sa nouvelle composition et son statut.
    document.getElementById("tenue-du-jour")?.scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(`✓ Ajouté à la tenue : ${piece.name}`, () => {
      actions.removePieceFromOutfit(piece.id);
      setToast(null);
    });
  }

  // Pool de résolution de la tenue affichée (recette 24/08/2026, retour
  // d'exploration) — en mode exploration, state.outfit contient des ids
  // tirés de la capsule du style exploré, jamais de wardrobePool (profil).
  // Même construction que CapsuleScreen (computeDefaultCapsule sur un profil
  // temporaire), jamais wardrobePool/profile.styles touchés ; displayPool
  // retombe sur wardrobePool à l'identique dès que exploredStyleId est null.
  const exploredCapsulePool = useMemo(() => {
    if (!state.exploredStyleId) return null;
    const exploredProfile = { ...profile, styles: [state.exploredStyleId] };
    // Doit rester identique au repli de `viewExploredOutfit` (store.tsx) : ce
    // pool ne sert qu'à RÉSOUDRE les ids que le store a tirés, les deux
    // doivent donc désigner la même capsule. Météo à défaut de choix explicite.
    const season = state.capsuleSeason || saisonCapsuleDuJour(weather.temp);
    return computeDefaultCapsule(exploredProfile, weather, state.suggestedExcluded, season, vestiairePool);
  }, [state.exploredStyleId, profile, weather, state.suggestedExcluded, state.capsuleSeason, vestiairePool]);
  const displayPool = exploredCapsulePool ?? wardrobePool;
  // Repli de résolution stable (même correctif que HistoryScreen, 20/08/2026)
  // — state.outfit peut porter des ids qu'aucun des deux pools ne connaît :
  // "Voir cette tenue" depuis le Journal (viewItemOutfit) rejoue une entrée
  // d'historique enregistrée pendant l'exploration d'un autre style, dont les
  // pièces viennent de la capsule de ce style-là ; une fois exploredStyleId
  // retombé à null, displayPool vaut wardrobePool et n'en trouve aucune, d'où
  // une tenue affichée vide. Repli seulement : displayPool reste prioritaire,
  // et le pool de suggestions (computeLookScore) n'est pas élargi pour autant.
  const resolveFallback = [...state.items, ...vestiairePool];

  const outfitPieces = (state.outfit || [])
    .map((id) => displayPool.find((i) => i.id === id) ?? resolveFallback.find((i) => i.id === id))
    .filter((it): it is NonNullable<typeof it> => Boolean(it));
  // "Enregistrer cette tenue" (recette 23/08/2026) — atterrit dans Dressing →
  // Mes looks, mais à la différence de "Créer un look" (dressing réel
  // uniquement), garde la tenue du jour telle quelle : pièces possédées et
  // suggestions capsule peuvent s'y mélanger.
  /*
   * LA TENUE ET SA COUCHE EXTÉRIEURE (04/11/2026, coucheExterieure.ts) : le manteau ajouté par le froid se montre à part, dans
   * « Pour l'extérieur » ; le flat lay, le nombre de pièces, la provenance, « Porter » et « Enregistrer » ne portent que sur le look.
   * La température n'est prise que si elle est RÉELLE : aujourd'hui, hors valeurs par défaut ; un autre jour, sa prévision. Sans
   * elle, rien n'est séparé (le manteau reste dans le look, comme avant) : aucune recommandation « selon la météo » sans météo.
   */
  const tempReelle = temperatureReelle({ decalage, sourceMeteo, tempDuJour: weather.temp, prevue: jourConsulte.meteoPrevue?.temp, minDuJour: jourConsulte.minDuJour });
  const tempMinimale = temperatureEstMinimale({ decalage, sourceMeteo, minDuJour: jourConsulte.minDuJour });
  // Les manteaux que le moteur admet ici (même appel que « Changer cette pièce ») : sous 22 °C hors maison depuis le 17/11/2026
  // (avant : par le froid seulement), pour proposer un manteau quand la tenue n'en a pas (04/11/2026). « Voir une autre proposition » fait passer un autre de ces candidats devant.
  const [manteauChoisi, setManteauChoisi] = useState<number | null>(null);
  // À la maison (Cocooning, Télétravail), ni manteau à part ni manteau proposé (17/11/2026, arbitré).
  const chezSoi = estContexteMaison(state.occasion || "all", state.workMode);
  const candidatsManteau = useMemo(() => {
    if (tempReelle == null || chezSoi) return [];
    const c = manteauxPourLaCouche(outfitPieces, displayPool, -1, state.occasion || "all", state.workMode, state.dateContext, meteoDuJour, tempReelle);
    const choisi = c.find((i) => i.id === manteauChoisi);
    return choisi ? [choisi, ...c.filter((i) => i.id !== choisi.id)] : c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tempReelle, chezSoi, state.outfit, displayPool, state.occasion, state.workMode, state.dateContext, meteoDuJour, manteauChoisi]);
  // Les manteaux de la CAPSULE admis pour la tenue (12/11/2026, R-B25 arbitré) : proposés quand le manteau de la tenue est plus court que
  // sa veste et que le dressing n'en a pas d'assez long ; sinon « Pour finaliser ta tenue » (separerCoucheExterieure).
  // « Voir une autre proposition » fait passer le manteau choisi devant, de la capsule comme du dressing.
  const candidatsCapsule = useMemo(() => {
    if (tempReelle == null || chezSoi) return [];
    const c = manteauxPourLaCouche(outfitPieces, defaultCapsule, -1, state.occasion || "all", state.workMode, state.dateContext, meteoDuJour, tempReelle);
    const choisi = c.find((i) => i.id === manteauChoisi);
    return choisi ? [choisi, ...c.filter((i) => i.id !== choisi.id)] : c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tempReelle, chezSoi, state.outfit, defaultCapsule, state.occasion, state.workMode, state.dateContext, meteoDuJour, manteauChoisi]);
  // À LA MAISON, UNE COUCHE EN PLUS (02/12/2026, coucheEnPlus) : les couches proposables quand la tenue n'en a pas — le dressing, puis la
  // capsule ; « Voir une autre proposition » fait passer la choisie devant, comme pour un manteau.
  const candidatsCouche = useMemo(() => {
    if (tempReelle == null || !chezSoi) return [];
    const occ = state.occasion || "all";
    const c = [
      ...couchesPourLaMaison(outfitPieces, displayPool, occ, state.workMode, state.dateContext, meteoDuJour, tempReelle),
      ...couchesPourLaMaison(outfitPieces, defaultCapsule, occ, state.workMode, state.dateContext, meteoDuJour, tempReelle),
    ];
    const choisi = c.find((i) => i.id === manteauChoisi);
    return choisi ? [choisi, ...c.filter((i) => i.id !== choisi.id)] : c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tempReelle, chezSoi, state.outfit, displayPool, defaultCapsule, state.occasion, state.workMode, state.dateContext, meteoDuJour, manteauChoisi]);
  const {
    principal: piecesDuLook,
    exterieur,
    suggere: exterieurSuggere,
    remplace: manteauRemplace,
    conseilManteauPlusLong,
    nature: natureExterieur,
  } = separerCoucheExterieure(
    outfitPieces,
    // UNE TENUE D'ÉVÈNEMENT DE L'ÉDITION FÊTES (10/12/2026, demandé : « je n'ai pas besoin de manteau dans ces tenues de fêtes ») : ni
    // manteau ni conseil pour l'extérieur.
    evenement ? null : tempReelle,
    evenement ? [] : candidatsManteau,
    evenement ? [] : candidatsCapsule,
    chezSoi,
    evenement ? [] : candidatsCouche
  );
  const [exterieurOuvert, setExterieurOuvert] = useState(false);
  // « Je le porte aussi » : le manteau n'est compté comme porté que si on le choisit. Revient à non à chaque nouveau manteau.
  const [porterPour, setPorterPour] = useState<number | null>(null);
  const porterExterieur = exterieur != null && porterPour === exterieur.id;
  // Un manteau seulement PROPOSÉ n'est pas dans la tenue : rien à exclure ; le porter l'y ajoute (« Je le porte aussi »).
  // Le manteau trop court qu'une proposition remplace (R-B25) ne se compte jamais d'office.
  const saufIds = [...(exterieur && !exterieurSuggere && !porterExterieur ? [exterieur.id] : []), ...(manteauRemplace ? [manteauRemplace.id] : [])];
  const sauf = saufIds.length ? saufIds : undefined;
  /**
   * PORTÉE AUJOURD'HUI (09/12/2026, brief « état du CTA Porter cette tenue ») : lue dans le Journal, daté et rechargé au démarrage
   * (tenuePorteeLe) — l'état survit à la navigation et à la fermeture de l'app, revient à « Porter » le lendemain ou pour une autre tenue.
   * `outfitValidated` couvre l'instant du clic, tant que le Journal du jour a bien une entrée.
   */
  const maintenantPorte = new Date().getTime();
  const porteeDuJour =
    decalage === 0 &&
    (tenuePorteeLe(state.history, state.outfit, maintenantPorte, saufIds) || (state.outfitValidated && porteeLe(state.history, maintenantPorte) != null));
  const porterLaTenue = () => {
    if (porteeDuJour) return;
    actions.wearOutfitToday(sauf);
    // En haut de l'écran (16/12/2026, demandé) : le bas porte la barre et le bouton +, le message les couvrait.
    afficherToast(t("Ta tenue du jour est enregistrée !"), undefined, undefined, { enHaut: true });
  };
  // Une proposition qui remplace un manteau trop court n'a pas d'autre proposition : les autres candidats n'ont pas de longueur connue.
  const autresExterieurs = exterieur && natureExterieur === "couche"
    ? (exterieurSuggere
        ? candidatsCouche
        : couchesPourLaMaison(piecesDuLook, [...displayPool, ...defaultCapsule], state.occasion || "all", state.workMode, state.dateContext, meteoDuJour, tempReelle)
      ).filter((c) => c.id !== exterieur.id && !outfitPieces.some((p) => p.id === c.id))
    : exterieur && !manteauRemplace
    ? autresManteaux(
        exterieurSuggere
          ? [...candidatsManteau, ...candidatsCapsule]
          : manteauxPourLaCouche(outfitPieces, displayPool, exterieur.id, state.occasion || "all", state.workMode, state.dateContext, meteoDuJour, tempReelle),
        outfitPieces,
        exterieur
      )
    : [];
  const outfitIds = piecesDuLook.map((it) => it.id);
  // Les retours sur les accords de saison : l'appareil d'abord (il répond tout de suite), puis le compte
  // (table accord_retours, 0047) pour les retrouver d'un appareil à l'autre. Les accords écartés sont lus
  // à l'entrée de l'écran : « Pas pour moi » laisse la card en place jusqu'à la prochaine visite, elle ne
  // disparaît pas sous les doigts. Le compte ne modifie cette liste que si rien n'a encore été touché.
  const [retoursAccords, setRetoursAccords] = useState<TableRetours>(() => lireRetours(userId));
  const [accordsEcartesALEntree, setAccordsEcartesALEntree] = useState(() => accordsEcartes(lireRetours(userId)));
  const retourDonne = useRef(false);
  useEffect(() => {
    if (!userId) return;
    let annule = false;
    lireRetoursDuCompte(userId).then((compte) => {
      if (annule || !compte) return;
      const { fusion, aEnvoyer } = fusionnerRetours(lireRetours(userId), compte);
      ecrireRetours(userId, fusion);
      setRetoursAccords(fusion);
      if (!retourDonne.current) setAccordsEcartesALEntree(accordsEcartes(fusion));
      void envoyerRetoursAuCompte(userId, aEnvoyer);
    });
    return () => {
      annule = true;
    };
  }, [userId]);
  const donnerRetourAccord = (cle: string, retour: RetourAccord): RetourAccord | undefined => {
    retourDonne.current = true;
    const suite = basculerRetour(retoursAccords, cle, retour);
    setRetoursAccords(suite);
    ecrireRetours(userId, suite);
    if (userId) void ecrireRetourDuCompte(userId, cle, suite[cle] ?? null);
    return suite[cle];
  };
  const conseilCouleurDuJour = conseilCouleur(outfitPieces, saisonCalendairePour(dateConsultee), colorimetrieMoteur(profile.colorimetrie), accordsEcartesALEntree);
  const canSaveOutfit = outfitIds.length >= 2;
  const outfitKey = [...outfitIds].sort((a, b) => a - b).join(",");
  const isOutfitSaved =
    canSaveOutfit &&
    state.savedLooks.some((l) => l.source === "saved" && [...l.pieceIds].sort((a, b) => a - b).join(",") === outfitKey);

  // Génération automatique des visuels manquants (recette 18/08/2026) : dès
  // qu'une pièce du catalogue est affichée dans "La combinaison" sans photo
  // réelle/affiliée/générée, on déclenche sa génération — jamais pour une
  // pièce déjà pourvue (cf. requestCatalogImage, garde côté store) ni pour
  // le catalogue statique de secours (cf. ensureCatalogImage).
  useEffect(() => {
    outfitPieces.forEach((it) => {
      if (
        resolveItemImage(it).kind === "placeholder" &&
        it.imageStatus !== "generating" &&
        it.imageStatus !== "error" &&
        it.imageStatus !== "invalid"
      ) {
        actions.requestCatalogImage(it.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.outfit]);

  // Correctif 23/08/2026 (signalé : "100% ton dressing" affiché alors que
  // l'empty state parle de capsule juste en dessous) — suggestedCount === 0
  // est trivialement vrai sur une tenue VIDE (0 pièce suggérée sur 0 pièce
  // au total), donc l'ancien calcul retombait sur "dressing_complet" par
  // défaut plutôt que de refléter l'absence réelle de tenue. Le badge n'a
  // plus aucun sens à afficher quand il n'y a rien à décrire : recomputed
  // à null explicitement, et le bloc entier est masqué au rendu (cf. plus
  // bas, section "état vide" du brief design).
  const suggestedCount = piecesDuLook.filter((it) => isCatalogId(it.id)).length;
  /*
   * Le badge de mode (« Tes pièces + suggestions », « 100% ton dressing »,
   * « Capsule <saison> ») est retiré le 22/09/2026 — remplacé, pas oublié.
   * Il disait la même chose que les badges de provenance posés sur le look,
   * en moins précis : un mode global là où l'on peut compter les pièces. Sa
   * séparation dressing/capsule, elle, survit intacte — `suggestedCount`
   * ci-dessus alimente désormais `provenance`.
   */

  /**
   * PROVENANCE DES PIÈCES — d'où vient vraiment cette tenue.
   *
   * Même séparation que le badge de mode ci-dessus : `isCatalogId` distingue
   * une pièce réellement possédée d'une suggestion de la capsule. Rien de
   * nouveau n'est calculé, seule la formulation change — de « Tes pièces +
   * suggestions », qui décrit un mode, à un décompte qui dit ce que
   * l'utilisatrice possède.
   *
   * Le dressing passe toujours en premier, y compris quand il n'apporte
   * qu'une pièce : c'est la hiérarchie du produit, pas un tri par quantité.
   * Aucune tenue affichée = aucune provenance, jamais un « 0 pièce ».
   */
  const provenance = (() => {
    const total = piecesDuLook.length;
    if (!total) return null;
    const capsule = suggestedCount;
    const dressing = total - capsule;
    const deux = dressing > 0 && capsule > 0;
    const lignes: { cle: string; glyphe: string; texte: string }[] = [];
    if (dressing > 0)
      lignes.push({ cle: "dressing", glyphe: "◔", texte: deux ? t("{n} de ton dressing", { n: dressing }) : tn(dressing, "{n} pièce de ton dressing", "{n} pièces de ton dressing") });
    if (capsule > 0)
      lignes.push({ cle: "capsule", glyphe: "⬚", texte: deux ? t("{n} de ta capsule", { n: capsule }) : tn(capsule, "{n} pièce de ta capsule", "{n} pièces de ta capsule") });
    if (!lignes.length) return null;
    /*
     * UNE SEULE SOURCE : la phrase s'ouvre (22/09/2026). « Une sélection de
     * 5 pièces de ta capsule » vaut mieux qu'un décompte sec quand le
     * dressing est vide — la capsule est une porte d'entrée dans la valeur du
     * produit, pas un pis-aller. Deux sources : on garde les deux lignes
     * nues, « une sélection de » répété deux fois se lirait comme un bégaiement.
     */
    // Compactes depuis le 30/10/2026 : les deux pastilles et « Autre tenue » tiennent sur une ligne (demandé). « 3 de ton dressing »,
    // « 1 de ta capsule » ; une seule source garde son nombre de pièces, sans « Une sélection de ».
    return lignes;
  })();

  // LA SIGNATURE STYLISTIQUE (12/11/2026, brief, 3C) : seulement des textes que l'app produit déjà, à partir de l'occasion choisie, de son
  // contexte (journée de travail, rendez-vous) et de la température réelle du jour (qualificatifLook ; sans météo réelle, rien n'est dit
  // d'elle). Aucun score, aucun critère inventé.
  const occasionSignature = (state.occasion || "all") as OccasionKey;
  const signature =
    piecesDuLook.length > 0 && !planApplique
      ? {
          // Le bloc éditorial des tenues recommandées (12/11/2026, editorialLook.ts) : le style réel du look, puis sa pertinence pour
          // l'occasion — plus le titre fixe de l'occasion ni la phrase de la météo, déjà sur la ligne du jour.
          accroche: titreEnLigne(texteEditorialLook(piecesDuLook, occasionSignature, state.workMode, state.dateContext).titre),
          phrase: texteEditorialLook(piecesDuLook, occasionSignature, state.workMode, state.dateContext, styleDuLook(piecesDuLook, profile.styles, profile.gender)).phrase,
        }
      : null;

  // Ce qui manque : ce que le moteur a signalé (outfitMissingCats) ; à
  // défaut, la structure minimale du moteur appliquée à la tenue affichée
  // (27/09/2026) — une tenue modifiée ou rejouée depuis un autre écran
  // n'arrive pas toujours avec les manques de son tirage. Signalé : robe +
  // sac affichés « Recommandé » sans un mot sur les chaussures.
  // Relus sur les pièces affichées depuis le 14/10/2026 (manquesActuels) : une paire choisie dans « Compléter la tenue » fait tomber
  // le manque « chaussures » signalé par le tirage, et la tenue revient à l'état complet.
  const categoriesAbsentes = manquesActuels(state.outfitMissingCats, categoriesManquantes(outfitPieces), outfitPieces.length);
  const missingText = missingSuggestionText(categoriesAbsentes);
  // DES CHAUSSURES QUI MANQUENT (14/10/2026, demandé) : elles ne font plus l'objet d'une carte « À compléter » sous le hero ; le hero les
  // montre en silhouette, comme l'écran de chargement, avec la phrase « Il te manque une paire de chaussures pour ce look ». Les autres
  // manques (haut, bas, chaud…) gardent leur carte. `missingText` reste complet : le statut de la tenue (« à compléter ») en dépend.
  // R-S25 (01/11/2026) : en soirée, une femme ne se voit proposer que des paires habillées pour compléter la tenue — la même règle
  // que le tirage, qui laisse la paire manquante plutôt que d'en mettre une autre.
  const pairePourLaSoiree = (it: Item) => !(profile.gender === "femme" && state.occasion === "soiree") || chaussureHabillee(it);
  const chaussuresManquantes = categoriesAbsentes.includes("chaussures") && outfitPieces.length > 0 && !state.outfitNoCompleteOutfit;
  const missingTextCarte = missingSuggestionText(categoriesAbsentes.filter((k) => k !== "chaussures"));
  // LES CHAUSSURES QUI POURRAIENT COMPLÉTER LA TENUE (14/10/2026, brief « Tenue incomplète ») : les candidates d'ajout du moteur —
  // candidatsDeRemplacement avec un id hors tenue, la fonction du remplacement d'une pièce : toutes ses règles (saison, occasion,
  // formalité, baskets en tenue habillée, pluie, chaussures d'été…), le dressing d'abord, puis l'accord avec le reste de la tenue
  // (harmonize). Aucune règle ni aucun score nouveaux ; vide si rien ne passe.
  const chaussuresDuStyle = chaussuresManquantes
    ? candidatsDeRemplacement(outfitPieces, displayPool, -1, "chaussures", state.occasion || "all", state.workMode, state.dateContext, meteoDuJour).filter(
        pairePourLaSoiree
      )
    : [];
  // PUIS D'AUTRES STYLES (14/10/2026, demandé) : les paires du catalogue que la capsule ne propose pas, du genre de l'utilisatrice, de
  // saison, jamais écartées (suggestionsAutresStyles.ts) — passées par les MÊMES règles de tenue. Après celles du dressing et de la
  // capsule, jamais à leur place.
  const chaussuresAutresStyles = chaussuresManquantes
    ? candidatsDeRemplacement(
        outfitPieces,
        piecesDAutresStyles(vestiairePool, "chaussures", {
          gender: profile.gender,
          dejaProposees: new Set(displayPool.map((i) => i.id)),
          exclues: state.suggestedExcluded,
          meteo: meteoDuJour,
        }),
        -1,
        "chaussures",
        state.occasion || "all",
        state.workMode,
        state.dateContext,
        meteoDuJour
      )
        .filter(pairePourLaSoiree)
        .slice(0, 6)
    : [];
  const chaussuresPossibles = [...chaussuresDuStyle, ...chaussuresAutresStyles];
  const idsAutresStyles = new Set(chaussuresAutresStyles.map((i) => i.id));
  /** La provenance dite sur la vignette : le style nommé pour une pièce d'un autre style. */
  const autreStyle = (it: Item) => (idsAutresStyles.has(it.id) ? (styleAffiche(it, profile.styles, profile.gender) ?? undefined) : undefined);
  // Arrivée par le « + » de la silhouette de l'accueil (13/11/2026, intentionTenue.ts) : la feuille s'ouvre d'elle-même.
  const [choixChaussuresOuvert, setChoixChaussuresOuvert] = useState(lireChoixChaussures);
  useEffect(() => oublierChoixChaussures(), []);
  // LES PAIRES PROPOSÉES ONT LEUR VISUEL (30/10/2026, signalé : les sabots d'intérieur, dont l'image avait été retirée pour être refaite,
  // restaient sans image) : comme les pièces de la tenue ci-dessus, une pièce du catalogue montrée sans visuel en déclenche la
  // génération — les vignettes de la rangée, et toutes celles de la feuille quand elle est ouverte. Même garde que plus haut.
  const pairesMontrees = choixChaussuresOuvert ? chaussuresPossibles : [...chaussuresDuStyle.slice(0, 4), ...chaussuresAutresStyles.slice(0, 4)];
  const clePairesMontrees = pairesMontrees.map((i) => i.id).join(",");
  useEffect(() => {
    pairesMontrees.forEach((it) => {
      if (resolveItemImage(it).kind === "placeholder" && it.imageStatus !== "generating" && it.imageStatus !== "error" && it.imageStatus !== "invalid") {
        actions.requestCatalogImage(it.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clePairesMontrees]);
  /** L'emplacement en pointillés et la phrase sous le flat lay : choisir parmi les paires possibles, sinon en ajouter une au dressing. */
  const completerChaussures = () => (chaussuresPossibles.length ? setChoixChaussuresOuvert(true) : actions.openAddForCategory("chaussures"));
  // Repli progressif de formalité (nouveau 21/08/2026, décidé) — calculé
  // par generateOutfitWithFallback (store.tsx), jamais recalculé ici :
  // bannière + badge distincts de missingText (rien ne manque, la
  // formalité est réduite).
  const formalityDowngraded = state.outfitFormalityDowngraded;
  // Repli d'occasion déclarée (22/09/2026, signalé : une robe déclarée pour
  // une occasion habillée proposée en Cocooning) — distinct du repli de
  // formalité : là, le registre baisse ; ici, c'est une règle posée par
  // l'utilisatrice elle-même qui a été élargie. Jamais les deux dans la même
  // phrase. Le libellé vient d'OCCASIONS, jamais réécrit ici.
  const occasionElargie = state.outfitOccasionRelachee;
  const autreTenueIndisponible =
    state.autreTenueIndisponible !== null && state.autreTenueIndisponible === clePrincipale(state.outfit, resolveFallback);
  const occasionLabelCourant = (OCCASIONS.find(([k]) => k === state.occasion)?.[1] ?? "").toLowerCase();
  const noCompleteOutfit = state.outfitNoCompleteOutfit;
  // Sans objet en Cocooning (R-B12) : veste/manteau déjà exclus du pool de génération.
  const vesteWithoutBase = state.occasion !== "cocooning" && violatesOuterwearRule(outfitPieces);

  // État vide (brief design 22/08/2026, "corriger l'état aucune tenue
  // trouvée") — wardrobePool ne connaît pas de "source" globale unique
  // (chaque catégorie utilise déjà tes pièces réelles si tu en as, sinon la
  // capsule, cf. store.tsx), donc "dressing" vs "capsule" ne peut pas être
  // un simple drapeau existant à relire tel quel. Heuristique honnête et
  // bon marché : si state.items contient au moins une pièce vêtement
  // réelle, le message parle de "ton dressing" (elle a de vraies pièces qui
  // ne suffisent pas encore pour cette occasion) ; sinon de "cette capsule"
  // (aucune pièce réelle, les suggestions par défaut ne couvrent pas cette
  // occasion). Jamais utilisée pour le badge de mode ci-dessus, qui décrit
  // la tenue affichée — sans objet ici puisqu'il n'y en a pas.
  const CLOTHING_LIKE_CATS = ["haut", "pull", "pantalon", "jean", "jupe", "short", "robe", "combinaison", "veste", "manteau"];
  const usesRealClothing = state.items.some((i) => CLOTHING_LIKE_CATS.includes(i.cat));
  const sourceLabel = usesRealClothing ? "ton dressing" : "cette capsule";

  // Raison structurée déjà calculée par le moteur (generateOutfitWithFallback,
  // logic.ts) — jamais un diagnostic recalculé/inventé ici, seulement mis en
  // mots. Cf. types.ts (OutfitFailureReason) pour ce que chaque valeur
  // garantit réellement.
  // Les textes sont sortis dans emptyStateCopy (src/lib/emptyStateCopy.ts) :
  // wording seul, testable hors rendu React. Les CONDITIONS de déclenchement
  // sont strictement inchangées — même raison du moteur, mêmes trois branches,
  // même repli sur "no_match" quand outfitFailureReason est null.
  const emptyStateBase = !noCompleteOutfit
    ? null
    : emptyStateCopy(state.outfitFailureReason ?? "no_match", sourceLabel);
  const emptyState = emptyStateBase && {
    ...emptyStateBase,
    onCta: emptyStateBase.ctaLabel ? actions.openAdd : null,
  };

  const dismissed = new Set(state.dismissedSuggestions || []);
  const lookScore = computeLookScore(
    outfitPieces,
    state.occasion || "all",
    paletteHexes(profile),
    profile.morphology,
    dismissed,
    meteoDuJour,
    state.workMode,
    state.dateContext,
    displayPool,
    colorimetrieMoteur(profile.colorimetrie)
  );

  // Union clés vivantes (lookScore.proactives) + clés en cours de
  // transition de sortie (dismissingEntries) — une suggestion qui vient
  // d'être résolue par un ajout sort de lookScore.proactives dès ce rendu ;
  // son dernier contenu connu (figé dans l'état au moment du clic, cf.
  // handleAddSuggestedPiece) reste affiché le temps de la transition
  // plutôt que de disparaître net. La donnée vivante prime toujours quand
  // elle existe encore. Calculé ici (pas dans une IIFE au fil du JSX) pour
  // rester une donnée de rendu ordinaire.
  const badges = outfitBadges({
    scoreBadge: lookScore.badge,
    formalityDowngraded,
    noCompleteOutfit,
  });

  const liveProactiveByKey = new Map(lookScore.proactives.map((p) => [p.key, p]));
  // UNE TOUCHE DE COULEUR, EN VRAIES PIÈCES (01/11/2026, demandé : « il faudrait faire des propositions de pièces dans le dressing ou
  // dans la capsule ; si un haut est choisi, l'utilisateur voit remplacer le haut de la tenue »). Les candidates du moteur
  // (candidatsDeRemplacement, toutes ses règles), de couleur affirmée (ni neutre ni métal, la règle du conseil R-S13), le dressing
  // d'abord : des hauts qui remplaceraient celui de la tenue, puis des bijoux, accessoires et sacs qui s'y ajouteraient.
  const toucheDemandee = liveProactiveByKey.has("color");
  const hautActuel = outfitPieces.find((i) => i.cat === "haut");
  const deCouleur = (i: Item) => Boolean(i.color) && !isNeutralColor(i.color) && !isMetallicFinish(i.color);
  const dressingDAbord = (a: Item, b: Item) => Number(isCatalogId(a.id)) - Number(isCatalogId(b.id));
  const touchesDeCouleur = toucheDemandee
    ? [
        ...(hautActuel
          ? candidatsDeRemplacement(outfitPieces, displayPool, hautActuel.id, "haut", state.occasion || "all", state.workMode, state.dateContext, meteoDuJour)
              .filter((i) => i.cat === "haut" && deCouleur(i))
              .sort(dressingDAbord)
              .slice(0, 4)
          : []),
        ...candidatsDeRemplacement(outfitPieces, displayPool, -1, "accessoire", state.occasion || "all", state.workMode, state.dateContext, meteoDuJour)
          .filter((i) => ["bijou", "accessoire", "sac"].includes(i.cat) && deCouleur(i) && !outfitPieces.some((o) => o.id === i.id))
          .sort(dressingDAbord)
          .slice(0, 4),
      ]
    : [];
  const choisirTouche = (it: Item) => {
    if (it.cat !== "haut" || !hautActuel) return ajouterALaTenue(it);
    const ancien = hautActuel;
    actions.remplacerDansTenue(ancien.id, it.id);
    setRecentlyAddedId(it.id);
    setTimeout(() => setRecentlyAddedId((current) => (current === it.id ? null : current)), 1500);
    document.getElementById("tenue-du-jour")?.scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(`✓ Haut remplacé : ${it.name}`, () => {
      actions.remplacerDansTenue(it.id, ancien.id);
      setToast(null);
    });
  };

  /**
   * OÙ EN EST LA TENUE (27/09/2026, parcours « Compléter la tenue ») — lu sur
   * le moteur, jamais une règle nouvelle (cf. statutTenue.ts) : à compléter
   * si un manque existe, un ajout conseillé si une suggestion propose une
   * pièce précise, complète sinon.
   */
  const ajoutsConseilles = lookScore.proactives.filter(
    (p) => p.suggestedId != null && displayPool.some((i) => i.id === p.suggestedId) && !(p.key === "veste_soir" && exterieur != null)
  ).length;
  const statut = statutTenue({
    nbPieces: piecesDuLook.length,
    piecesManquantes: piecesStructurellesManquantes(categoriesAbsentes),
    complete: !missingText && !vesteWithoutBase && isCompleteOutfit(outfitPieces),
    ajoutsConseilles,
    vientDEtreCompletee: recentlyAddedId != null,
  });
  // « Recommandé » ne se lit pas à côté de « À compléter » : la pastille de
  // score est masquée tant qu'un manque existe (le score, lui, est inchangé).
  const badgesAffiches = statut.cle === "a_completer" ? badges.filter((b) => b !== "recommande") : badges;

  // LA VESTE CONSEILLÉE PAR TEMPS FRAIS, DANS LE HERO (14/10/2026, demandé) : la pièce proposée par « veste_soir » est posée dans la
  // composition, estompée, avec un « + » qui l'ajoute — la carte « À prévoir » correspondante ne s'affiche plus dessous.
  // Pas de conseil quand un manteau est déjà proposé « Pour l'extérieur » (04/11/2026, demandé : « pas la peine de suggérer le manteau si on
  // le met toujours dans la strate extérieure ») : ni pièce estompée, ni silhouette à ajouter, ni carte « À prévoir ».
  const coucheDejaDehors = exterieur != null;
  // La température qui décide de la couche : celle du soir quand la prévision la donne (comme « veste_soir », computeLookScore).
  const tempCouche = meteoDuJour.tempSoir ?? meteoDuJour.temp;
  // Par le froid du soir, sans manteau adapté dans le dressing : un manteau de la CAPSULE (12/11/2026, demandé), jamais une veste.
  const manteauxCapsuleSoir =
    tempCouche < SEUIL_MANTEAU && outfitPieces.length
      ? manteauxPourLaCouche(outfitPieces, defaultCapsule, -1, state.occasion || "all", state.workMode, state.dateContext, meteoDuJour, tempCouche)
      : [];
  const conseilVeste = (() => {
    const p = liveProactiveByKey.get("veste_soir");
    if (coucheDejaDehors || !p || dismissingEntries["veste_soir"]) return null;
    const piece = p.suggestedId != null ? displayPool.find((i) => i.id === p.suggestedId) : manteauxCapsuleSoir[0];
    return piece ? { p, piece } : null;
  })();
  // LE PULL SUR LA CHEMISE, DANS LE HERO (10/12/2026, demandé : « affiche le conseil directement dans la composition avec un + ») : comme
  // la veste ci-dessus, le pull proposé par R-S40 (« pull_chemise ») est posé dans la composition, estompé, avec un « + » qui l'ajoute.
  // L'encart de conseil reste dessous (10/12/2026, demandé : « ajoute un encart de conseil »), sans la pièce, avec « Touche le + pour
  // l'ajouter. ». Le + n'est dessiné que si la composition peut poser le pull (FlatLayCapsela : sans visuel, une pièce n'est posée que
  // si aucune pièce de la tenue n'en a) : sinon, ni + ni phrase sur le +, l'encart garde la pièce et son bouton « Ajouter à la tenue ».
  const conseilPull = (() => {
    const p = liveProactiveByKey.get("pull_chemise");
    if (!p || dismissingEntries["pull_chemise"] || p.suggestedId == null) return null;
    const piece = displayPool.find((i) => i.id === p.suggestedId);
    if (!piece) return null;
    const poseDansLaComposition = Boolean(resolveHeroImage(piece).url) || !piecesDuLook.some((it) => resolveHeroImage(it).url);
    return poseDansLaComposition ? { p, piece } : null;
  })();
  // SANS VESTE À PROPOSER (14/10/2026, demandé, capture d'une tenue Cérémonie) : aucune veste du dressing ni de la capsule n'atteint le
  // niveau de formalité, donc « veste_soir » n'a pas de pièce. Le conseil passe quand même dans le hero : une silhouette de veste avec
  // un « + » qui ouvre l'ajout d'une veste au dressing — plutôt qu'une carte « À prévoir » sans rien à ajouter.
  const vesteAAjouter =
    !coucheDejaDehors && !conseilVeste && !noCompleteOutfit && liveProactiveByKey.has("veste_soir") && !dismissingEntries["veste_soir"];
  // Tant qu'une paire manque, « Compléter la tenue » ne montre que ce qui la complète (14/10/2026) : les conseils de style (touche de
  // couleur, layering) reviennent dès que la tenue est complète, avec leur « Ignorer » inchangé.
  const proactiveKeys = Array.from(new Set([...lookScore.proactives.map((p) => p.key), ...Object.keys(dismissingEntries)])).filter(
    (k) => !((conseilVeste || vesteAAjouter || coucheDejaDehors) && k === "veste_soir") && !chaussuresManquantes
  );
  // Par le froid (sous SEUIL_MANTEAU, 19/10/2026), la pièce à ajouter est un manteau, pas une veste.
  const coucheAAjouter = tempCouche < SEUIL_MANTEAU ? ("manteau" as const) : ("veste" as const);
  const fantomesHero = [...(chaussuresManquantes ? (["chaussures"] as const) : []), ...(vesteAAjouter ? [coucheAAjouter] : [])];
  const aCompleter = !noCompleteOutfit && (proactiveKeys.length > 0 || Boolean(missingTextCarte) || vesteWithoutBase || chaussuresManquantes);

  // pb-safe-nav (correctif 20/08/2026) remplace pb-24 : réserve la hauteur
  // réelle de la navigation basse + safe-area-inset-bottom + marge de
  // confort (globals.css), jamais une valeur arbitraire — pour que "Porter
  // cette tenue"/"Demander un avis à un proche" restent toujours
  // entièrement visibles au-dessus de TabBar, quel que soit l'écran/
  // l'encoche/la barre de gestes.
  // UN GLISSEMENT CHANGE D'OCCASION (01/11/2026, demandé), n'importe où sur l'écran SAUF sur ce qui défile déjà à l'horizontale (onglets
  // d'occasion, rangée des pièces…), un champ, ou une feuille ouverte par-dessus : là, le doigt garde son rôle. Décision : glissementOccasion.ts.
  const debutGlissement = useRef<{ x: number; y: number; t: number } | null>(null);
  const surDebutGlissement = (e: React.TouchEvent) => {
    const cible = e.target as HTMLElement;
    const exclu = cible.closest('.overflow-x-auto, input, textarea, select, [role="dialog"], [data-sans-glissement]');
    debutGlissement.current = exclu || e.touches.length !== 1 ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  };
  const surFinGlissement = (e: React.TouchEvent) => {
    const d = debutGlissement.current;
    debutGlissement.current = null;
    if (!d) return;
    const toucher = e.changedTouches[0];
    const sens = sensDuGlissement(toucher.clientX - d.x, toucher.clientY - d.y, Date.now() - d.t);
    if (sens) actions.setOccasion(occasionVoisine(OCCASIONS.map(([k]) => k), state.occasion, sens));
  };

  // Le remplacement d'une pièce de la tenue du jour : une seule configuration pour le flat lay, la grille et ⇄ (13/11/2026).
  const configTenue = {
    look: piecesDuLook,
    contexte: contexteRemplacement,
    dressing: state.items,
    suggestions: defaultCapsule,
    appliquer: (a: number, n: number) => {
      actions.remplacerDansTenue(a, n);
      return true;
    },
  };

  // LES BLOCS DE LA PAGE (18/11/2026), nommés pour être disposés autrement par les maquettes (disposition) : la page par défaut les
  // pose exactement comme avant, dans le même ordre.
  const enteteCarte = (
    <>
          {/* STATUT ET CHANGEMENT (27/09/2026). En tête de la card : où en
              est la tenue, puis « Autre tenue », remonté du pied de card —
              une action de changement, pas un CTA de même rang que
              « Porter cette tenue ». Hors de la zone à hauteur fixe. */}
          <div className="flex-shrink-0 flex items-center justify-between gap-3 min-h-[32px]">
            {/* TENUE PLANIFIÉE (option C) : l'étiquette dit d'où vient la
                tenue, et le bouton de changement revient à la proposition de
                Capsela — sans passer par le quota d'« Autre tenue », ce n'est
                pas une alternative demandée. */}
            <span className="t-label" aria-live="polite" style={{ color: statut.cle === "a_completer" && !planApplique ? "var(--color-ink-soft)" : "var(--color-ink)" }}>
              {(planApplique || statut.cle === "complete") && <span aria-hidden="true">✦ </span>}
              {/* « TA SÉLECTION DU JOUR · N PIÈCES » (12/11/2026, brief « Optimisation UX/UI – Ma tenue du jour », 3A) : le nombre de pièces
                  du look (sans le manteau à part). Une tenue à compléter garde son statut (« À compléter · 3/4 pièces ») : il dit ce qui manque. */}
              {planApplique
                ? estPlanValise(planApplique.plan.id)
                  ? t("Tenue de ta valise")
                  : t("Ta tenue planifiée")
                : statut.cle === "a_completer"
                  ? statut.libelle
                  : evenement
                    ? tn(piecesDuLook.length, "Ta sélection · {n} pièce", "Ta sélection · {n} pièces")
                    : tn(piecesDuLook.length, "Ta sélection du jour · {n} pièce", "Ta sélection du jour · {n} pièces")}
            </span>
            {/* « RECOMMANDÉ » EN TÊTE, à la place d'« Autre tenue » (30/10/2026, demandé), qui passe sur la ligne de la provenance. */}
            {badgesAffiches.length > 0 && (
              <span className="flex-shrink-0 flex items-center gap-[6px]">
                {badgesAffiches.map((key) =>
                  key === "recommande" ? (
                    <Badge key={key} tone="surTerracotta" taille="s">
                      {t(BADGE_RECOMMANDE)}
                    </Badge>
                  ) : (
                    <Badge key={key} tone="surTerracottaContour" taille="s">
                      {t(BADGE_REGISTRE)}
                    </Badge>
                  )
                )}
              </span>
            )}
          </div>
          {/* LE PLAN D'OÙ VIENT LA TENUE (14/10/2026) : « Voir le look » d'un look planifié mène ici, comme celui des autres slides ; la fiche du
              plan (lieu, moment, modifier, supprimer) reste à un appui, dans Planifier, et revient ici. */}
          {planApplique && (
            <div className="flex-shrink-0 flex items-baseline justify-between gap-3 mb-[8px]">
              <span className="text-[13px] text-ink truncate">{titreDuPlan(planApplique.plan)}</span>
              <button onClick={() => actions.ouvrirPlan(planApplique.plan, "tenues")} className="flex-shrink-0 text-[12px] text-sand-text underline underline-offset-[3px] cursor-pointer">
                {estPlanValise(planApplique.plan.id) ? t("Voir la valise") : t("Voir le plan")}
              </button>
            </div>
          )}
          {/* Ce que la météo du jour dit de la tenue planifiée (choisie sur une
              prévision) : un constat, jamais un changement d'office. */}
          {planApplique?.alerte && (
            <div className="flex-shrink-0 text-[12.5px] leading-[1.4] mb-[8px]" style={{ color: "var(--color-ink-soft)", textWrap: "pretty" }}>
              {planApplique.alerte.message}
            </div>
          )}
    </>
  );
  const planche = (
    <>
            {/* En planche depuis le 30/09/2026, comme l'accueil et la tenue
                planifiée : la même silhouette sur les trois heros. */}
            <div className="absolute inset-y-0 left-2 right-2">
              <FlatLayCapsela items={piecesDuLook} context="look-detail" layoutSeed={clePieces(piecesDuLook.map((p) => p.id)).join(",")} fantomes={fantomesHero} onFantome={(cat) => (cat === "chaussures" ? completerChaussures() : actions.openAddForCategory(cat))} onPiece={(it) => remplacement.ouvrir(it, configTenue)} ajouts={[
                ...(conseilVeste ? [{ item: conseilVeste.piece, onAjouter: () => handleAddSuggestedPiece(conseilVeste.p, conseilVeste.piece) }] : []),
                ...(conseilPull ? [{ item: conseilPull.piece, onAjouter: () => handleAddSuggestedPiece(conseilPull.p, conseilPull.piece) }] : []),
              ]} />
            </div>
    </>
  );
  const signatureBloc = (
    <>
            {/* LA SIGNATURE STYLISTIQUE (12/11/2026, brief, 3C) : une accroche et une phrase, sous le flat lay. Rien d'inventé : l'accroche est
                le titre éditorial de l'occasion (titreEditorialOccasion, celui des idées de tenues), la phrase dit pour quoi la tenue est
                pensée (sousTitreLookDuJour) et ce que la météo du jour en dit (qualificatifLook, seulement quand la température est réelle). */}
            {signature && (
              <div className="px-[6px] mb-[8px]">
                {/* La pertinence derrière le « i » du titre (12/11/2026, PourquoiCetteTenue), jamais ouverte d'office. */}
                <div className="relative t-titre-ligne text-ink">
                  {signature.accroche}
                  <PourquoiCetteTenue texte={signature.phrase} />
                </div>
              </div>
            )}
    </>
  );
  // LA RECOMMANDATION MÉTÉO À PART (18/11/2026) : séparée des autres informations pour que l'écran d'essai puisse la présenter en ligne,
  // en carte ou en bandeau (PourLExterieur, `forme`). La page par défaut la pose en ligne, au même endroit qu'avant.
  const aRecoMeteo = Boolean((exterieur && tempReelle != null) || (!exterieur && conseilManteauPlusLong));
  const recoMeteo = (forme: "ligne" | "carte" | "bandeau" = "ligne") => (
    <>
            {/* POUR L'EXTÉRIEUR (04/11/2026, « Séparer la tenue principale du manteau ») : sous le flat lay, entre deux filets, une ligne
                secondaire — jamais une seconde grande carte, jamais dans les pièces du look. La même formulation que l'accueil et Planifier
                (12/11/2026, demandé : « la formulation doit rester la même pour toute l'application »). */}
            {exterieur && tempReelle != null && (
              <div className={forme === "ligne" ? "mb-[6px]" : ""}>
                <PourLExterieur piece={exterieur} temperature={tempReelle} quand={decalage === 0 ? "aujourd'hui" : "prévus"} onClick={() => setExterieurOuvert(true)} forme={forme} minimale={tempMinimale} nature={natureExterieur} note={natureExterieur === "couche" ? null : phraseManteauTropLeger(state.items, tempReelle, momentDeLaCouche({ decalage, occasion: state.occasion }))} />
              </div>
            )}
            {!exterieur && conseilManteauPlusLong && (
              <div className={forme === "ligne" ? "mb-[6px]" : ""}>
                <ConseilManteauPlusLong />
              </div>
            )}
    </>
  );
  const infosComplementaires = (
    <>
            {/* PROVENANCE — sur sa propre ligne sous le look, jamais PAR-DESSUS.
                La maquette les pose en surimpression en bas à gauche du
                flat-lay. Essayé, capturé : à 390 px, les ballerines
                disparaissent derrière « 3 pièces de ton dressing » et le sac
                est à moitié couvert. Une composition n'a pas de zone vide
                garantie — ses pièces se placent selon leur nombre et leur
                catégorie, donc aucun coin n'est sûr. Les badges prennent leur
                propre ligne sous la composition : ils se lisent toujours en
                même temps que le look, sans jamais en cacher une pièce. (Le
                panneau crème qui les entourait est parti le 23/09 ; la
                contrainte, elle, tient toujours — elle porte sur la
                superposition, pas sur la surface.) Corrigé en supprimant la contrainte, pas en
                déplaçant les badges vers un autre coin — le coin suivant
                aurait été couvert par une autre tenue.

                Comptée depuis la composition réelle (isCatalogId, la même
                séparation qu'utilisait déjà le badge de mode), jamais écrite
                en dur. Le badge capsule ne s'affiche que s'il y a vraiment une
                pièce de capsule : une tenue entièrement issue du dressing n'en
                montre qu'un. */}
            {/* LE SOIR D'UN ÉVÈNEMENT N'EST PAS CE SOIR (16/12/2026, signalé sur un look du repas de Noël : « il va faire frais ce soir, mais
                quel soir ? »). La météo du jour consulté n'est pas celle de l'évènement : les looks des fêtes sont composés sur une
                journée d'hiver type (FetesScreen). Le conseil parle donc des soirées d'hiver, sans rien affirmer d'un soir précis. */}
            {conseilVeste && (
              <div className="mt-[4px] px-[6px] text-[12.5px] leading-[1.4]" style={{ color: "var(--color-ink-soft)", textWrap: "pretty" }}>
                {t("{debut} : appuie sur + pour ajouter {piece}.", { debut: evenement ? t("Les soirées d'hiver sont fraîches") : majuscule(fraicheurDuSoir(meteoDuJour)), piece: conseilVeste.piece.name.toLowerCase() })}
              </div>
            )}
            {vesteAAjouter && (
              <div className="mt-[4px] px-[6px] text-[12.5px] leading-[1.4]" style={{ color: "var(--color-ink-soft)", textWrap: "pretty" }}>
                {coucheAAjouter === "manteau"
                  ? evenement
                    ? t("Les soirées d'hiver sont froides : appuie sur + pour ajouter un manteau à ton dressing.")
                    : t("Il va faire froid : appuie sur + pour ajouter un manteau à ton dressing.")
                  : t("{debut} : appuie sur + pour ajouter une veste à ton dressing.", { debut: evenement ? t("Les soirées d'hiver sont fraîches") : majuscule(fraicheurDuSoir(meteoDuJour)) })}
              </div>
            )}
            {chaussuresManquantes && (
              // Une ligne qui agit (14/10/2026) : le même parcours que l'emplacement en pointillés.
              <button
                type="button"
                onClick={completerChaussures}
                className="mt-[2px] w-full flex items-center justify-between gap-2 px-[6px] min-h-[36px] text-left text-[12.5px] leading-[1.4] cursor-pointer"
                style={{ color: "var(--color-ink-soft)", textWrap: "pretty" }}
              >
                <span>{t("Il te manque une paire de chaussures pour compléter cette tenue.")}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="flex-shrink-0 text-terracotta" style={{ display: "block" }}>
                  <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
            {/* LA PROVENANCE ET « AUTRE TENUE » SUR UNE LIGNE (30/10/2026, demandé : « Autre tenue sur la même ligne que 1 pièce de ta
                capsule », « les deux labels gris sur la même ligne ») : les pastilles ne passent plus à la ligne ; « Autre tenue » à droite. */}
            {/* LA PROVENANCE, EN SECOND NIVEAU (12/11/2026, brief, 3E) : une ligne de texte discrète, sans pastille ; « Autre tenue » rejoint
                les actions secondaires, sous « Choisir cette tenue ». */}
            {provenance && (
              <div className="mt-[4px] px-[6px] text-[11.5px] text-muted leading-[1.4]">{provenance.map((p) => p.texte).join(" · ")}</div>
            )}
    </>
  );
  const infosSousPlanche = (
    <>
      {recoMeteo()}
      {infosComplementaires}
    </>
  );
  const lignesSousPlanche = (
    <>
      {signatureBloc}
      {infosSousPlanche}
    </>
  );
  const actionPorter = (
    <>
          {/* ACTION PRINCIPALE. Elle reste dans la card, au-dessus de tout
              avertissement — un bouton dont la position dépend du nombre de
              bannières n'est pas un bouton principal. 52 px : cible tactile
              du brief, et le plus grand élément cliquable de l'écran. */}
          {/* UN JOUR À VENIR NE SE PORTE PAS ENCORE (27/09/2026) : le bouton n'est pas proposé. La ligne « À porter demain — enregistre-la ou
              demande un avis d'ici là » qui le remplaçait est retirée (14/10/2026, demandé : « n'apporte rien ») ; les deux actions restent. */}
          {planifierCetteTenue ? (
            <Button variante="principal" onClick={planifierCetteTenue} className="mt-[8px] !min-h-[56px] flex-shrink-0">
              {t("Planifier cette tenue")}
            </Button>
          ) : porteeDuJour ? (
            /* « ✓ TENUE PORTÉE » (09/12/2026, brief « état du CTA Porter cette tenue » ; avant : la pastille « Bonne journée avec cette
               tenue ! », 17/11/2026). Le bouton reste à sa place et à sa taille (56 px) — rien ne bouge en dessous —, devient un statut :
               fond beige (warm-bg), filet, texte terracotta et coche, sans action. Une seconde validation est impossible : il n'est plus
               cliquable, et le store ignore une tenue déjà dans le Journal du jour. */
            <div
              role="status"
              aria-label={t("Tenue portée aujourd'hui")}
              className="mt-[8px] flex-shrink-0 w-full rounded-full t-bouton flex items-center justify-center gap-[10px] px-5 border border-warm-border bg-warm-bg text-sand-text"
              style={{ minHeight: 56 }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {t("Tenue portée")}
            </div>
          ) : (
            <Button
              variante="principal"
              onClick={vesteWithoutBase ? undefined : porterLaTenue}
              disabled={vesteWithoutBase}
              title={vesteWithoutBase ? t("Ajoute un haut, une robe ou une combinaison sous ta veste.") : undefined}
              // LE MÊME BOUTON (Button « claire ») que « Découvrir le look » sur l'accueil
              // (02/10/2026 ; avant, chaque écran écrivait le sien, alignés à la main le 23/09/2026). Relevé sur
              // les 26 boutons pleine largeur : 20 CTA principaux, dont la
              // forme dominante est 13 px / .1em / capitales (17 sur 20 en
              // .1em, 23 sur 26 en capitales). Ces deux héros étaient les
              // seuls en casse de phrase — je les y avais mis quelques heures
              // plus tôt en prenant l'accueil pour référence, alors que
              // l'accueil était lui-même l'exception.
              // À COMPLÉTER (27/09/2026) : le bouton reste actif — porter la
              // tenue telle quelle est un choix légitime — mais passe au
              // contour, pour ne pas dire que le parcours est terminé tant
              // qu'un manque est signalé juste en dessous.
              className="mt-[8px] !min-h-[56px] flex-shrink-0 disabled:opacity-100 disabled:cursor-not-allowed"
              style={{
                background: vesteWithoutBase ? "rgba(29,26,22,.12)" : statut.cle === "a_completer" ? "transparent" : undefined,
                color: vesteWithoutBase ? "rgba(29,26,22,.5)" : statut.cle === "a_completer" ? "var(--color-terracotta-deep)" : undefined,
                border: !vesteWithoutBase && statut.cle === "a_completer" ? "1px solid var(--color-terracotta-deep)" : undefined,
              }}
            >
              {t("Porter cette tenue")}
            </Button>
          )}

    </>
  );
  const actionsSecondaires = (
    <>
          {/* Deux actions secondaires côte à côte, translucides : elles ne
              peuvent pas être confondues avec le CTA, qui est le seul élément
              plein de la card. « Enregistrer » reste inerte sous deux pièces
              (correctif 23/08 : le masquer le faisait disparaître de façon
              déroutante après une régénération). */}
          {/* LES ACTIONS SECONDAIRES (12/11/2026, brief, 4) : Enregistrer, Avis d'un proche, Autre tenue — sur une ligne, en texte, sans fond
              ni contour : elles ne rivalisent pas avec « Choisir cette tenue ». Mêmes actions et mêmes gardes qu'avant. « Autre tenue » ne
              touche ni aux tenues enregistrées ni à une tenue déjà choisie (inscrite au Journal). */}
          <div className="flex-shrink-0 flex items-center justify-between gap-1 mt-[6px] px-[2px]">
            <button
              type="button"
              className={ACTION_SECONDAIRE}
              onClick={() => {
                if (!canSaveOutfit) return;
                if (!isOutfitSaved) annoncerTenueSauvegardee(actions.goLooks);
                actions.toggleSaveOutfitLook(exterieur ? [exterieur.id] : undefined);
              }}
              disabled={!canSaveOutfit}
              title={canSaveOutfit ? undefined : t("Ajoute au moins 2 pièces à cette tenue pour l'enregistrer.")}
              aria-pressed={isOutfitSaved}
            >
              {isOutfitSaved ? t("Enregistrée") : t("Enregistrer")}
              <ChevronAction />
            </button>
            <button
              type="button"
              className={ACTION_SECONDAIRE}
              onClick={() =>
                decalage > 0
                  ? actions.openOpinionShare({
                      pieceIds: outfitIds,
                      occasion: state.occasion || "all",
                      temp: jourConsulte.meteoPrevue?.temp ?? null,
                      label: jourConsulte.meteoPrevue?.label ?? null,
                      moment: momentMessage(decalage, dateConsultee) ?? "",
                    })
                  : actions.openOpinionShare()
              }
            >
              {t("Avis d'un proche")}
              <ChevronAction />
            </button>
            {planApplique ? (
              <button type="button" className={ACTION_SECONDAIRE} onClick={actions.voirAutreProposition}>
                {t("Autre tenue")}
                <ChevronAction />
              </button>
            ) : (
              <button
                type="button"
                className={ACTION_SECONDAIRE}
                onClick={autreTenue}
                disabled={noCompleteOutfit || tirageEnCours}
                aria-busy={tirageEnCours}
              >
                {t("Autre tenue")}
                <ChevronAction />
              </button>
            )}
          </div>

    </>
  );
  const blocCompleter = (
    <>
      {/* ══ COMPLÉTER LA TENUE (27/09/2026) ══════════════════════════════
          Ce que Capsela sait déjà de la tenue — un manque (outfitMissingCats
          ou la structure minimale du moteur), une veste sans rien dessous,
          les suggestions de computeLookScore — se lit JUSTE SOUS le héros,
          et non plus après les pièces : c'est la suite du raisonnement, pas
          une note de bas de page. Aucune règle nouvelle : mêmes
          déclencheurs, mêmes textes, même « Ajouter à la tenue » (avec son
          toast et son annulation) ; la pièce proposée est désormais celle du
          dressing quand il en a une (cf. computeLookScore). */}
      {!meteoEnAttente && outfitPieces.length > 0 && aCompleter && (
        <section aria-label={t("Compléter la tenue")} className="mt-[22px]">
          <div className="flex items-center gap-[7px]">
            <span className="font-serif italic text-[13px] text-terracotta" aria-hidden="true">
              ✦
            </span>
            <span className="t-label text-terracotta flex-1">{t("Compléter la tenue")}</span>
            {chaussuresManquantes && chaussuresPossibles.length > 0 && (
              <button onClick={() => setChoixChaussuresOuvert(true)} className="flex-shrink-0 text-[12px] text-terracotta cursor-pointer -my-[10px] py-[10px]">
                {t("Voir plus")}
              </button>
            )}
          </div>

          {/* LES PAIRES QUI COMPLÈTENT LA TENUE (14/10/2026) : de vraies pièces, le dressing d'abord. La vignette ouvre la fiche, « Choisir »
              met la paire dans la tenue du jour (pas dans le dressing). Deux boutons voisins, jamais l'un dans l'autre. */}
          {chaussuresManquantes && (
            <Card className="mt-[12px] py-4">
              {chaussuresPossibles.length > 0 ? (
                <div className="scrollarea flex gap-[10px] overflow-x-auto px-4" style={{ overscrollBehaviorX: "contain" }}>
                  {[...chaussuresDuStyle.slice(0, 4), ...chaussuresAutresStyles.slice(0, 4)].map((it) => (
                    <VignetteChoix key={it.id} it={it} autreStyle={autreStyle(it)} onVoir={() => ouvrirPiece(it)} onChoisir={() => ajouterALaTenue(it)} />
                  ))}
                </div>
              ) : (
                <div className="px-4">
                  <div className="text-[13px] text-ink-soft leading-[1.5]">{t("Aucune paire de ton dressing ne s'accorde à cette tenue pour cette occasion.")}</div>
                  <button onClick={() => actions.openAddForCategory("chaussures")} className="mt-[10px] inline-block text-[12px] text-terracotta cursor-pointer">
                    {t("Ajouter des chaussures à mon dressing →")}
                  </button>
                </div>
              )}
            </Card>
          )}

          {!noCompleteOutfit && missingTextCarte && (
            <Card className="mt-[12px] p-4">
              <div className="t-label text-terracotta">{t("À compléter")}</div>
              <div className="text-[13px] text-ink-soft leading-[1.5] mt-[6px]">{missingTextCarte}</div>
              <button onClick={actions.openAdd} className="mt-[10px] inline-block text-[12px] text-terracotta cursor-pointer">
                {t("Ajouter une pièce →")}
              </button>
            </Card>
          )}

          {!noCompleteOutfit && vesteWithoutBase && (
            <div className="mt-[12px] bg-warm-bg border-[1.5px] border-terracotta rounded-carte p-4">
              <div className="t-label text-terracotta">{t("À compléter")}</div>
              <div className="text-[13px] text-ink-soft leading-[1.5] mt-[6px]">
                {t("Ajoute un haut, une robe ou une combinaison sous ta veste pour compléter la tenue.")}
              </div>
              <button onClick={actions.openAdd} className="mt-[10px] inline-block text-[12px] text-terracotta cursor-pointer">
                {t("Choisir une pièce →")}
              </button>
            </div>
          )}

          {!noCompleteOutfit &&
            proactiveKeys.map((key) => {
              const frozen = dismissingEntries[key];
              const p = liveProactiveByKey.get(key) ?? frozen?.p;
              if (!p) return null;
              const suggested = frozen?.suggested ?? (p.suggestedId != null ? displayPool.find((i) => i.id === p.suggestedId) : undefined);
              const closing = Boolean(frozen);
              const suggereeDuCatalogue = suggested ? isCatalogId(suggested.id) : false;
              const image = suggested ? resolveItemImage(suggested) : null;
              return (
                <div
                  key={key}
                  className="overflow-hidden transition-all duration-300 ease-out"
                  style={closing ? { opacity: 0, maxHeight: 0, marginTop: 0 } : { opacity: 1, maxHeight: 640, marginTop: 12 }}
                >
                  <Card className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-[6px]">
                          {/* Pourquoi, avant quoi : le surtitre dit la raison
                              (« À prévoir » pour la soirée fraîche), le texte
                              du moteur dit la pièce. */}
                          <span className="t-label text-terracotta">{surtitreSuggestion(key)}</span>
                          {key === "layer" && (
                            <button
                              onClick={() => setLayeringInfoOpen((v) => !v)}
                              aria-label={t("Qu'est-ce que le layering ?")}
                              className="w-[17px] h-[17px] flex-shrink-0 rounded-full border border-gold text-[10px] text-terracotta flex items-center justify-center cursor-pointer"
                            >
                              i
                            </button>
                          )}
                        </div>
                        <div className="text-[13px] text-ink-soft leading-[1.5] mt-[6px]">
                          {p.text}
                          {key === "pull_chemise" && conseilPull ? ` ${t("Touche le + pour l'ajouter.")}` : ""}
                        </div>
                        {key === "layer" && layeringInfoOpen && (
                          <div className="text-[11px] text-muted mt-[6px] leading-[1.4]">
                            {t("Le layering, c'est superposer plusieurs pièces pour un effet stylé — par exemple un débardeur sous une chemise oversize ouverte.")}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => actions.dismissOutfitSuggestion(key)}
                        className="flex-shrink-0 text-[12px] text-terracotta cursor-pointer -my-[10px] py-[10px]"
                      >
                        {t("Ignorer")}
                      </button>
                    </div>
                    {key === "color" && touchesDeCouleur.length > 0 && (
                      // Des vraies pièces à choisir (01/11/2026) : un haut remplace celui de la tenue, le reste s'y ajoute.
                      <div className="scrollarea flex gap-[10px] overflow-x-auto -mx-4 px-4 mt-[14px]" style={{ overscrollBehaviorX: "contain" }}>
                        {touchesDeCouleur.map((it) => (
                          <VignetteChoix key={it.id} it={it} onVoir={() => ouvrirPiece(it)} onChoisir={() => choisirTouche(it)} />
                        ))}
                      </div>
                    )}
                    {suggested && image && !(key === "color" && touchesDeCouleur.length > 0) && !(key === "pull_chemise" && conseilPull) && (
                      <div className="flex items-center gap-[14px] mt-[14px]">
                        {/* Grande vignette : la pièce proposée est le sujet de
                            la carte. Une pièce du dressing se montre telle
                            quelle ; une suggestion de la capsule garde son
                            traitement « aperçu » (légèrement atténuée) et sa
                            pastille, pour ne jamais passer pour une pièce
                            possédée. */}
                        <div
                          className="relative flex-shrink-0 w-[112px] h-[136px] rounded-bloc overflow-hidden"
                          style={{ background: image.url ? "var(--color-photo-bg)" : suggested.hex }}
                        >
                          {image.url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={image.url}
                              alt=""
                              loading="lazy"
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: image.kind === "photo" ? "cover" : "contain",
                                padding: image.kind === "photo" ? 0 : 8,
                                boxSizing: "border-box",
                                filter: suggereeDuCatalogue ? "grayscale(35%) opacity(.85)" : image.kind === "photo" ? "brightness(.94) contrast(1.04) saturate(.9)" : undefined,
                              }}
                            />
                          )}
                          <Badge tone={suggereeDuCatalogue ? "plein" : "possede"} taille="s" className="absolute top-[7px] left-[7px]">
                            {suggereeDuCatalogue ? t("Suggestion") : t("Ton dressing")}
                          </Badge>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[14px] text-ink leading-[1.3]">{suggested.name}</div>
                          <div className="text-[11px] text-muted mt-[3px]">{CATLABEL[isBag(suggested) ? "sac" : suggested.cat]}</div>
                          <div className="flex flex-col gap-[8px] mt-[12px]">
                            <button
                              onClick={() => handleAddSuggestedPiece(p, suggested)}
                              className="inline-flex items-center justify-center gap-[6px] bg-terracotta active:bg-terracotta-hover text-cream text-center rounded-full py-[11px] t-cta cursor-pointer"
                            >
                              <PlusIcon />
                              {t("Ajouter à la tenue")}
                            </button>
                            {suggereeDuCatalogue && lienAffiliationValide(suggested.affLink) && (
                              <a
                                href={lienAffiliationValide(suggested.affLink)!}
                                onClick={() => signalerAchat(suggested)}
                                target="_blank"
                                rel={REL_PARTENAIRE}
                                className="inline-flex items-center justify-center gap-[6px] border border-border text-terracotta rounded-full py-[10px] text-[12px] cursor-pointer"
                              >
                                <span className="underline underline-offset-2">{t("Acheter cette pièce")}</span>
                              </a>
                            )}
                            {suggereeDuCatalogue && lienAffiliationValide(suggested.affLink) && <MentionPartenaire className="text-center" />}
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                </div>
              );
            })}

          {/* Accord de saison (02/10/2026) : une phrase seulement quand les couleurs citées sont
              vraiment dans la tenue affichée, pour la saison de la date consultée. */}
          {!noCompleteOutfit && conseilCouleurDuJour && (
            <CarteAccordSaison
              conseil={conseilCouleurDuJour}
              onVoirDansDressing={(nom, hex) => actions.goWardrobePieces({ libelle: t("Couleur : {nom}", { nom: nom.toLowerCase() }), teinte: hex, retour: "tenue" })}
              retour={retoursAccords[conseilCouleurDuJour.cle]}
              onRetour={(r) => donnerRetourAccord(conseilCouleurDuJour.cle, r)}
              piecesTenue={outfitPieces}
              dressing={state.items}
              colorimetrie={colorimetrieMoteur(profile.colorimetrie)}
            />
          )}
        </section>
      )}

    </>
  );
  const etatVide = (
    <>
      {/* État vide (section 5/6/7/9) : microcopy neutre et orientée
          solution, correspondant à la source réellement interrogée
          (dressing/capsule) et à la raison structurée déjà connue du
          moteur (state.outfitFailureReason) — jamais un diagnostic
          recalculé/inventé ici. Sobre, typographique, sans illustration. */}
      {!meteoEnAttente && emptyState && (
        <Card rayon="bloc" className="mt-2 mb-4 px-4 py-[26px] text-center">
          <div className="t-titre-vignette text-ink">{emptyState.title}</div>
          <div className="text-[13px] text-ink-soft leading-[1.5] mt-[8px]">{emptyState.body}</div>
          {emptyState.ctaLabel && emptyState.onCta && (
            <button onClick={emptyState.onCta} className="mt-[14px] inline-block text-[12px] text-terracotta cursor-pointer">
              {emptyState.ctaLabel}
            </button>
          )}

          {!exploring ? (
            <button onClick={handleExploreStyles} className="mt-[10px] block mx-auto text-[12px] text-terracotta cursor-pointer">
              {t("Explorer d'autres styles →")}
            </button>
          ) : compatibleStyles.length > 0 ? (
            <div className="mt-[18px] text-left">
              <div className="t-label text-terracotta">{t("✦ Une autre piste")}</div>
              <div className="t-titre-vignette text-ink mt-[4px]">{t("Explore un autre univers")}</div>
              <div className="text-[12px] text-muted leading-[1.5] mt-[6px]">
                {t("Découvre les capsules qui peuvent compléter ton dressing pour cette occasion. Ton style personnel reste inchangé.")}
              </div>
              <div className="scrollarea flex gap-[10px] overflow-x-auto mt-[14px] pb-[2px]">
                {compatibleStyles.map((id) => (
                  <ExploreStyleCard
                    key={id}
                    id={id}
                    gender={profile.gender}
                    selected={selectedExploreStyle === id}
                    onClick={() => setSelectedExploreStyle(selectedExploreStyle === id ? null : id)}
                  />
                ))}
              </div>
              {selectedExploreStyle && (
                <Button variante="principal" className="mt-[16px]"
                  onClick={handleConfirmExploredStyle}
                >
                  {t("Explorer la capsule")} {styleConfigFor(profile.gender)[selectedExploreStyle].label}
                </Button>
              )}
            </div>
          ) : (
            <div className="mt-[14px] text-[12px] text-muted leading-[1.5]">
              {t("Aucun autre style ne permet encore de couvrir cette occasion avec ta capsule actuelle.")}
            </div>
          )}
        </Card>
      )}

    </>
  );
  const blocPieces = (
    <>
      {/* Signalé le 22/09 : l'intitulé collait au bas de la card terracotta.
          Il n'avait aucune marge haute — invisible tant que la card se
          terminait par un bouton crème détaché de son bord, criant depuis
          qu'elle descend jusqu'au sien. */}
      {/* LES PIÈCES DE LA TENUE : le composant partagé avec Planifier (RailPiecesTenue, 04/11/2026), ici avec l'échange ⇄ et le contour
          d'une pièce tout juste ajoutée (R-S13/R-S14). Rien ne disparaît : même rail, mêmes fiches, mêmes gestes qu'avant. Pas de lien
          « Voir les détails » : il n'existe pas d'écran de détail de LA tenue, chaque pièce ouvre le sien. */}
      {/* LES PIÈCES DE TON LOOK (12/11/2026, brief, point 5) : exactement les pièces du flat lay (piecesDuLook) — accessoires compris,
          sans le manteau montré à part « pour l'extérieur ». En grille jusqu'au 14/11/2026, puis en rangée qui défile, cartes de même
          hauteur (demandé ; RailPiecesTenue). */}
      <RailPiecesTenue
        pieces={piecesDuLook}
        chargement={meteoEnAttente}
        misEnAvant={recentlyAddedId}
        // ⇄ ouvre la grille d'alternatives, la même que « Remplacer » (13/11/2026, harmonisation des fiches, validée) ; avant : un
        // échange immédiat au hasard (swapPiece), sans choix. Le toucher d'une pièce, la même feuille courte que le flat lay.
        onRemplacer={(it) => remplacement.remplacer(it, configTenue)}
        onPiece={(it) => remplacement.ouvrir(it, configTenue)}
        disposition="grille"
      />

    </>
  );
  const bannieres = (
    <>
      {!noCompleteOutfit && lookScore.badge === "ajuster" && lookScore.adjustMessage && (
        <div className="mt-4 bg-warm-bg border border-warm-border rounded-bloc px-4 py-[13px]">
          <div className="text-[12px] text-ink-soft leading-[1.45]">{lookScore.adjustMessage}</div>
        </div>
      )}

      {formalityDowngraded && !noCompleteOutfit && (
        <Card rayon="bloc" className="mt-4 flex items-start gap-[11px] px-4 py-[14px]">
          <span className="font-serif italic text-[15px] text-terracotta flex-shrink-0">✦</span>
          <div className="flex-1">
            {/* Ancien texte : « Ta capsule n\'a pas de tenue suffisamment
                habillée pour cette occasion. On te propose l\'alternative la
                plus adaptée avec tes pièces. » Retiré : « n\'a pas » et
                « suffisamment » faisaient porter un manque sur le vestiaire de
                l\'utilisatrice, et « la plus adaptée » est un superlatif jamais
                démontré. Le bandeau porte maintenant ce que la pastille ne peut
                pas dire — la DIMENSION du repli — au lieu de répéter le mot du
                badge. */}
            <div className="text-[12px] text-ink-soft leading-[1.45]">
              {t("Pour cette occasion, Capsela privilégie un registre plus sobre, composé avec les pièces de {source}.", { source: sourceLabel })}
            </div>
            {/* Le lien ouvre le formulaire d'ajout — il dit donc ce qu'il
                fait. « Voir une version plus habillée » décrirait une action
                que l'app ne sait pas faire : rejouer un tirage à un palier
                imposé est possible (formalityOverride existe) mais n'existe
                pas comme fonctionnalité, et le repli a précisément eu lieu
                parce qu'aucune tenue de ce palier n'était disponible.
                « Ajouter une pièce plus habillée » suggérait par ailleurs un
                achat ; « compléter » décrit le geste réel sans le sous-entendre. */}
            <button onClick={actions.openAdd} className="mt-[10px] inline-block text-[12px] text-terracotta cursor-pointer">
              {t("Compléter mon dressing →")}
            </button>
          </div>
        </Card>
      )}

      {/* PAS D'AUTRE TENUE (01/11/2026) : « Autre tenue » n'a trouvé aucune tenue au socle différent ; la tenue est gardée plutôt que
          reproposée avec une veste ou un accessoire de plus. Tombe d'elle-même dès que la tenue affichée change. */}
      {autreTenueIndisponible && !noCompleteOutfit && (
        <Card rayon="bloc" className="mt-4 flex items-start gap-[11px] px-4 py-[14px]">
          <span className="font-serif italic text-[15px] text-terracotta flex-shrink-0">✦</span>
          <div className="flex-1">
            <div className="text-[12px] text-ink-soft leading-[1.45]">
              {t("Avec les pièces disponibles, Capsela n'a pas d'autre tenue vraiment différente pour cette occasion.")}
            </div>
            <button onClick={actions.openAdd} className="mt-[10px] inline-block text-[12px] text-terracotta cursor-pointer">
              {t("Ajouter une pièce pour cette occasion →")}
            </button>
          </div>
        </Card>
      )}

      {occasionElargie && !noCompleteOutfit && occasionLabelCourant && (
        <Card rayon="bloc" className="mt-4 flex items-start gap-[11px] px-4 py-[14px]">
          <span className="font-serif italic text-[15px] text-terracotta flex-shrink-0">✦</span>
          <div className="flex-1">
            <div className="text-[12px] text-ink-soft leading-[1.45]">
              {occasionElargieText(occasionLabelCourant)}
            </div>
            <button onClick={actions.openAdd} className="mt-[10px] inline-block text-[12px] text-terracotta cursor-pointer">
              {t("Ajouter une pièce pour cette occasion →")}
            </button>
          </div>
        </Card>
      )}

    </>
  );
  const blocPlanifier = (
    <>
      {/* ENTRÉE VERS PLANIFIER (recette 24/09/2026, demandé).
          Mêmes classes que la card « Et si on préparait la suite ? » de
          l'accueil — bg-warm-bg, border-sand-border, rayon 22, serif 18 px,
          sous-titre 11,5 px — plutôt qu'un sixième style de card sur un écran
          qui en porte déjà cinq. Elle n'est pas extraite en composant partagé :
          celle de l'accueil porte deux actions et une pastille Premium, celle
          -ci une seule action ; un composant qui absorberait les deux prendrait
          plus de paramètres qu'il n'économise de lignes.

          Le titre ne nomme NI JOUR NI TYPE D'ÉVÈNEMENT. « Un évènement
          samedi ? » se lit très bien sur une maquette et devient faux cinq
          jours sur sept ; calculer le prochain samedi le rendrait vrai sans le
          rendre pertinent. « Une occasion à venir ? » tient pour un
          restaurant, un mariage, un entretien ou un voyage — c'est-à-dire pour
          les dix occasions du référentiel, sans en privilégier une.

          Contenu arrêté le 24/09/2026 (remplacé le 17/10/2026 par celui du brief d’harmonisation, ci-dessous) : surtitre, titre, promesse,
          description, CTA. Quatre niveaux plutôt que deux, parce que le bloc
          devait dire ce que Capsela FAIT — « Capsela compose le look » — et
          pas seulement ce qu'il demande.

          Placée après les conseils et avant les feuilles : c'est la fin de la
          lecture de la tenue du jour, donc le moment où regarder plus loin.

          UN JOUR À VENIR (27/09/2026, navigation par date) : la card nomme
          ce jour-là — vrai par construction, c'est le jour consulté — et
          ouvre Planifier avec cette date déjà choisie. Aujourd'hui, elle
          reste telle quelle : Planifier ne propose pas le jour même. */}
      {/* HARMONISÉE AVEC « PLANIFIER MES LOOKS » DE L'ACCUEIL (17/10/2026, brief « Harmonisation de la card À préparer ») : même
          langage que CarteUnivers (HomeScreen) — fond carte, bordure, rayon rounded-carte, le texte à gauche, le MÊME visuel éditorial
          à droite (/editorial/capsela_editorial_planning.webp, aucun asset dupliqué), le même
          retour au toucher. Proportions adaptées à la pleine largeur : la photo prend un tiers, recadrée sur la grille du planning.
          La planification n'a pas de règle d'accès (autorisations.ts) : le badge l'annonce comme l'accueil, sans rien bloquer ; la
          destination est inchangée (Planifier, ou le jour consulté déjà choisi).
          La carte entière est le bouton ; le CTA est un <span> (jamais un bouton dans un bouton, cf. le 24/09/2026). */}
      <button
        onClick={decalage > 0 ? () => actions.planifierLeJour(decalage) : actions.goPlanifier}
        aria-label={decalage > 0 ? t("Planifier une tenue pour {quand}", { quand }) : t("Planifier une tenue")}
        className="relative flex w-full min-w-0 text-left bg-card border border-border rounded-carte overflow-hidden mt-4 cursor-pointer motion-safe:transition-[transform,opacity] motion-safe:active:scale-[.985] active:opacity-90"
      >
        <span className="flex flex-col min-w-0 flex-1 pl-4 pr-3 py-[12px]">
          {/* Pas de badge Premium (17/10/2026, décidé : la planification de tenues n'est pas une fonctionnalité Premium ; la valise l'est). */}
          <span className="t-surtitre text-muted-3 !text-[9.5px] whitespace-nowrap">{t("À préparer")}</span>
          <span className="block t-titre-carte text-ink mt-[4px]">{t("Planifie tes tenues")}</span>
          <span className="block text-[12px] text-muted leading-[1.4] mt-[3px]" style={{ textWrap: "pretty" }}>
            {t("Prépare tes tenues selon l'occasion, la date et le lieu.")}
          </span>
          {/* Un seul libellé, même pour un jour à venir (17/10/2026, validé) : la date reste choisie à l'ouverture de Planifier,
              et l'aria-label la nomme. Densité mobile resserrée le même jour (espacements du texte, pas la structure). */}
          <span className="mt-[8px] text-[12px] text-terracotta">
            {t("Planifier une tenue →")}
          </span>
        </span>
        <span className="relative shrink-0 bg-cream" style={{ width: "clamp(104px, 34%, 168px)" }} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/editorial/capsela_editorial_planning.webp"
            alt=""
            width={460}
            height={626}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover block"
            style={{ objectPosition: "45% 55%" }}
          />
        </span>
      </button>

    </>
  );
  const overlays = (
    <>
      {quota.feuille}

      {/* LE MANTEAU À PART, EN DÉTAIL (04/11/2026) : la pièce, sa fiche, une autre proposition s'il y en a (candidatsDeRemplacement :
          toutes les règles du moteur), et le choix de le compter comme porté — jamais imposé. */}
      <BottomSheet title={natureExterieur === "couche" ? t("Une couche en plus") : t("Pour l'extérieur")} open={exterieurOuvert && exterieur != null} onClose={() => setExterieurOuvert(false)}>
        {exterieur && (
          <div className="flex flex-col">
            <div className="flex items-center gap-[14px]">
              <span className="w-[96px] flex-shrink-0">
                <PhotoPiece piece={exterieur} ratio={1} rayon={14} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-medium text-ink">{exterieur.name}</div>
                <div className="text-[12px] text-muted mt-[2px]">{isCatalogId(exterieur.id) ? t("De ta capsule") : t("De ton dressing")}</div>
                {natureExterieur === "couche" ? (
                  <div className="text-[12px] text-muted-3 mt-[6px] leading-[1.4]">{t("À superposer à ta tenue si tu as un peu froid.")}</div>
                ) : (
                  tempReelle != null && (
                    <div className="text-[12px] text-muted-3 mt-[6px] leading-[1.4]">
                      {t("À ajouter par-dessus ta tenue : {temperature} {quand}.", { temperature: degres(tempReelle), quand: decalage === 0 ? t("aujourd'hui") : t("prévus") })}
                    </div>
                  )
                )}
              </div>
            </div>
            {decalage === 0 && !porteeDuJour && (
              <div className="flex items-center justify-between gap-3 mt-4 py-[10px] border-t border-border">
                <span className="text-[13px] text-ink">{t("Je le porte aussi aujourd'hui")}</span>
                <Toggle
                  on={porterExterieur}
                  onClick={() => {
                    // Porter la proposition qui remplace un manteau trop court (R-B25) : elle prend sa place dans la tenue.
                    if (!porterExterieur && exterieurSuggere && manteauRemplace) actions.remplacerDansTenue(manteauRemplace.id, exterieur.id);
                    else if (!porterExterieur && exterieurSuggere) actions.addPieceToOutfit(exterieur.id);
                    setPorterPour(porterExterieur ? null : exterieur.id);
                  }}
                  label={t("Je le porte aussi aujourd'hui")}
                />
              </div>
            )}
            {/* 09/12/2026 (retour de la propriétaire : « beaucoup trop d'étapes ») : cette feuille montre déjà la pièce, donc
                « Voir la pièce » ouvre directement la fiche entière, sans repasser par la feuille courte (VuePiece). */}
            <Button variante="contour" className="mt-3" onClick={() => { setExterieurOuvert(false); actions.openItem(exterieur.id, estSuggestion(exterieur), true); }}>
              {t("Voir la pièce")}
            </Button>
            {autresExterieurs.length > 0 && (
              <button
                type="button"
                onClick={() => (exterieurSuggere ? setManteauChoisi(autresExterieurs[0].id) : actions.remplacerDansTenue(exterieur.id, autresExterieurs[0].id))}
                className="w-full rounded-full text-[12px] text-terracotta cursor-pointer mt-1"
                style={{ minHeight: 44 }}
              >
                {t("Voir une autre proposition")}
              </button>
            )}
          </div>
        )}
      </BottomSheet>
      <BottomSheet title={t("Choisir des chaussures")} open={choixChaussuresOuvert && chaussuresPossibles.length > 0} onClose={() => setChoixChaussuresOuvert(false)}>
        <div className="grid grid-cols-2 gap-x-[12px] gap-y-[16px]">
          {chaussuresPossibles.map((it) => (
            <VignetteChoix
              key={it.id}
              it={it}
              autreStyle={autreStyle(it)}
              pleine
              onVoir={() => {
                setChoixChaussuresOuvert(false);
                ouvrirPiece(it);
              }}
              onChoisir={() => {
                setChoixChaussuresOuvert(false);
                ajouterALaTenue(it);
              }}
            />
          ))}
        </div>
        <button onClick={() => actions.openAddForCategory("chaussures")} className="mt-[18px] inline-block text-[12px] text-terracotta cursor-pointer">
          {t("Ajouter une autre paire à mon dressing →")}
        </button>
      </BottomSheet>

      {/* Toast "Ajouter à la tenue" (recette 23/08/2026) — remplace l'ancienne
          carte de confirmation permanente : disparaît seule après ~2,6s,
          "Annuler" retire immédiatement la pièce (removePieceFromOutfit) et
          referme le toast. fixed plutôt qu'absolute pour rester visible quel
          que soit le défilement de cet écran, contraint à la largeur du
          cadre mobile (max-w-[480px] mx-auto) comme TabBar juste en dessous. */}
      {/* La feuille Voir / Remplacer d'une pièce du flat lay, et sa confirmation (RemplacementPiece). */}
      {remplacement.rendu}
      {toast && (
        <div
          className="fixed inset-x-0 mx-auto max-w-[480px] px-6 z-30"
          // Collé au menu (30/10/2026, confirmé : « tous les boutons flottants doivent être collés au menu »).
          style={{ bottom: "calc(var(--bottom-nav-height) + env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center gap-3 bg-ink rounded-full py-[12px] pl-4 pr-[6px] shadow-lg">
            <span className="flex-1 min-w-0 text-[12px] text-cream truncate">{toast.text}</span>
            <button
              onClick={toast.onUndo}
              className="flex-shrink-0 text-[12px] text-terracotta tracking-[.1em] cursor-pointer py-[7px] px-[11px]"
            >
              {t("Annuler")}
            </button>
          </div>
        </div>
      )}
    </>
  );

  /*
   * CINQ ARCHITECTURES À COMPARER (19/11/2026, brief « Exploration avancée UX », VariantesTenue.tsx). Écran d'essai seulement
   * (`?maquettes`, TenueMaquettes.tsx) : la page leur passe ses blocs, ses données et ses actions, sans rien recalculer ; la page par
   * défaut (disposition absente) ne change pas. « Planifie tes looks » n'y est pas repris (brief : aucun bloc de planification).
   */
  if (disposition && !meteoEnAttente && outfitPieces.length > 0) {
    // Les variantes : la tenue avec UNE pièce changée (haut, bas, robe, chaussures, sac), le « Meilleur choix » de la grille
    // « Remplacer » (alternativesClassees, même pool, même contexte). Trois au plus, catégories distinctes.
    const variantes: VarianteTenue[] = [];
    const vues = new Set<string>();
    for (const p of piecesDuLook) {
      if (variantes.length >= 3) break;
      const groupe = isBag(p) ? "sac" : ["pantalon", "jean", "jupe", "short"].includes(p.cat) ? "bas" : p.cat;
      if (vues.has(groupe) || !["haut", "pull", "bas", "robe", "chaussures", "sac"].includes(groupe)) continue;
      const par = alternativesClassees(configTenue.look, p, poolDeRemplacement(p, configTenue.dressing, configTenue.suggestions), configTenue.contexte, 1)[0];
      if (!par) continue;
      vues.add(groupe);
      variantes.push({ remplacee: p, par, pieces: piecesDuLook.map((it) => (it.id === p.id ? par : it)) });
    }
    const aConseils =
      aCompleter ||
      (!noCompleteOutfit && ((lookScore.badge === "ajuster" && Boolean(lookScore.adjustMessage)) || formalityDowngraded || autreTenueIndisponible || (occasionElargie && Boolean(occasionLabelCourant))));
    const blocs: BlocsTenue = {
      entete: <AppHeader onBack={actions.goHome} backLabel={t("Revenir à l'accueil")} titre={<>{t("Ma")} <span className="italic">{t("tenue")} {complementTenue(decalage, dateConsultee)}</span></>} />,
      enteteCarte,
      signature,
      libelleOccasion: libelle(OCCASIONS.find(([k]) => k === state.occasion)?.[1] ?? ""),
      pieces: piecesDuLook,
      outfit: state.outfit,
      planche,
      infos: infosComplementaires,
      reco: recoMeteo,
      aReco: aRecoMeteo,
      actionPorter,
      actionsSecondaires,
      porter: { etat: decalage > 0 ? "a_venir" : porteeDuJour ? "portee" : "a_porter", desactive: vesteWithoutBase, faire: porterLaTenue },
      enregistrer: { possible: canSaveOutfit, fait: isOutfitSaved, basculer: () => {
          if (!isOutfitSaved) annoncerTenueSauvegardee(actions.goLooks);
          actions.toggleSaveOutfitLook(exterieur ? [exterieur.id] : undefined);
        } },
      avis: () =>
        decalage > 0
          ? actions.openOpinionShare({ pieceIds: outfitIds, occasion: state.occasion || "all", temp: jourConsulte.meteoPrevue?.temp ?? null, label: jourConsulte.meteoPrevue?.label ?? null, moment: momentMessage(decalage, dateConsultee) ?? "" })
          : actions.openOpinionShare(),
      autre: planApplique ? { faire: actions.voirAutreProposition, desactive: false, enCours: false } : { faire: autreTenue, desactive: noCompleteOutfit || tirageEnCours, enCours: tirageEnCours },
      conseils: (
        <>
          {blocCompleter}
          {bannieres}
        </>
      ),
      aConseils,
      ouvrirPiece: (it) => remplacement.ouvrir(it, configTenue),
      remplacerPiece: (it) => remplacement.remplacer(it, configTenue),
      misEnAvant: recentlyAddedId,
      variantes,
      appliquerVariante: (a, n) => actions.remplacerDansTenue(a, n),
      revoir: (ids) => actions.viewItemOutfit(ids, (state.occasion || "all") as OccasionKey),
      overlays,
      zone: { ref: zoneTenue, onScroll: defilementTenue.onScroll, onTouchStart: surDebutGlissement, onTouchEnd: surFinGlissement },
    };
    return <VariantesTenue b={blocs} architecture={disposition} traitement={traitement} />;
  }

  return (
    <div
      ref={zoneTenue}
      onScroll={defilementTenue.onScroll}
      className="scrollarea absolute inset-0 overflow-y-auto px-6 pt-[6px] pb-safe-nav"
      onTouchStart={surDebutGlissement}
      onTouchEnd={surFinGlissement}
    >
      {/* Le titre dans le bandeau, après le retour (13/11/2026, demandé : le logo ne reste que sur l'accueil). */}
      <AppHeader
        onBack={actions.goHome}
        backLabel={t("Revenir à l'accueil")}
        titre={
          <>
            {/* Une tenue de l'édition fêtes (10/12/2026, demandé) : « Ma tenue spécial fêtes ». */}
            {t("Ma")} <span className="italic">{t("tenue")} {evenement ? t("spécial fêtes") : complementTenue(decalage, dateConsultee)}</span>
          </>
        }
      />

      {/* LA MISE EN PAGE DE L'ACCUEIL (13/11/2026, demandé : « aligne la place de ma tenue du jour et l'accueil », option a, en
          gardant le bouton retour) : le titre par TitrePage, 18 px sous le bandeau comme sur les pages majeures, puis la ligne du jour
          et de la météo à la même distance que sur l'accueil. « Bonjour, <prénom> » reste à l'accueil seul (23/09/2026) : le titre
          annonce ce qu'on vient chercher ici, « Ma tenue du jour ». */}
      <div className="mt-[8px]" />

      {/* LE JOUR ET SA MÉTÉO, SUR UNE LIGNE (27/09/2026) — le composant partagé avec l'Accueil, aux mêmes marges. */}
      {evenement ? (
        /* LE JOUR DE L'ÉVÈNEMENT à la place du jour consulté (édition fêtes, 10/12/2026) : sa date seule quand il en a une (le nom de
           l'évènement est la phrase sous les occasions, demandé le 10/12/2026), sans météo — elle n'est pas encore connue. */
        evenement.jour && (
          <div className="mt-1 t-surtitre text-muted">
            <span className="font-serif italic text-terracotta" aria-hidden="true">✦</span>{" "}
            {libelleJour(Math.max(2, jourEvenement ?? 2), new Date(`${evenement.jour}T12:00:00`))}
          </div>
        )
      ) : (
        <BarreDuJour className="mt-1" meteoEnLigne />
      )}
      {/* Ce qui est planifié ce jour-là (Planifier) — le même rappel que
          l'Accueil. Un plan de journée est devenu la tenue ci-dessous (option C,
          30/09/2026) ; restent ici la soirée et les plans écartés ou incomplets. */}
      <PlansDuJour depuis="tenues" className="mt-3" />

      <SelecteurOccasion fetes={occasionsDeFete} />
      {feteEnCours && (
        <p role="status" className="text-[12px] text-muted-3 -mt-[2px] mb-[6px]">
          {t("Je compose ta tenue…")}
        </p>
      )}

      {state.occasion === "voyage" && state.travelMode === "Longue distance" && !state.travelTipDismissed && (
        <Card rayon="bloc" className="mt-[14px] flex items-start gap-[11px] px-4 py-[14px]">
          <span className="font-serif italic text-[15px] text-terracotta flex-shrink-0">✦</span>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] text-ink-soft leading-[1.45]">
              {t("En voyage longue distance ? Pense aux bas de contention pour limiter les jambes lourdes.")}
            </div>
          </div>
          <button
            onClick={actions.dismissTravelTip}
            className="flex-shrink-0 text-[14px] text-muted cursor-pointer px-[2px]"
          >
            ×
          </button>
        </Card>
      )}


      {/* Retour d'exploration (recette 24/08/2026) : la tenue affichée vient
          de la capsule du style exploré, pas de wardrobePool/profil — info
          secondaire discrète, jamais confondue avec le badge de mode
          ci-dessus (qui décrit dressing vs capsule DU style du profil). */}
      {state.exploredStyleId && (
        <div className="flex items-center justify-between gap-3 mt-[14px]">
          <div className="text-[12px] text-muted leading-[1.4]">
            {t("Tenue issue du style {style}.", { style: styleConfigFor(profile.gender)[state.exploredStyleId].label })}
            <br />
            {t("Ton style personnel reste inchangé.")}
          </div>
          <button
            onClick={actions.clearExploredStyle}
            className="flex-shrink-0 text-[12px] text-terracotta cursor-pointer whitespace-nowrap"
          >
            {t("Revenir à mon style")}
          </button>
        </div>
      )}

      {/* ══ LE LOOK DU JOUR — LE HÉROS DE L'ÉCRAN ════════════════════════
          « La combinaison » renommé (brief 22/09/2026) : le mot collidait
          avec la catégorie vêtement « combinaison », qui peut précisément
          figurer dans la tenue affichée juste en dessous.

          Tout ce qui décide de la tenue vit maintenant DANS la card, dans
          l'ordre où on le lit : ce que c'est, pourquoi, à quoi ça ressemble,
          et l'action. « Porter cette tenue » et « Demander un avis » vivaient
          quatre cents lignes plus bas, APRÈS sept bannières conditionnelles —
          leur position à l'écran dépendait donc du nombre d'avertissements du
          jour, ce qui est exactement ce qu'un bouton principal ne doit pas
          faire.

          LE PANNEAU CRÈME EST RETIRÉ (23/09/2026, demandé : « le flat lay de
          tenue doit ressembler à celui de la home, enlève l'aplat de beige
          sous les articles »). Il datait de la veille, où la consigne était
          l'inverse — ne pas toucher au fond de la composition. Ce qui a été
          vu depuis : sur l'accueil les pièces flottent sur le terracotta, ici
          elles étaient posées sur un panneau crème rempli de tuiles beiges,
          soit deux traitements pour le même objet à un onglet d'écart. Les
          deux couches partent ensemble — le panneau ici, les tuiles dans
          OutfitComposition — sinon le fond beige des tuiles resterait visible
          en damier sur le terracotta. */}
      {!meteoEnAttente && outfitPieces.length > 0 && (
        <div
          id="tenue-du-jour"
          data-maquette="carte"
          className="-mx-2 mt-3 rounded-hero text-ink scroll-mt-4 flex flex-col"
          // 358 × 564 px sur 390 (calibrage du 08/10/2026) : 8 px de plus de chaque côté que la gouttière de 24 px, la marge de 16 px
          // du hero ; la zone du flat lay prend ce qui reste (350 px) — l'en-tête, la provenance, l'action et les deux
          // secondaires ont une hauteur fixe. Un constat météo sur un plan l'allonge, jamais le flat lay.
          // Blanc cassé des cartes cerné d'un filet (14/10/2026, demandé : « le hero de Tenue n'a pas le même fond que la homepage ») : le
          // fond de l'accueil depuis l'option 3h, pour que la tenue d'une slide garde son fond en arrivant ici par « Voir le look ».
          style={{ background: "var(--color-card)", border: "1px solid var(--color-border)", padding: 16, containerType: "inline-size", height: planApplique?.alerte ? undefined : HAUTEUR_CARTE, minHeight: HAUTEUR_CARTE }}
        >
          {/* UNE SEULE LIGNE pour les badges ET la phrase d'ambiance (demandé
              le 23/09). Conditionnelle depuis que le titre est parti : sans
              elle, une tenue sans badge NI phrase ouvrirait la card sur une
              rangée vide.

              flex-wrap, et c'est ce qui rend la ligne sûre : à 320 px, deux
              badges suivis d'une phrase manuscrite ne tiennent pas côte à
              côte, et la phrase passe alors proprement dessous au lieu d'être
              tronquée ou de pousser la card. La gouttière verticale (gap-y)
              existe pour ce cas-là seulement. */}
          {/* ZONE HERO À HAUTEUR FIXE (brief du 25/09, point 5). Elle
              contient la ligne de badges, la composition et la provenance :
              les trois variaient d'une tenue à l'autre (nombre de rangées,
              badges qui passent à la ligne à 320 px, une ou deux pastilles
              de provenance), et poussaient d'autant « Porter cette tenue »,
              les deux secondaires et « Autre tenue ». La composition prend
              ce qui reste (flex-1) et s'y ajuste (cf. `ajustee`) : la card
              ne dépend plus du vêtement affiché.

              Hauteur calée sur 13 unités de rangée — entre une tenue sans
              veste (10) et avec veste (16), les deux cas courants — plus
              l'en-tête et la provenance sur une ligne. Mesuré à 14 : une
              tenue de 4 pièces flottait dans ~90 px de vide en haut et en
              bas. À 13, une tenue courte est centrée avec un peu d'air, une
              tenue avec veste est ramenée à ~80 % — réduite, jamais rognée. */}
      {enteteCarte}
          {/* Hauteur FIXE à largeur donnée depuis le 30/09/2026 : 82 % de la
              largeur de la card pour la planche (la même proportion que
              l'accueil et la tenue planifiée), plus la ligne de badges et la
              provenance. Les unités de conteneur (cqw) portent sur la card. */}
          <div className="flex flex-col flex-1 min-h-0">
          <div data-maquette="planche" className="relative flex-1 min-h-0">
          {/* Plus de phrase d'ambiance manuscrite dans le hero (04/11/2026, demandé : « harmoniser les hero ») : aucun hero n'en a plus. */}

      {planche}
          </div>
          <div className="flex-shrink-0">
      {lignesSousPlanche}
          </div>
          </div>

      {actionPorter}
      {actionsSecondaires}
          {/* « Autre tenue » est remonté en tête de card le 27/09/2026 (cf.
              la ligne de statut) : comportement et garde inchangés. */}
        </div>
      )}

      {blocCompleter}
      {etatVide}
      {blocPieces}
      {bannieres}
      {blocPlanifier}
      {overlays}
    </div>
  );
}
