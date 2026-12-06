"use client";

import { avecTraitsDUnion } from "@/components/TraitsDUnion";
import { useEffect, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import DecouverteStyles, { MesStylesSelectionnes } from "@/components/DecouverteStyles";
import { useAuth } from "@/lib/auth";
import { useCapsela } from "@/lib/store";
import {
  AnalyseColorimetrie,
  IndecisColorimetrie,
  FormulaireColorimetrie,
  ResultatColorimetrie,
  SuiteColorimetrie,
} from "@/components/EtapesColorimetrie";
import {
  colorimetrieDeSaison,
  colorimetrieUtilisable,
  COLORIMETRIE_VIDE,
  estSaison,
  reponsesEnListe,
  reponsesParQuestion,
  SAISONS,
} from "@/lib/colorimetrie";
import {
  QUESTIONS_POUR_AFFINER,
  QUESTIONS_PRINCIPALES,
  analyser,
  choisir,
  conclure,
  parcoursInitial,
  peutAnalyser,
  recommencer,
  retour as retourColorimetrie,
  type ParcoursColorimetrie,
} from "@/lib/colorimetrieParcours";
import FilEtapes from "@/components/FilEtapes";
import EtapeMeteo, { type EtatLocalisation } from "@/components/EtapeMeteo";
import { fetchVilleParPosition, getBrowserPosition } from "@/lib/weather";
import OptionRow from "@/components/OptionRow";
import {
  GENDERS,
  INTENSITE_OPTIONS,
  INTENSITE_VISUELS,
  MIN_PALETTE_COULEURS,
  MORPHOLOGIES,
  MORPHOLOGY_LABELS,
  MORPHO_HINTS,
  PAL_COULEURS,
  TAILLES_HAUT,
  stylesDuGenre,
  tailleBasLabelFor,
  taillesBasFor,
  etapeDuChamp,
  pointuresFor,
  prochaineActionProfil,
  type Intensite,
  type Profile,
} from "@/lib/profile";
import Button from "@/components/Button";
import {
  basculerOption,
  COUPES_PREFEREES,
  LIBELLE_SANS_COUPE,
  LIBELLE_SANS_MISE_EN_VALEUR,
  LIBELLES_COUPES,
  LIBELLES_MISE_EN_VALEUR,
  miseEnValeurDuGenre,
  miseEnValeurPosee,
  misesEnValeurProposees,
  VISUEL_NEUTRE,
  visuelCoupe,
  visuelMiseEnValeur,
  type PreferencesSilhouette,
} from "@/lib/preferencesSilhouette";
import Card from "@/components/Card";
import IllustrationSilhouette from "@/components/IllustrationSilhouette";
import { QUESTIONS_QUIZ, numeroQuestion, repondre, type EtatQuiz } from "@/lib/quizSilhouette";
import { CONSEILS_SILHOUETTE } from "@/lib/conseilsSilhouette";
import SyntheseProfil from "@/components/SyntheseProfil";
import { dureeDecompteSynthese, libelleDecompte } from "@/lib/syntheseProfil";
import { currentSeasonKey } from "@/lib/capsule";
import Input from "@/components/Input";

/**
 * Étape Morphologie exclue pour les profils Homme (Tâche 4, arbitrages du
 * 20/08/2026 : taxonomie homme non activée en P0) — filtrée à l'usage dans
 * le composant, jamais ce tableau brut, pour que STEPS reflète toujours le
 * parcours réellement servi.
 */
const ALL_STEPS = [
  { key: "prenom", kicker: "Toi", title: "Comment tu t'appelles ?", subtitle: "Pour personnaliser ton expérience Capsela." },
  { key: "genre", kicker: "Genre", title: "Comment tu te définis ?", subtitle: "Pour des suggestions plus justes, jamais pour t’enfermer dans une case." },
  { key: "taille", kicker: "Taille", title: "Quelles sont tes tailles habituelles ?", subtitle: "Ça nous aide à te proposer des tenues qui tombent bien." },
  { key: "style", kicker: "Ton style", title: "Quel style te ressemble ?", subtitle: "Fais défiler les styles et sélectionne jusqu'à 3 styles." },
  { key: "morpho", kicker: "Ta silhouette", title: "Quelle est ta silhouette ?", subtitle: "Elle nous aide à te proposer des coupes et des proportions qui te mettent en valeur." },
  /*
   * MISE EN VALEUR ET COUPES (31/10/2026, brief « Évolution de l'onboarding », preferencesSilhouette.ts). Ce que la personne AIME,
   * à côté de ce que sa silhouette suggère. Sous-titre validé le 31/10/2026 avec le lot 4 : vrai dans le code (la mise en valeur
   * passe avant la direction morphologique de la sélection ; sans direction, elle ne change rien, et la phrase ne promet pas plus).
   */
  { key: "mise_en_valeur", kicker: "Ta silhouette", title: "Qu'aimes-tu particulièrement mettre en valeur ?", subtitle: "Plusieurs choix possibles. Capsela en tient compte dans le choix des pièces de ta capsule, avant les repères de silhouette." },
  { key: "coupes", kicker: "Ta silhouette", title: "Dans quelles coupes te sens-tu le mieux ?", subtitle: "Plusieurs choix possibles." },
  /*
   * ORDRE DU PARCOURS (07/10/2026, brief « Optimisation de l'onboarding ») : style, silhouette, couleurs, colorimétrie,
   * profil — les goûts d'abord, la couleur ensuite, le récapitulatif en dernier (et il mène au dressing). Les tailles,
   * simple donnée pratique, passent avant ces cinq sections et n'en font pas partie : le fil « n / N · Section » ne les
   * compte pas.
   */
  /**
   * LES CINQ ÉTAPES COULEUR (25/09/2026, maquette « Onboarding Couleurs »).
   *
   * Le parcours précédent en comptait TROIS, pas quatre comme le brief le
   * supposait : `pal_couleurs` → `pal_ressenti` → `pal_recap`, l'affinité et
   * l'intensité étant déjà fusionnées dans « Deux précisions rapides ».
   * Il n'y avait donc pas d'étape affinité à supprimer, mais une étape à
   * scinder.
   *
   * L'AFFINITÉ DISPARAÎT, ET C'EST LE FOND DU CHANGEMENT. Demander « tes
   * couleurs penchent plutôt vers le chaud ou le froid ? » à côté d'une vraie
   * analyse colorimétrique entretenait la confusion entre ce qu'on aime et ce
   * qui nous va. Le champ reste en base, lu, mais plus rien ne l'écrit.
   *
   * Aucun titre ne dit « palette » ni « colorimétrie » avant l'étape qui en
   * parle : le surtitre de la première est « Tes couleurs », pas « Ta
   * palette ».
   */
  { key: "pal_couleurs", kicker: "Tes couleurs", title: "Quelles couleurs aimes-tu porter ?", subtitle: "Choisis les couleurs que tu aimes porter ou aimerais porter souvent." },
  // L'intensité n'est plus une étape (31/10/2026, arbitrage 7) : elle est posée sous les couleurs, sur le même écran.
  /*
   * LE PARCOURS COLORIMÉTRIE (refonte UX/UI du 30/09/2026) : présentation,
   * quatre questions, analyse, résultat, « Et maintenant ? ». Les sous-écrans
   * de l'étape « colorimetrie » ont leur propre en-tête (enTeteColorimetrie
   * plus bas) ; ces textes-ci sont ceux de la présentation. Le titre du
   * résultat est la saison trouvée.
   */
  // Un écran depuis le 31/10/2026 (lot 3). Titre et sous-titre du brief, au tutoiement de l'app ; le surtitre reprend deux repères de
  // l'ancienne présentation, toujours vrais : rapide, et aucune photo.
  { key: "colorimetrie", kicker: "Environ 1 minute · sans photo", title: "Ta colorimétrie", subtitle: "Quelques informations pour identifier les couleurs qui te mettent en valeur." },
  { key: "colorimetrie_resultat", kicker: "Ta colorimétrie", title: "Ta colorimétrie", subtitle: "" },
  // « Et maintenant ? » n'est plus une étape (31/10/2026, arbitrage 7) : ses trois bénéfices s'affichent sous « Ta palette ».
  /*
   * LA MÉTÉO (12/11/2026, brief 2.3, point 3, EtapeMeteo.tsx). La demande de localisation du téléphone est expliquée AVANT de s'ouvrir,
   * et ne s'ouvre que sur « Activer ma localisation ». Texte du brief au tutoiement de l'app ; « ta destination » est devenu « l'endroit
   * où tu te trouves » : c'est la position qui règle la météo des tenues du jour (la valise, elle, suit la destination saisie).
   */
  {
    key: "meteo",
    kicker: "Ta météo",
    title: "Des recommandations adaptées à ta météo",
    subtitle: "Capsela adapte tes tenues aux conditions météo. Autorise l'accès à ta localisation pour qu'elles suivent l'endroit où tu te trouves, ou indique ta ville.",
  },
  // LA SYNTHÈSE (15/11/2026, brief « Refonte UX/UI – Étape 6/7 », SyntheseProfil.tsx) : textes du brief.
  { key: "pal_recap", kicker: "Ton univers prend forme", title: "Ton profil Capsela est prêt !", subtitle: "Voici le résultat de ton onboarding. Il va guider la création de ta première capsule." },
] as const;

// Les tailles prennent la même marque de sélection que les cartes (31/10/2026, revue de cohérence) : bordure terracotta et fond
// teinté, plus l'encre pleine. Bordure d'épaisseur fixe : la puce ne bouge pas au toucher.
function chipCls(on: boolean): string {
  return (
    "px-4 py-[11px] rounded-full text-[13px] cursor-pointer font-sans text-ink border-[1.5px] transition-colors duration-150 " +
    (on ? "border-terracotta bg-selected-bg" : "bg-card border-border")
  );
}

/**
 * Luminance perçue d'une teinte hex — décide si la coche de sélection doit
 * être blanche (pastille foncée) ou terracotta (pastille très claire, brief
 * UX "Ta palette" du 24/08/2026, point 3 : jamais de coche blanche
 * illisible sur Blanc/Crème/Sable...). Seuil 0,6, cohérent avec les 5
 * teintes explicitement citées comme "très claires" dans le brief.
 */
function isLightColor(hex: string): boolean {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/**
 * Grille de pastilles de la palette personnelle — sélection multiple, sans
 * maximum depuis le 30/10/2026 (six auparavant). Contour unique terracotta + coche à la sélection (remplace
 * le double anneau décoratif crème/terracotta) ; bordure neutre du Design
 * System (--color-border) hors sélection, y compris pour les teintes très
 * claires qui s'y fondaient auparavant. Correctif 24/08/2026 (2e retour) :
 * les pastilles non sélectionnées restent toujours au rendu normal, y
 * compris à 6/6 — plus d'atténuation opacity-40, le compteur "6 sur 6"
 * suffit à communiquer la limite ; toggleCouleur reste seul responsable
 * du blocage de la 7e sélection.
 */
function PaletteDots({
  options,
  selected,
  onSelect,
}: {
  options: [string, string][];
  selected: string[];
  onSelect: (hex: string) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-x-3 gap-y-5 mt-[26px]">
      {options.map(([name, hex]) => {
        const on = selected.includes(hex);
        const checkColor = isLightColor(hex) ? "var(--color-terracotta)" : "#FFFFFF";
        return (
          <button key={hex} onClick={() => onSelect(hex)} className="flex flex-col items-center gap-[8px] cursor-pointer">
            <span
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{
                background: hex,
                boxShadow: on ? "0 0 0 2px var(--color-terracotta)" : "inset 0 0 0 1px var(--color-border)",
              }}
            >
              {on && (
                <svg width="14" height="11" viewBox="0 0 11 9" fill="none">
                  <path d="M1 4.5L4 7.5L10 1" stroke={checkColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <span className={"text-[10px] text-center leading-[1.3] " + (on ? "text-ink" : "text-muted")}>{name}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Carte d'une option à visuel (mise en valeur, coupes — 31/10/2026). Même langage que les cartes de style : bordure fixe dont
 * seule la couleur change, anneau de 1 px et coche terracotta à la sélection, visuel 3:4 sans rognage. Sans visuel (côté homme,
 * visuels à produire), la carte garde son libellé seul — jamais une image d'un autre genre.
 */

/**
 * UNE CARTE À VISUEL CENTRÉ (06/12/2026, silhouettes plus petites, maquette validée) : l'illustration au centre, le libellé dessous,
 * la même coche et les mêmes états que CarteChoix.
 */
function CarteCentree({ libelle, visuel, on, onClick }: { libelle: string; visuel: React.ReactNode; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={
        "relative rounded-tuile border-[1.5px] cursor-pointer flex flex-col items-center gap-[8px] px-[10px] pt-[12px] pb-[12px] text-center transition-[border-color,box-shadow,background-color] duration-[180ms] ease-out motion-reduce:transition-none " +
        (on ? "border-terracotta" : "border-border")
      }
      style={{ background: on ? "var(--color-selected-bg)" : "var(--color-card)", boxShadow: on ? "0 0 0 1px var(--color-terracotta)" : "none" }}
    >
      {visuel}
      <span className="t-titre-vignette text-ink">{libelle}</span>
      {on && (
        <span className="absolute top-[9px] right-[9px] w-[21px] h-[21px] rounded-full flex items-center justify-center bg-terracotta">
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none" className="coche-style">
            <path d="M1 4.5L4 7.5L10 1" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </button>
  );
}

function CarteChoix({ libelle, visuel, on, onClick }: { libelle: string; visuel: string | null; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={
        "relative text-left rounded-tuile overflow-hidden border-[1.5px] cursor-pointer flex flex-col transition-[border-color,box-shadow,background-color] duration-[180ms] ease-out motion-reduce:transition-none " +
        (on ? "border-terracotta" : "border-border")
      }
      style={{ background: on ? "var(--color-selected-bg)" : "var(--color-card)", boxShadow: on ? "0 0 0 1px var(--color-terracotta)" : "none" }}
    >
      {visuel && (
        <div className="w-full flex-shrink-0 bg-border" style={{ aspectRatio: "3/4" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={visuel} alt="" width={300} height={400} loading="lazy" decoding="async" className="w-full h-full object-cover block" />
        </div>
      )}
      <span
        className="absolute top-[9px] right-[9px] w-[21px] h-[21px] rounded-full flex items-center justify-center border-[1.5px] transition-colors duration-[180ms] motion-reduce:transition-none"
        style={{ background: on ? "var(--color-terracotta)" : "#FFFFFF", borderColor: on ? "var(--color-terracotta)" : "#B08968" }}
      >
        {on && (
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none" className="coche-style">
            <path d="M1 4.5L4 7.5L10 1" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <div className={"px-[13px] " + (visuel ? "py-[11px]" : "py-[18px] pr-[40px]")}>
        <div className="t-titre-vignette text-ink">{libelle}</div>
      </div>
    </button>
  );
}

export default function ProfileSetupScreen() {
  const { profile, saveProfile, saveColorimetrie } = useAuth();
  const { state, actions } = useCapsela();
  const [draft, setDraft] = useState<Profile>(profile);
  // Figé à l'ouverture (12/11/2026) : la progression est désormais enregistrée à chaque étape, prénom compris ; relire le profil
  // retirerait l'étape « prénom » de la liste en cours de route et décalerait toutes les suivantes.
  const [prenomDemande] = useState(() => !profile.displayName.trim());
  // Étape "prenom" masquée dès qu'un prénom est déjà connu (saisi à
  // l'inscription par e-mail, ou repris des métadonnées Google) — jamais
  // redemandé pour rien (correctif 24/08/2026).
  /**
   * L'ÉTAPE RÉSULTAT N'EXISTE QUE S'IL Y A UN RÉSULTAT. Passer l'analyse, ou
   * la voir échouer, mène directement au récapitulatif — le brief le demande,
   * et un écran de résultat vide serait de toute façon absurde.
   *
   * Un filtre plutôt qu'un saut d'index : la progression reste DÉRIVÉE de la
   * liste d'étapes. Elle annonce donc 4 tant qu'aucune analyse n'a abouti, 5
   * dès qu'une a réussi — elle ne promet jamais un écran qui ne viendra pas.
   */
  const STEPS = ALL_STEPS.filter(
    (s) =>
      (s.key !== "morpho" || draft.gender === "femme") &&
      (s.key !== "mise_en_valeur" || miseEnValeurPosee(draft.gender)) &&
      // L'étape prénom n'est posée qu'à qui n'en a pas — sauf quand on vient
      // explicitement la modifier (Mon compte → Prénom, 26/09/2026) : sans
      // cette exception, l'édition ouvrait l'étape « genre ».
      (s.key !== "prenom" || prenomDemande || (state.profileSetupFromEdit && state.profileSetupStep === "prenom")) &&
      (s.key !== "colorimetrie_resultat" || colorimetrieUtilisable(draft.colorimetrie)) &&
      // GENRE ET TAILLES SUR UN ÉCRAN (31/10/2026, brief) : les tailles sont posées sous le genre. L'étape « taille » seule ne sert
      // plus qu'à les modifier depuis Mon profil.
      (s.key !== "taille" || (state.profileSetupFromEdit && state.profileSetupStep === "taille")) &&
      // La météo se règle ensuite dans Réglages, Météo et localisation : l'étape n'existe que pendant l'inscription.
      (s.key !== "meteo" || !state.profileSetupFromEdit)
  );
  // UNE COLORIMÉTRIE DÉJÀ FAITE SE RETROUVE, ELLE NE SE REFAIT PAS (14/10/2026, demandé : « si l'utilisateur a déjà fait le test et revient
  // à cette étape, le résultat déjà obtenu doit s'afficher, avec la possibilité de refaire le test »). Arriver sur l'étape colorimétrie —
  // par l'avant, par l'arrière ou depuis le profil — avec un résultat exploitable ouvre directement « Ta palette », qui porte le lien
  // « Refaire le test ». La présentation et le questionnaire ne s'ouvrent que pour une première fois, ou sur ce lien.
  const dejaFaite = colorimetrieUtilisable(draft.colorimetrie);
  const sansPresentationDejaFaite = (i: number) => (dejaFaite && STEPS[i]?.key === "colorimetrie" ? i + 1 : i);
  const [step, setStep] = useState(() =>
    sansPresentationDejaFaite(Math.max(0, STEPS.findIndex((s) => s.key === (state.profileSetupStep || "genre"))))
  );
  const [guideOpen, setGuideOpen] = useState(false);
  /** Le quiz silhouette (06/12/2026, quizSilhouette.ts) : ouvert par la carte « Je ne sais pas » ; null, les cartes. */
  const [quiz, setQuiz] = useState<EtatQuiz | null>(null);
  // Le parcours colorimétrie (colorimetrieParcours.ts). Repris avec les
  // réponses déjà enregistrées : revenir sur l'étape montre ce qu'on avait choisi.
  const [colo, setColo] = useState<ParcoursColorimetrie>(() => parcoursInitial(reponsesEnListe(profile.colorimetrie?.reponses)));

  const patch = (p: Partial<Profile>) => setDraft((d) => ({ ...d, ...p }));
  const patchSilhouette = (p: Partial<PreferencesSilhouette>) =>
    setDraft((d) => ({ ...d, preferencesSilhouette: { ...d.preferencesSilhouette, ...p } }));
  // LE RÉCAPITULATIF SE MODIFIE SECTION PAR SECTION (31/10/2026, brief) : toucher une ligne ouvre son étape, et « Continuer »
  // y ramène directement, sans rejouer les étapes intermédiaires.
  const [retourRecap, setRetourRecap] = useState(false);

  // Autant de couleurs qu'on veut depuis le 30/10/2026 (demandé) ; six au plus auparavant (brief UX « Ta palette » du 24/08/2026).
  const toggleCouleur = (hex: string) => {
    const cur = draft.paletteCouleurs;
    if (cur.includes(hex)) return patch({ paletteCouleurs: cur.filter((x) => x !== hex) });
    patch({ paletteCouleurs: [...cur, hex] });
  };
  // Un à trois styles (trois depuis le 11/11/2026, demandé par la propriétaire ; deux du 05/10/2026 ; avant : sélection unique, arbitrage
  // du 20/08/2026 reconduit après un essai de multi-sélection le même jour) : le premier choisi est le principal.
  // Un style au-delà du plafond est BLOQUÉ, pas substitué (07/10/2026) : le remplacer en silence changeait un choix sans le dire.
  // Seuls comptent les styles que le genre propose (stylesDuGenre) : un style resté d'un autre genre (Glamour après un passage à Homme) ne
  // doit ni occuper une des places ni rester dans le profil.
  // Le vote sur un style (J'aime / Pas pour moi) et son plafond : voterStyle (profile.ts), appelé par DecouverteStyles (14/11/2026).
  // Le refus d'un quatrième « J'aime », dit un instant dans « Mes styles sélectionnés » (le pied de l'étape) ; un nouveau refus relance
  // son délai (le compteur change à chaque refus).
  const [refusStyle, setRefusStyle] = useState<{ libelle: string; n: number } | null>(null);
  const signalerRefusStyle = (libelle: string | null) => setRefusStyle((r) => (libelle ? { libelle, n: (r?.n ?? 0) + 1 } : null));
  useEffect(() => {
    if (!refusStyle) return;
    const t = setTimeout(() => setRefusStyle(null), 3500);
    return () => clearTimeout(t);
  }, [refusStyle]);

  // Édition ciblée d'une seule étape (recette 22/08/2026, signalé : "si je
  // change mon style je ne devrai pas avoir à chaque fois l'écran
  // morphologie") — en mode édition (fromEdit), "Continuer" termine et
  // revient dès la fin de l'étape d'entrée, sans enchaîner sur les étapes
  // suivantes qui n'ont rien à voir (ex. style → morpho, pur hasard de
  // l'ordre de ALL_STEPS). Seul le groupe palette (pal_couleurs → pal_ressenti
  // → pal_recap) reste multi-étapes même en édition : ces trois étapes
  // forment un seul geste ("Mes goûts"), jamais séparables.
  const PALETTE_GROUP = ["pal_couleurs", "colorimetrie", "colorimetrie_resultat", "pal_recap"];
  const entryStepKey = state.profileSetupStep || "genre";
  const editGroupEndKey = PALETTE_GROUP.includes(entryStepKey) ? "pal_recap" : entryStepKey;
  const editGroupEndIndex = STEPS.findIndex((s) => s.key === editGroupEndKey);
  const isLast = step >= STEPS.length - 1 || (state.profileSetupFromEdit && step >= editGroupEndIndex);

  // LA PROGRESSION EST GARDÉE EN BASE (12/11/2026, onboarding.ts) : à chaque étape franchie pendant l'inscription, le brouillon et
  // l'étape atteinte sont enregistrés (`completed` reste faux). Fermer l'app ou se déconnecter reprend là. Jamais en modification depuis
  // Mon profil, ni pour un profil déjà terminé.
  const enregistrerProgression = (cle: string | undefined) => {
    if (state.profileSetupFromEdit || profile.completed || !cle) return;
    void saveProfile({ ...draft, completed: false, prefs: { ...draft.prefs, onboardingEtape: cle } });
  };
  // L'onboarding commencé est gardé DÈS L'OUVERTURE (12/11/2026) : sans cela, un compte neuf qui ferme l'app avant le premier
  // « Continuer » n'aurait rien en base qui dise qu'il a commencé, et serait traité ensuite comme un compte existant (onboarding.ts).
  const marqueRef = useRef(false);
  useEffect(() => {
    if (marqueRef.current || profile.prefs.onboardingEtape) return;
    marqueRef.current = true;
    enregistrerProgression(STEPS[step]?.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // UNE SEULE CRÉATION (15/11/2026, brief de la synthèse) : le bouton, le compte à rebours ou un double toucher ne lancent la fin du
  // parcours qu'une fois ; le bouton dit qu'elle est en cours. Un échec rend la main.
  // Un toucher est un événement « discret » : React applique `creation` avant le suivant, un double toucher trouve donc le verrou posé.
  const [creation, setCreation] = useState(false);
  /** L'étape de la prochaine information manquante, autre que celle qu'on vient d'ouvrir ; null s'il n'y en a plus (ou c'est le genre). */
  const etapeSuivanteManquante = (p: Profile): string | null => {
    const prochaine = prochaineActionProfil(p);
    const etape = prochaine ? etapeDuChamp(prochaine.cle) : null;
    return etape && etape !== state.profileSetupStep ? etape : null;
  };
  const finish = async (vers: "dressing" | "capsule" = "dressing") => {
    if (creation) return;
    setCreation(true);
    try {
      await terminer(vers);
    } catch {
      setCreation(false);
    }
  };
  const terminer = async (vers: "dressing" | "capsule") => {
    // La fin du parcours efface l'étape gardée : un profil terminé n'a plus rien à reprendre.
    const { onboardingEtape: _fini, ...prefs } = draft.prefs;
    void _fini;
    const enregistre = { ...draft, prefs, completed: true };
    await saveProfile(enregistre);
    // LES ÉTAPES MANQUANTES À LA SUITE (04/12/2026, profileSetupEnchainer) : l'information suivante qui manque s'ouvre, jusqu'à la
    // dernière, puis retour à l'écran d'appel. Jamais deux fois la même étape (une information restée vide ne fait pas boucler).
    const suivante = state.profileSetupFromEdit && state.profileSetupEnchainer ? etapeSuivanteManquante(enregistre) : null;
    if (suivante) actions.goProfileSetup(suivante, true, { enchainer: true, retour: state.profileSetupReturn });
    else if (state.profileSetupFromEdit) actions.go(state.profileSetupReturn);
    // Le parcours mène au dressing : l'écran Dressing vide (01/11/2026, demandé), qui explique par quoi commencer, garde « Ajouter ma
    // première pièce » et propose la capsule et des idées de looks. Avant (07/10/2026) : l'ajout d'une pièce s'ouvrait directement.
    // « Voir ma capsule » (15/11/2026, bloc « Ta première capsule » de la synthèse) : la même fin de parcours, puis l'écran Capsule.
    else if (vers === "capsule") actions.goCapsule();
    else actions.goWardrobe();
  };

  const indexRecap = STEPS.findIndex((s) => s.key === "pal_recap");
  const next = () => {
    if (retourRecap && indexRecap >= 0 && STEPS[step]?.key !== "pal_recap") {
      setRetourRecap(false);
      enregistrerProgression(STEPS[indexRecap]?.key);
      return setStep(indexRecap);
    }
    if (isLast) return finish();
    // En arrivant sur la colorimétrie PAR L'AVANT, on retrouve le formulaire (réponses déjà données gardées).
    if (STEPS[step + 1]?.key === "colorimetrie") setColo((p) => ({ ...p, vue: "formulaire" }));
    const suivante = sansPresentationDejaFaite(step + 1);
    enregistrerProgression(STEPS[suivante]?.key);
    setStep(suivante);
  };

  /*
   * AVANCER SEUL QUAND LA RÉPONSE EST DONNÉE (04/11/2026, demandé : « si les réponses ont été données il faut par défaut passer aux
   * étapes suivantes » — arbitré : au choix, sur les questions à choix unique). Pendant l'inscription seulement : en modification
   * depuis Mon profil, on garde la main sur « Enregistrer ».
   *   · Silhouette, seule question à réponse unique sur son écran : l'étape suivante s'ouvre, après un court instant pour voir
   *     la sélection se marquer.
   *   · Genre : l'écran porte aussi les tailles, qui apparaissent au choix ; il défile jusqu'à elles.
   *   · Colorimétrie : quatre questions sur un écran ; il défile jusqu'à la suivante sans réponse.
   * Désélectionner (toucher la réponse déjà choisie) n'avance jamais.
   */
  const minuterieAvance = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (minuterieAvance.current) clearTimeout(minuterieAvance.current);
  }, [step]);
  const avancerApresChoix = () => {
    if (state.profileSetupFromEdit) return;
    if (minuterieAvance.current) clearTimeout(minuterieAvance.current);
    minuterieAvance.current = setTimeout(next, 280);
  };
  const defilerVers = (id: string) => {
    if (state.profileSetupFromEdit) return;
    // Après le rendu : la cible (les tailles) n'existe qu'une fois le choix posé.
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  // EN MODIFICATION, LE RETOUR RAMÈNE À L'ÉCRAN D'APPEL (25/09/2026). Avant,
  // ouvrir « Style » depuis le profil puis toucher le chevron remontait les
  // étapes précédentes de l'onboarding (Tailles, Palette…) au lieu de rendre
  // la main. On ne recule plus qu'à l'intérieur du groupe édité (la palette
  // et ses étapes), puis on revient d'où l'on venait : Mon profil ou
  // Mon compte.
  const entryIndex = Math.max(0, STEPS.findIndex((s) => s.key === entryStepKey));
  const back = () => {
    // Dans le parcours colorimétrie, le retour ramène d'abord de « Pas de saison nette » au formulaire.
    if (STEPS[step]?.key === "colorimetrie") {
      const precedent = retourColorimetrie(colo);
      if (precedent) return setColo(precedent);
    }
    if (retourRecap && indexRecap >= 0) {
      setRetourRecap(false);
      return setStep(indexRecap);
    }
    // En reculant depuis « Ta palette », la présentation d'une colorimétrie déjà faite est sautée (cf. sansPresentationDejaFaite).
    const precedente = dejaFaite && STEPS[step - 1]?.key === "colorimetrie" && STEPS[step]?.key === "colorimetrie_resultat" ? step - 2 : step - 1;
    if (state.profileSetupFromEdit) {
      if (precedente >= entryIndex && step > entryIndex) setStep(precedente);
      else actions.go(state.profileSetupReturn);
      return;
    }
    if (precedente >= 0) setStep(precedente);
    else if (profile.completed) actions.goProfile();
  };
  const meta = STEPS[step];
  const enAnalyse = meta.key === "colorimetrie" && colo.vue === "analyse";
  // Aucun retour pendant l'analyse : elle dure moins de deux secondes.
  const indexColorimetrie = STEPS.findIndex((s) => s.key === "colorimetrie");
  const showBack = !enAnalyse && (step > 0 || state.profileSetupFromEdit || profile.completed || (meta.key === "colorimetrie" && colo.vue !== "formulaire"));

  /** Fin de l'analyse : le résultat (étape suivante), ou « Pas de saison nette » sur place. */
  const finAnalyse = () => {
    const { parcours, saison } = conclure(colo);
    setColo(parcours);
    if (!saison) return;
    const resultat = colorimetrieDeSaison(saison, "questionnaire", reponsesParQuestion(colo.reponses));
    patch({ colorimetrie: resultat });
    // Enregistré dès que le résultat s'affiche (01/10/2026, demandé) : fermer l'app avant la fin
    // du parcours ne le perd plus. Seule la colorimétrie est écrite, pas le profil entier.
    void saveColorimetrie(resultat);
    setStep(step + 1);
  };
  const passerColorimetrie = () => {
    patch({ colorimetrie: COLORIMETRIE_VIDE });
    setStep(step + 1);
  };

  /** L'en-tête de chaque écran : celui de l'étape, sauf dans le parcours colorimétrie où il suit le sous-écran. */
  const saisonResultat = estSaison(draft.colorimetrie?.saison) ? SAISONS[draft.colorimetrie.saison] : null;
  const enTete: { kicker: string | null; title: string; subtitle: string | null } =
    meta.key === "colorimetrie" && colo.vue === "analyse"
        ? { kicker: "Analyse en cours", title: "Capsela analyse tes réponses…", subtitle: null }
        : meta.key === "colorimetrie" && colo.vue === "indecis"
          ? {
              kicker: "Ta colorimétrie",
              title: "Pas de saison nette",
              subtitle:
                "Tes réponses ne penchent pas clairement vers une saison chaude ou froide. Plutôt que de choisir au hasard, Capsela conserve tes préférences de couleurs pour personnaliser tes recommandations.",
            }
          : meta.key === "colorimetrie_resultat"
            ? { kicker: meta.kicker, title: draft.colorimetrie?.libelle || meta.title, subtitle: saisonResultat?.description ?? null }
            : {
                // Sans étape Silhouette (profils homme, 15/11/2026), les questions de coupes ne parlent pas de « Ta silhouette ».
                kicker: meta.kicker === "Ta silhouette" && !STEPS.some((x) => x.key === "morpho") ? "Tes coupes" : meta.kicker,
                title: meta.title,
                subtitle: meta.subtitle || null,
              };
  const taillesBas = taillesBasFor(draft.gender);
  // Le fil d'Ariane discret (07/10/2026) : « 3 / 6 · Tes couleurs ». « Ton dressing » est la dernière section, ouverte
  // par le récapitulatif ; la silhouette n'existe pas pour tous les profils (cf. STEPS), le compte suit donc le parcours servi.
  /*
   * SIX ÉTAPES, PLUS SEPT (15/11/2026, arbitré par la propriétaire) : « Ton dressing » n'avait aucune question — c'était l'écran qui
   * s'ouvre après « Créer mon dressing » — et la dernière page affichait 6/7. Elle affiche maintenant 6/6.
   * AJUSTÉ PAR GENRE (même jour, demandé) : une section ne compte que si l'une de ses étapes est posée à ce profil (STEPS). Sans étape
   * Silhouette (profils homme), la section garde ses questions de coupes et s'appelle « Tes coupes ».
   */
  const avecSilhouette = STEPS.some((x) => x.key === "morpho");
  const SECTIONS: { label: string; cles: string[] }[] = [
    { label: "Ton style", cles: ["style"] },
    { label: avecSilhouette ? "Ta silhouette" : "Tes coupes", cles: ["morpho", "mise_en_valeur", "coupes"] },
    { label: "Tes couleurs", cles: ["pal_couleurs"] },
    { label: "Ta colorimétrie", cles: ["colorimetrie", "colorimetrie_resultat"] },
    { label: "Ta météo", cles: ["meteo"] },
    { label: "Ton profil", cles: ["pal_recap"] },
  ].filter((x) => x.cles.some((k) => STEPS.some((st) => st.key === k)));
  const sectionCourante = SECTIONS.findIndex((x) => x.cles.includes(meta.key));
  const filDArianne =
    !state.profileSetupFromEdit && !profile.completed && sectionCourante >= 0
      ? `${sectionCourante + 1} / ${SECTIONS.length} · ${SECTIONS[sectionCourante].label}`
      : null;
  // L'ÉTAPE MÉTÉO (EtapeMeteo.tsx). La fenêtre du système s'ouvre dans le geste même du toucher : getBrowserPosition demande
  // l'autorisation puis lit la position, sans délai ni demande différée.
  const [localisation, setLocalisation] = useState<EtatLocalisation>(draft.prefs.geoConsent && draft.prefs.weatherFromGeo ? "accordee" : "attente");
  const [villeOuverte, setVilleOuverte] = useState(false);
  const [villeChoisie, setVilleChoisie] = useState(false);
  const activerLocalisation = async () => {
    setLocalisation("enCours");
    const pos = await getBrowserPosition();
    if (!pos) {
      // Refus (ou service coupé) : pas de seconde demande, la ville prend le relais.
      setLocalisation("refusee");
      setVilleOuverte(true);
      setDraft((d) => ({ ...d, prefs: { ...d.prefs, geoConsent: false, weatherFromGeo: false } }));
      return;
    }
    const lieu = await fetchVilleParPosition(pos.coords.latitude, pos.coords.longitude);
    setLocalisation("accordee");
    setDraft((d) => ({ ...d, ...(lieu ? { city: lieu.name } : {}), prefs: { ...d.prefs, geoConsent: true, weatherFromGeo: true } }));
    // L'ÉTAPE S'ENCHAÎNE SEULE (15/11/2026, demandé : « continue l'étape sans attendre que l'on clique sur Continuer ») : la
    // localisation accordée, la coche s'affiche un instant puis l'étape suivante s'ouvre — pendant l'inscription seulement, comme
    // avancerApresChoix. « Continuer » reste là pour qui va plus vite.
    if (!state.profileSetupFromEdit) setAvanceMeteo(true);
  };
  const [avanceMeteo, setAvanceMeteo] = useState(false);
  // `next` lu au moment du déclenchement (après le rendu qui porte la ville trouvée), jamais celui de la fermeture d'avant.
  const nextRef = useRef<() => void>(() => {});
  useEffect(() => {
    nextRef.current = next;
  });
  useEffect(() => {
    if (!avanceMeteo || meta.key !== "meteo") return;
    const t = setTimeout(() => {
      setAvanceMeteo(false);
      nextRef.current();
    }, 1100);
    return () => clearTimeout(t);
  }, [avanceMeteo, meta.key]);

  /*
   * LE COMPTE À REBOURS DE LA SYNTHÈSE (15/11/2026, brief « Étape 6/7 », proposition d'expérience) : la synthèse en place, « On t'emmène
   * à la création de ton dressing dans 8 secondes… » sous le bouton, avec une barre discrète ; au bout, la fin du parcours, comme le
   * bouton. Seulement pendant l'inscription. LE MOINDRE GESTE L'ARRÊTE POUR DE BON — toucher, défiler, une touche, ouvrir un
   * « Modifier » : la création ne part jamais pendant qu'on consulte ou modifie son profil. Durée réglable, 0 le coupe
   * (DECOMPTE_SYNTHESE_S et le réglage de l'appareil, syntheseProfil.ts).
   */
  // L'emplacement des gestes de l'étape Style, dans le pied (DecouverteStyles, `cibleGestes`).
  const [cibleGestes, setCibleGestes] = useState<HTMLDivElement | null>(null);
  const [decompteArrete, setDecompteArrete] = useState(false);
  const [dureeDecompte] = useState(() => dureeDecompteSynthese());
  const decompteActif = meta.key === "pal_recap" && isLast && !state.profileSetupFromEdit && !profile.completed && !decompteArrete && !creation && dureeDecompte > 0;
  const [ecoule, setEcoule] = useState<number | null>(null);
  useEffect(() => {
    if (!decompteActif) return;
    let n = 0;
    let iv: ReturnType<typeof setInterval> | undefined;
    // Le temps que les blocs soient entrés (moins d'une seconde), puis une seconde par seconde.
    const t0 = setTimeout(() => {
      setEcoule(0);
      iv = setInterval(() => setEcoule(++n), 1000);
    }, 900);
    const arreter = () => setDecompteArrete(true);
    const gestes = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    gestes.forEach((e) => document.addEventListener(e, arreter, { capture: true, passive: true }));
    return () => {
      clearTimeout(t0);
      if (iv) clearInterval(iv);
      gestes.forEach((e) => document.removeEventListener(e, arreter, { capture: true }));
    };
  }, [decompteActif]);
  const restantDecompte = decompteActif && ecoule != null ? Math.max(0, dureeDecompte - ecoule) : null;
  const finishRef = useRef<() => void>(() => {});
  useEffect(() => {
    finishRef.current = () => void finish();
  });
  useEffect(() => {
    if (restantDecompte === 0) finishRef.current();
  }, [restantDecompte]);
  // Seules les étapes style et palette exigent une sélection non vide
  // (styles : recette 20/08/2026 ; palette : Tâche 8, min 1 couleur) — les
  // autres étapes gardent leur comportement existant, jamais bloquant.
  const canContinue =
    (meta.key !== "prenom" || draft.displayName.trim().length > 0) &&
    // LE GENRE EST UNE RÉPONSE OBLIGATOIRE (12/11/2026, brief 2.3, point 2.3) : sans lui, le moteur ne sait pas quel univers du catalogue
    // proposer (univers.ts) — on pouvait jusqu'ici « Continuer » sans choisir, et un profil homme recevait des pièces femme.
    (meta.key !== "genre" || draft.gender !== null) &&
    (meta.key !== "style" || draft.styles.length > 0) &&
    (meta.key !== "pal_couleurs" || draft.paletteCouleurs.length >= MIN_PALETTE_COULEURS) &&
    // Les coupes demandent une réponse (« Cela dépend du vêtement » en est une) ; la mise en valeur est facultative.
    (meta.key !== "coupes" || draft.preferencesSilhouette.coupes !== null);

  // Contenu de l'écran, identique quelle que soit l'étape — extrait dans
  // une variable (correctif 24/08/2026, 2e retour) pour pouvoir l'insérer
  // soit dans le conteneur scrollable unique historique (toutes les étapes
  // sauf pal_couleurs, structure inchangée), soit dans la zone scrollable
  // d'un layout à deux zones distinctes pour pal_couleurs (cf. plus bas) —
  // jamais un second rendu divergent du même contenu.
  const blocTailles = (
        <div className="mt-[26px]">
          <div className="t-surtitre text-muted mb-[11px]">Taille de haut</div>
          <div className="flex gap-2 flex-wrap">
            {TAILLES_HAUT.map((t) => (
              <button key={t} onClick={() => patch({ tailleHaut: t })} className={chipCls(draft.tailleHaut === t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="t-surtitre text-muted mt-[22px] mb-[11px]">
            {tailleBasLabelFor(draft.gender)}
          </div>
          <div className="flex gap-2 flex-wrap">
            {taillesBas.map((t) => (
              <button key={t} onClick={() => patch({ tailleBas: t })} className={chipCls(draft.tailleBas === t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="t-surtitre text-muted mt-[22px] mb-[11px]">Pointure</div>
          {/* La pointure en liste, comme les tailles (04/12/2026, demandé ; pointuresFor). */}
          <div className="flex gap-2 flex-wrap">
            {pointuresFor(draft.gender, draft.pointure).map((t) => (
              <button key={t} onClick={() => patch({ pointure: t })} className={chipCls(draft.pointure === t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
  );

  const pageBody = (
    <>
      {/* LE RETOUR DANS LE BANDEAU (15/11/2026, demandé : « harmonise la place du bouton Retour sur toutes les étapes pour le remonter
          comme sur Mon profil ») : il occupe la gouttière gauche du bandeau du logo (AppHeader, onBack), comme sur les écrans secondaires,
          au lieu d'une rangée à lui sous le logo. Sans retour (première question, analyse), la gouttière reste réservée : rien ne bouge.
          Le fil d'étapes passe juste dessous, centré, et les écarts sont resserrés — l'étape Style remonte d'autant. */}
      <AppHeader showAvatar={false} onBack={showBack ? back : undefined} backLabel="Revenir à l'étape précédente" />
      {/* Pendant l'analyse, aucun compteur. */}
      {!enAnalyse && (
        <div className="flex justify-center mt-[6px]">
          <FilEtapes total={STEPS.length} courante={step} />
        </div>
      )}
      {filDArianne ? (
        <div className="text-center text-[11px] text-muted mt-[6px] h-[16px] leading-[16px]" aria-live="polite">
          {filDArianne}
        </div>
      ) : null}

      {/* L'étape Style, resserrée (14/11/2026, demandé : « enlève de la marge avant le composant ») : la place va au visuel du style. */}
      <div className={meta.key === "style" ? "mt-[8px]" : "mt-[16px]"}>
        {enTete.kicker && <div className="t-surtitre text-terracotta">{enTete.kicker}</div>}
        <div className="t-titre-ecran text-ink mt-3" style={{ textWrap: "balance" }}>{avecTraitsDUnion(enTete.title)}</div>
        {enTete.subtitle && <div className="t-chapeau text-muted mt-[10px]">{enTete.subtitle}</div>}
        {meta.key === "pal_couleurs" && draft.paletteCouleurs.length > 0 && (
          <div className="text-[12px] text-muted mt-[6px]">
            {draft.paletteCouleurs.length} {draft.paletteCouleurs.length > 1 ? "couleurs sélectionnées" : "couleur sélectionnée"}
          </div>
        )}
        {/* LA PHRASE QUI ÉVITE LE MALENTENDU CENTRAL de ce parcours (« Tes préférences sont indépendantes de ta colorimétrie ») : aimer
            une couleur et être mise en valeur par elle sont deux choses, et l'app en fait deux étapes distinctes. Déplacée le 04/12/2026
            dans le pied, au-dessus du bouton (variante 4 de la planche, choisie par la propriétaire) : la grille remonte sous le titre. */}
      </div>

      {meta.key === "prenom" && (
        <div className="mt-[26px]">
          <Input
            placeholder="Prénom"
            value={draft.displayName}
            onChange={(e) => patch({ displayName: e.target.value })}
            autoFocus
          />
        </div>
      )}

      {meta.key === "genre" && (
        <div className="flex flex-col gap-[10px] mt-[26px]">
          {GENDERS.map((g) => (
            <OptionRow
              key={g.key}
              label={g.label}
              on={draft.gender === g.key}
              onClick={() => {
                patch({ gender: g.key });
                defilerVers("tailles-inscription");
              }}
            />
          ))}
        </div>
      )}
      {/* Les tailles sous le genre (31/10/2026) : elles n'apparaissent qu'une fois le genre choisi, dont dépend la liste des tailles
          de bas. En modification depuis Mon profil, chaque information garde son propre écran. */}
      {meta.key === "genre" && !state.profileSetupFromEdit && draft.gender && (
        <>
          <div id="tailles-inscription" className="t-surtitre text-muted mt-[30px] scroll-mt-4">Tes tailles habituelles</div>
          <div className="text-[12px] text-muted mt-[6px]">Pré-remplies quand tu ajoutes une pièce.</div>
          {blocTailles}
        </>
      )}

      {meta.key === "meteo" && (
        <EtapeMeteo
          etat={localisation}
          ville={villeChoisie || localisation === "accordee" ? draft.city : ""}
          villeOuverte={villeOuverte}
          onVille={(nom) => {
            patch({ city: nom });
            setVilleChoisie(true);
          }}
        />
      )}

      {meta.key === "pal_couleurs" && (
        <PaletteDots options={PAL_COULEURS} selected={draft.paletteCouleurs} onSelect={toggleCouleur} />
      )}
      {meta.key === "pal_couleurs" && (
        // Même construction que « Tes tailles habituelles » sous le genre : une section secondaire d'un écran se signale par un
        // surtitre et une ligne d'aide, jamais par un second titre.
        <>
          <div className="t-surtitre text-muted mt-[30px]">Ton intensité de couleurs</div>
          <div className="text-[12px] text-muted mt-[6px]">Celle que tu portes volontiers. Facultatif.</div>
        </>
      )}

      {/* L'intensité seule, en cartes radio pleine largeur plutôt qu'en chips
          (maquette du 25/09) : quatre libellés longs en chips produisaient
          deux rangs irréguliers. `OptionRow` est le composant déjà utilisé
          par l'étape Genre — même marque de sélection. Depuis le 30/09/2026,
          chaque carte montre aussi cinq pastilles de sa famille de couleurs
          et une phrase (INTENSITE_VISUELS) : on compare les quatre d'un coup
          d'œil, sans que le choix enregistré change. */}
      {meta.key === "pal_couleurs" && (
        <div className="flex flex-col gap-[10px] mt-[14px]">
          {INTENSITE_OPTIONS.map((it: Intensite) => (
            <OptionRow
              key={it}
              label={it}
              accent
              vignette={INTENSITE_VISUELS[it].etoffe}
              description={INTENSITE_VISUELS[it].description}
              on={draft.paletteIntensite === it}
              onClick={() => patch({ paletteIntensite: it })}
            />
          ))}
        </div>
      )}

      {/* Le corps du parcours colorimétrie ; son bouton principal et son lien
          secondaire sont dans le pied d'écran (piedColorimetrie). */}
      {meta.key === "colorimetrie" && colo.vue === "formulaire" && (
        <FormulaireColorimetrie
          principales={QUESTIONS_PRINCIPALES}
          pourAffiner={QUESTIONS_POUR_AFFINER}
          reponses={colo.reponses}
          onChoisir={(q, i) => {
            const deja = colo.reponses[q] === i;
            setColo((p) => choisir(p, q, i));
            if (deja) return;
            const ordre = [...QUESTIONS_PRINCIPALES, ...QUESTIONS_POUR_AFFINER];
            const suivante = ordre.slice(ordre.indexOf(q) + 1).find((x) => colo.reponses[x] == null && x !== q);
            if (suivante !== undefined) defilerVers(`colo-question-${suivante}`);
          }}
        />
      )}
      {meta.key === "colorimetrie" && colo.vue === "analyse" && <AnalyseColorimetrie onFini={finAnalyse} />}
      {meta.key === "colorimetrie" && colo.vue === "indecis" && <IndecisColorimetrie />}
      {meta.key === "colorimetrie_resultat" && <ResultatColorimetrie colorimetrie={draft.colorimetrie} intensite={draft.paletteIntensite} />}
      {meta.key === "colorimetrie_resultat" && <SuiteColorimetrie />}

      {meta.key === "pal_recap" && (
        <SyntheseProfil
          profil={draft}
          saisonCapsule={state.capsuleSeason || currentSeasonKey()}
          modifiable={(etape) => STEPS.some((x) => x.key === etape)}
          onVoirCapsule={!state.profileSetupFromEdit && isLast ? () => void finish("capsule") : undefined}
          onModifier={(etape) => {
            // Ouvrir une modification arrête le compte à rebours pour de bon : la création ne part jamais pendant une modification.
            setDecompteArrete(true);
            setRetourRecap(true);
            setStep(sansPresentationDejaFaite(STEPS.findIndex((x) => x.key === etape)));
          }}
        />
      )}

      {meta.key === "taille" && blocTailles}

      {/* LA DÉCOUVERTE DES STYLES (14/11/2026, brief « Refonte UX/UI – Onboarding Choix des styles ») : les styles un à un, J'aime / Pas
          pour moi, comme les suggestions de la capsule, à la place de la grille de cartes ; les styles choisis restent visibles dessous
          (« Mes styles sélectionnés »), et le refus d'un quatrième se dit là, à côté d'eux. Même brouillon, mêmes ids, même plafond. */}
      {meta.key === "style" && (
        <DecouverteStyles gender={draft.gender} styles={stylesDuGenre(draft.styles, draft.gender)} onChange={(styles) => patch({ styles })} onRefus={signalerRefusStyle} cibleGestes={cibleGestes} />
      )}

      {meta.key === "morpho" && quiz === null && (
        <>
          {/* SILHOUETTES ILLUSTRÉES (01/11/2026, choix de la propriétaire : contour au trait, aucun visage ni détail ; 06/12/2026 : plus
              petites, une forme pâle derrière chacune, IllustrationSilhouette). Les cinq ont la même hauteur, la même posture et le même
              trait : aucune ne paraît plus ou moins flatteuse qu'une autre (règle du projet). « Je ne sais pas » ouvre le quiz. */}
          <div className="grid grid-cols-2 gap-[11px] mt-[22px]">
            {MORPHOLOGIES.map((m) => (
              <CarteCentree
                key={m}
                libelle={MORPHOLOGY_LABELS[m]}
                visuel={<IllustrationSilhouette morphology={m} />}
                on={draft.morphology === m}
                onClick={() => {
                  patch({ morphology: m });
                  avancerApresChoix();
                }}
              />
            ))}
            <CarteCentree
              libelle="Je ne sais pas"
              visuel={
                <span aria-hidden="true" className="flex items-center justify-center" style={{ width: 84, height: 112 }}>
                  <span className="w-[64px] h-[64px] rounded-full flex items-center justify-center text-terracotta text-[28px] font-sans font-semibold" style={{ background: "color-mix(in srgb, var(--color-terracotta) 13%, transparent)" }}>
                    ?
                  </span>
                </span>
              }
              on={false}
              onClick={() => setQuiz({ question: "epaules" })}
            />
          </div>
          <button onClick={() => setGuideOpen(!guideOpen)} className="flex items-center gap-[7px] mt-[18px] cursor-pointer">
            <span className="text-[12px] text-terracotta">Comment savoir quelle est ma morphologie ?</span>
          </button>
          {guideOpen && (
            <Card rayon="bloc" className="px-4 py-[14px] mt-[10px] flex flex-col gap-[11px]">
              {MORPHOLOGIES.map((m) => (
                <div key={m}>
                  <div className="text-[12px] text-ink font-semibold">{MORPHOLOGY_LABELS[m]}</div>
                  <div className="text-[12px] text-muted mt-[2px] leading-[1.4]">{MORPHO_HINTS[m]}</div>
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      {/* LE QUIZ SILHOUETTE (06/12/2026, quizSilhouette.ts) : une question par écran, des réponses à toucher ; puis le résultat, allégé
          (demandé : « exemple de page de résultat qu'il faudrait alléger ») — la silhouette, sa description, et deux choix. */}
      {meta.key === "morpho" && quiz !== null && "question" in quiz && (
        <div className="mt-[18px]">
          <div className="t-surtitre text-terracotta">Question {numeroQuestion(quiz.question)}</div>
          <div className="t-titre-carte text-ink mt-[6px]">{QUESTIONS_QUIZ[quiz.question].titre}</div>
          <div className="flex flex-col gap-[10px] mt-[16px]">
            {QUESTIONS_QUIZ[quiz.question].reponses.map((r) => (
              <OptionRow key={r.valeur} label={r.libelle} on={false} onClick={() => setQuiz(repondre(quiz.question, r.valeur))} />
            ))}
          </div>
          <button onClick={() => setQuiz(null)} className="mt-[18px] text-[12px] text-terracotta cursor-pointer">
            Revenir aux silhouettes
          </button>
        </div>
      )}
      {meta.key === "morpho" && quiz !== null && "resultat" in quiz && (
        <Card rayon="bloc" className="mt-[18px] px-5 pt-[18px] pb-5 flex flex-col items-center text-center">
          <div className="t-surtitre text-terracotta">Ta silhouette</div>
          <div className="mt-[12px]">
            <IllustrationSilhouette morphology={quiz.resultat} largeur={96} />
          </div>
          <div className="t-titre-carte text-ink mt-[12px]">{MORPHOLOGY_LABELS[quiz.resultat]}</div>
          <p className="text-[13px] text-muted leading-[1.5] mt-[6px]" style={{ textWrap: "pretty" }}>
            {MORPHO_HINTS[quiz.resultat]}
          </p>
          {/* Ce que Capsela privilégie et évite pour cette silhouette (06/12/2026, conseilsSilhouette.ts) : des règles du moteur. */}
          {CONSEILS_SILHOUETTE[quiz.resultat] && (
            <div className="w-full text-left mt-[16px] pt-[14px] border-t border-border flex flex-col gap-[12px]">
              {(
                [
                  ["Capsela privilégie", CONSEILS_SILHOUETTE[quiz.resultat].privilegier, "M5 12.5l4.5 4.5L19 7.5"],
                  ["Capsela évite", CONSEILS_SILHOUETTE[quiz.resultat].eviter, "M6 12h12"],
                ] as const
              ).map(([titre, lignes, trace]) => (
                <div key={titre}>
                  <div className="t-surtitre text-muted">{titre}</div>
                  <ul className="mt-[6px] flex flex-col gap-[6px]">
                    {lignes.map((l) => (
                      <li key={l} className="flex gap-[9px] text-[13px] text-ink-soft leading-[1.45]">
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" className="flex-shrink-0 mt-[3px] text-terracotta">
                          <path d={trace} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <Button
            className="mt-[18px]"
            onClick={() => {
              patch({ morphology: quiz.resultat });
              setQuiz(null);
              avancerApresChoix();
            }}
          >
            C&apos;est bien moi
          </Button>
          <button onClick={() => setQuiz(null)} className="mt-[12px] text-[13px] text-terracotta cursor-pointer">
            Choisir moi-même
          </button>
        </Card>
      )}

      {meta.key === "mise_en_valeur" && (
        <>
          <div className="grid grid-cols-2 gap-[11px] mt-[22px]">
            {misesEnValeurProposees(draft.gender).map((v) => (
              <CarteChoix
                key={v}
                libelle={LIBELLES_MISE_EN_VALEUR[v]}
                visuel={visuelMiseEnValeur(v)}
                on={(draft.preferencesSilhouette.miseEnValeur ?? []).includes(v)}
                onClick={() => patchSilhouette({ miseEnValeur: basculerOption(miseEnValeurDuGenre(draft.preferencesSilhouette.miseEnValeur, draft.gender), v) })}
              />
            ))}
          </div>
          {/* La réponse neutre est exclusive : la choisir efface les options, choisir une option l'efface. */}
          <div className="mt-[11px]">
            <OptionRow
              accent
              vignette={VISUEL_NEUTRE}
              label={LIBELLE_SANS_MISE_EN_VALEUR}
              on={Array.isArray(draft.preferencesSilhouette.miseEnValeur) && draft.preferencesSilhouette.miseEnValeur.length === 0}
              onClick={() => patchSilhouette({ miseEnValeur: [] })}
            />
          </div>
        </>
      )}

      {meta.key === "coupes" && (
        <>
          <div className="grid grid-cols-2 gap-[11px] mt-[22px]">
            {COUPES_PREFEREES.map((c) => (
              <CarteChoix
                key={c}
                libelle={LIBELLES_COUPES[c]}
                visuel={visuelCoupe(c, draft.gender)}
                on={(draft.preferencesSilhouette.coupes ?? []).includes(c)}
                onClick={() => patchSilhouette({ coupes: basculerOption(draft.preferencesSilhouette.coupes, c) })}
              />
            ))}
          </div>
          <div className="mt-[11px]">
            <OptionRow
              accent
              vignette={VISUEL_NEUTRE}
              label={LIBELLE_SANS_COUPE}
              on={Array.isArray(draft.preferencesSilhouette.coupes) && draft.preferencesSilhouette.coupes.length === 0}
              onClick={() => patchSilhouette({ coupes: [] })}
            />
          </div>
          <div className="text-[12px] text-muted mt-[12px]">Tu pourras les modifier à tout moment dans ton profil.</div>
        </>
      )}

    </>
  );

  /**
   * LE PIED D'ÉCRAN : un bouton principal, et au plus un lien discret. Le
   * parcours colorimétrie y met ses propres libellés (« Commencer »,
   * « Continuer », « Voir mon résultat », « Continuer mon profil ») ; pendant
   * l'analyse, il n'y a rien à toucher.
   */
  type Pied = { libelle: string; onClick: () => void; actif: boolean; lien?: { libelle: string; onClick: () => void } } | null;
  const piedColorimetrie = (): Pied | undefined => {
    if (meta.key === "colorimetrie") {
      switch (colo.vue) {
        case "formulaire":
          // Un seul bouton (brief, lot 3) : « Analyser ma palette », actif dès que cheveux et yeux ont une réponse.
          return { libelle: "Analyser ma palette", onClick: () => setColo(analyser), actif: peutAnalyser(colo), lien: { libelle: "Passer pour l'instant", onClick: passerColorimetrie } };
        case "analyse":
          return null;
        case "indecis":
          return { libelle: "Continuer", onClick: passerColorimetrie, actif: true, lien: { libelle: "Refaire le questionnaire", onClick: () => setColo(recommencer()) } };
      }
    }
    if (meta.key === "meteo") {
      if (localisation === "accordee" || villeChoisie) return { libelle: "Continuer", onClick: () => next(), actif: true };
      return {
        libelle: "Activer ma localisation",
        onClick: () => void activerLocalisation(),
        actif: localisation !== "enCours",
        ...(villeOuverte ? {} : { lien: { libelle: "Renseigner ma ville manuellement", onClick: () => setVilleOuverte(true) } }),
      };
    }
    if (meta.key === "colorimetrie_resultat") {
      return {
        libelle: isLast ? (state.profileSetupFromEdit ? (state.profileSetupEnchainer && etapeSuivanteManquante(draft) ? "Continuer" : "Enregistrer les modifications") : "Créer mon dressing") : "Continuer",
        onClick: () => next(),
        actif: true,
        // Refaire le test : le questionnaire depuis le début, réponses effacées. Le résultat actuel reste tant qu'un nouveau n'est pas trouvé.
        // Retiré puis remis le 31/10/2026 (arbitrage) : c'est le seul endroit d'où l'on peut repasser le test.
        lien: {
          libelle: "Refaire le test",
          onClick: () => {
            setColo(recommencer());
            setStep(Math.max(0, indexColorimetrie));
          },
        },
      };
    }
    return undefined;
  };
  const piedSpecifique = piedColorimetrie();
  const pied: Pied =
    piedSpecifique !== undefined
      ? piedSpecifique
      : {
          libelle: isLast
            ? creation
              ? "Création de ton dressing…"
              : state.profileSetupFromEdit
              ? state.profileSetupEnchainer && etapeSuivanteManquante(draft)
                ? "Continuer"
                : "Enregistrer les modifications"
              : // « Créer mon dressing » (07/10/2026, brief d'optimisation) : ce qui s'ouvre est le dressing (l'écran Dressing vide
                // depuis le 01/11/2026), plus l'accueil.
                "Créer mon dressing"
            : "Continuer",
          onClick: () => next(),
          actif: canContinue && !creation,
        };

  const continueButton = pied && (
    <>
      {/* Étape Style : le bouton suit de près « Mes styles sélectionnés » (15/11/2026, demandé : « réduis la marge entre le style
          sélectionné et le CTA ») ; ailleurs, l'écart d'origine. */}
      <Button className={meta.key === "style" ? "mt-[4px]" : "mt-[22px]"} onClick={pied.actif ? pied.onClick : undefined} disabled={!pied.actif}>
        {pied.libelle}
      </Button>
      {pied.lien && (
        <button onClick={pied.lien.onClick} className="w-full text-[13px] text-muted cursor-pointer mt-1" style={{ minHeight: 44 }}>
          {pied.lien.libelle}
        </button>
      )}
    </>
  );

  // pal_couleurs : layout à deux zones distinctes (correctif 24/08/2026,
  // 2e retour — le sticky+padding ne garantissait pas l'absence de
  // recouvrement, seule une vraie séparation structurelle le fait). La
  // zone scrollable (flex-1 overflow-y-auto) et la zone d'action (le
  // footer, hauteur naturelle) sont deux frères dans un conteneur non
  // scrollable : le footer ne peut plus jamais recouvrir le contenu,
  // quelle que soit sa hauteur réelle ou la valeur du safe-area — aucun
  // padding à deviner. border-t border-border : même traitement de
  // séparation que TabBar.tsx, seul autre élément fixe du Design System.
  // Toutes les autres étapes gardent la structure historique à zone
  // scrollable unique, strictement inchangée.
  // Le parcours colorimétrie prend la même structure (30/09/2026) : son
  // bouton reste accessible sans défiler, même quand le résultat est long.
  // L'étape Style aussi (31/10/2026, brief « Ajustement UX – sélection des styles ») : son bouton reste accessible pendant le défilement,
  // sans jamais recouvrir les dernières cartes.
  // TOUTES LES ÉTAPES EN DEUX ZONES (31/10/2026, demandé : « bouton sticky ? ») : depuis que Genre et tailles partagent un écran, le
  // bouton d'une étape courte pouvait passer sous le pli. Un seul gabarit pour tout le parcours : le bouton reste visible, et ne
  // recouvre jamais le contenu.
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative flex-1 min-h-0 flex flex-col">
        {/* `key` : chaque étape (et chaque sous-écran de la colorimétrie) s'ouvre en haut, jamais au défilement de la précédente. */}
        <div key={`${meta.key}-${colo.vue}`} className="scrollarea flex-1 overflow-y-auto px-7 pt-2 pb-6">
          {pageBody}
        </div>
      </div>
      {continueButton && (
        <div
          className="flex-shrink-0 px-7 bg-cream border-t border-border flex flex-col"
          style={{ paddingBottom: pied?.lien ? "calc(4px + env(safe-area-inset-bottom))" : "calc(16px + env(safe-area-inset-bottom))" }}
        >
          {/* MES STYLES SÉLECTIONNÉS, dans le pied (14/11/2026) : visibles pendant toute l'étape, au-dessus du bouton. */}
          {/* Les gestes J'aime / Pas pour moi, posés ici par DecouverteStyles (15/11/2026) : jamais sous le pli. */}
          {meta.key === "style" && <div ref={setCibleGestes} />}
          {meta.key === "style" && (
            <div className="mb-[6px]">
              <MesStylesSelectionnes
                gender={draft.gender}
                styles={stylesDuGenre(draft.styles, draft.gender)}
                onChange={(styles) => {
                  setRefusStyle(null);
                  patch({ styles });
                }}
                refus={refusStyle?.libelle ?? null}
              />
            </div>
          )}
          {meta.key === "pal_couleurs" && (
            <p className="text-[12px] text-muted-3 text-center mt-[10px] -mb-[12px] leading-[1.45]" style={{ textWrap: "pretty" }}>
              Tes préférences sont indépendantes de ta colorimétrie.
            </p>
          )}
          {continueButton}
          {restantDecompte != null && (
            <div className="mt-[10px] mb-[2px]">
              <p className="text-[12px] text-muted text-center" aria-live="off">
                {libelleDecompte(restantDecompte)}
              </p>
              <div className="h-[3px] mt-[8px] mx-auto w-[120px] rounded-full bg-border overflow-hidden motion-reduce:hidden" aria-hidden="true">
                <div className="h-full bg-terracotta rounded-full" style={{ animation: `decompte-toast ${dureeDecompte}s linear both`, transformOrigin: "left" }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
