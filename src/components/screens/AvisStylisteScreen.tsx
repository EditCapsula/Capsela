"use client";

import { useEffect, useRef, useState } from "react";
import BadgePremium from "@/components/BadgePremium";
import BottomSheet from "@/components/BottomSheet";
import Button from "@/components/Button";
import { IconeAvis, PastilleIcone, type NomIconeAvis } from "@/components/IconesAvis";
import EtMaintenantAvis from "@/components/EtMaintenantAvis";
import PiecesReconnues from "@/components/PiecesReconnues";
import AppHeader from "@/components/AppHeader";
import GateAvisStyliste from "@/components/GateAvisStyliste";
import LoadingSpinner from "@/components/LoadingSpinner";
import ResultatAvis from "@/components/ResultatAvis";
import { decisionAcces, premiumRequis } from "@/lib/autorisations";
import { useAuth } from "@/lib/auth";
import { contexteDepuisProfil, etapesAnalyse, libelleQuota, lireQuotaAvis, niveauQuota, noteQuota, personnalisationAvis, phraseAnalyse, prochainMois, reactionErreur, type QuotaAvis } from "@/lib/avisStylisteClient";
import { confierPhoto } from "@/lib/importTenue";
import { peutAjouter } from "@/lib/premium";
import { preparerPhotoAvis } from "@/lib/photoAvis";
import { noteDeLAvis } from "@/lib/noteAvis";
import { compositionReconnue } from "@/lib/reconnaissance";
import { useCapsela, type PhotoAvis } from "@/lib/store";
import Card from "@/components/Card";

/*
 * AVIS DE STYLISTE — écrans du MVP (docs/avis-de-styliste.md, sections 3, 4,
 * 6, 8, 15), hors « Avec ton dressing » et hors enregistrement Journal (lots
 * suivants).
 *
 * LOT 2 : photo (photoAvis.ts). LOT 3 : analyse. La photo, l'état de
 * l'analyse et le résultat vivent dans le store (session en mémoire, point
 * 16) : une analyse lancée continue si l'on quitte l'écran, et l'écran la
 * retrouve — en cours, réussie ou échouée — quand on y revient.
 *
 * ACCÈS. Règle AVIS_DE_STYLISTE (autorisations.ts) : PREMIUM_REQUIRED depuis le
 * 07/12/2026 (ACCES_LIBRE pendant la phase de test ouverte le 26/09/2026). Le menu
 * « + » et le Journal ouvrent cet écran sans décision d'accès : l'écran la prend
 * donc lui-même à l'entrée (Gate avant toute photo). Le contrôle qui compte reste serveur : si la fonction
 * refuse (compte non Premium), l'écran montre le Premium Gate ; si elle ne
 * peut pas vérifier le statut, un message d'erreur et « Réessayer » — jamais
 * le Gate (arbitré).
 *
 * POSITIONNEMENT [DÉCIDÉ] : un conseil de styliste, jamais un « outil
 * d'analyse IA » — aucun de ces mots n'apparaît à l'écran.
 *
 * CAMÉRA [HYPOTHÈSE TECHNIQUE retenue] : le champ fichier avec
 * `capture="environment"`, comme l'ajout d'une pièce (AddScreen). Un refus
 * d'autorisation n'est pas détectable par une page web ; l'import reste
 * toujours proposé à côté.
 */

/**
 * Libellés. Ceux de la spec sont repris tels quels ; les propositions de la
 * spec sont affichées en attendant leur validation ; sans aucun texte dans la
 * spec : placeholder TODO_COPY.
 */
const TEXTES = {
  prendre: "Prendre une photo", // §3, §6 — dans la feuille « Changer de photo »
  analyserEntree: "Analyser ma tenue", // 02/10/2026 : l'objectif est l'analyse, pas la prise de photo
  galerie: "Choisir une photo dans ma galerie",
  importer: "Choisir dans ma galerie", // optimisation du parcours, 26/09/2026
  analyser: "Analyser ma tenue", // §3, §4, §6
  changer: "Changer de photo", // §4, §6
  retour: "Retour", // §6, écran 13
  reessayer: "Réessayer", // §4, §15
  nouvelle: "Nouvelle analyse", // §3, §12
  // V2 (26/09/2026) : l'enregistrement est automatique — plus de bouton
  // « Enregistrer dans mon journal », qui suggérait une action manuelle.
  enregistre: "Enregistré dans mon Journal",
  voirJournal: "Voir dans mon Journal",
  enregistrementEchoue: "Impossible d'enregistrer ton avis pour le moment. Réessaie.", // validé le 25/09/2026
  // Le placeholder « TODO_COPY » s'affichait tel quel en production.
  supprimer: "Supprimer cette photo",
  // TODO_COPY : proposition de la spec (§15, « Fichier invalide »), non validée.
  fichierInvalide: "Ce fichier ne peut pas être utilisé. Choisis une autre photo.",
};

const LIEN = "w-full text-center text-[12px] text-muted py-[10px] cursor-pointer";

function Apercu({ photo, hauteurMax = "52vh" }: { photo: PhotoAvis; hauteurMax?: string }) {
  return (
    <Card className="mx-auto overflow-hidden"
      style={{ aspectRatio: `${photo.largeur} / ${photo.hauteur}`, maxHeight: hauteurMax, maxWidth: "100%" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.url} alt="" className="w-full h-full object-contain block" />
    </Card>
  );
}

/**
 * INTRODUCTION DU SERVICE (optimisation du parcours, 26/09/2026 ; allégée en
 * V2) : trois temps très compacts, qui disent ce qui va se passer — sans
 * promettre plus que ce que fait réellement l'avis.
 */
const ETAPES_SERVICE: [string, string][] = [
  ["Ta tenue", "Une photo de la tête aux pieds."],
  ["Ton analyse", "Style · couleurs · silhouette."],
  ["Ton avis", "Un verdict et des conseils personnalisés."],
];

/** La pastille de niveau : couleurs des jetons existants (sage, gold, terracotta, rust), jamais seules — le libellé dit la même chose. */
const COULEUR_NIVEAU = { ample: "bg-sage", moyen: "bg-gold", dernier: "bg-terracotta", epuise: "bg-rust" } as const;

/**
 * LE QUOTA (maquette du 02/10/2026) : une pastille de niveau, la phrase, et un « i » qui dit quand les avis
 * reviennent. Au-dessus des boutons. À zéro, une carte d'information (non cliquable) remplace la ligne.
 */
function IndicateurQuota({ quota }: { quota: QuotaAvis }) {
  const [info, setInfo] = useState(false);
  const niveau = niveauQuota(quota);
  const note = noteQuota(quota);
  const renouvellement = `Tes ${quota.limite} avis se renouvellent le ${prochainMois()}.`;
  if (niveau === "epuise") {
    return (
      <Card rayon="tuile" className="flex items-start gap-[10px] px-4 py-[12px]" role="status">
        <span aria-hidden="true" className={"w-[8px] h-[8px] rounded-full flex-shrink-0 mt-[6px] " + COULEUR_NIVEAU.epuise} />
        <div className="min-w-0 text-[12px] leading-[1.5]">
          <div className="text-ink text-[13px]">{libelleQuota(quota)}</div>
          <div className="text-muted">Tes avis seront à nouveau disponibles le {prochainMois()}.</div>
        </div>
      </Card>
    );
  }
  return (
    <div role="status">
      <div className="flex items-center justify-center gap-[8px] text-[12px] text-muted leading-[1.45]">
        <span aria-hidden="true" className={"w-[8px] h-[8px] rounded-full flex-shrink-0 " + COULEUR_NIVEAU[niveau]} />
        <span>{libelleQuota(quota)}</span>
        <button
          type="button"
          onClick={() => setInfo((v) => !v)}
          aria-expanded={info}
          aria-label="Quand mes avis se renouvellent-ils ?"
          className="w-[17px] h-[17px] flex-shrink-0 rounded-full border border-gold text-[10px] text-terracotta flex items-center justify-center cursor-pointer"
        >
          i
        </button>
      </div>
      {note && <div className="text-center text-[12px] text-muted leading-[1.45] mt-[2px]">{note}</div>}
      {info && <div className="text-center text-[11.5px] text-muted leading-[1.45] mt-[4px]">{renouvellement}</div>}
    </div>
  );
}

function IntroService() {
  return (
    <section className="mt-[26px]" aria-labelledby="avis-comment">
      {/* Disposition de la maquette du 03/10/2026 : un titre serif, des numéros dans des cercles, le texte (sans icône : validé le 03/10/2026, « trop d'icônes »). */}
      <h2 id="avis-comment" className="t-titre-section text-ink font-normal">Comment ça marche ?</h2>
      <ol className="mt-[14px] flex flex-col gap-[12px]">
        {ETAPES_SERVICE.map(([titre, texte], i) => (
          <li key={titre} className="flex items-center gap-[12px]">
            <span aria-hidden="true" className="w-[34px] h-[34px] flex-shrink-0 rounded-full bg-warm-bg text-terracotta font-serif text-[13px] flex items-center justify-center">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0">
              <span className="block t-titre-ligne text-ink">{titre}</span>
              <span className="block text-[13px] text-muted leading-[1.4]">{texte}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * EXTRAIT D'UN AVIS (maquette du 02/10/2026, disposition reprise le 03/10/2026) : montre ce que l'on reçoit.
 * C'est un EXEMPLE, annoncé comme tel (« Extrait d'un avis ») : ses trois blocs reprennent les rubriques
 * réelles d'un avis. Les blocs se chevauchent légèrement et se décalent, comme sur la maquette ; ils restent
 * du TEXTE (test utilisateur du 02/10/2026 : des cartes avec icône en cercle se lisaient comme des boutons) :
 * pas de chevron, pas de coeur, pas d'état appuyé, pas de curseur main.
 * La photo est facultative : posée dans public/images/avis/extrait-avis.webp (extrait-avis-homme.webp pour un profil masculin), elle s'affiche à gauche, en
 * arche, et les blocs passent à sa droite ; absente, les blocs prennent toute la largeur, sans image cassée.
 */
const EXTRAIT_FEMME: [NomIconeAvis, string, string, string][] = [
  ["etincelle", "Le verdict", "Une silhouette équilibrée et moderne", "L'association du blazer et du jean large met en valeur ta silhouette tout en restant confortable et tendance."],
  ["ampoule", "Le conseil de Capsela", "Ajoute une touche de couleur", "Une couleur chaude (camel, terracotta ou bordeaux) apportera de la profondeur à ta tenue."],
  ["cintre", "À tester", "3 idées d'associations avec ton dressing", ""],
];
/** La variante masculine (maquette du 03/10/2026) : même exemple, autres pièces — le profil choisit, jamais la photo. */
const EXTRAIT_HOMME: [NomIconeAvis, string, string, string][] = [
  ["etincelle", "Le verdict", "Un look moderne et maîtrisé", "L'association de la surchemise et du chino crée une silhouette équilibrée, à la fois décontractée et élégante."],
  ["ampoule", "Le conseil de Capsela", "Ajoute une pièce pour structurer", "Une veste plus ajustée ou un pull fin apportera plus de structure à l'ensemble."],
  ["cintre", "À tester", "3 idées d'associations avec ton dressing", ""],
];

/** Les trois idées d'association du bloc « À tester » (recadrées depuis la maquette du 03/10/2026) : de l'illustration. */
const LOOKS_EXTRAIT_FEMME = ["/images/avis/extrait-look-1.webp", "/images/avis/extrait-look-2.webp", "/images/avis/extrait-look-3.webp"];
const LOOKS_EXTRAIT_HOMME = ["/images/avis/extrait-look-homme-1.webp", "/images/avis/extrait-look-homme-2.webp", "/images/avis/extrait-look-homme-3.webp"];

function ExtraitAvis({ homme }: { homme: boolean }) {
  const EXTRAIT = homme ? EXTRAIT_HOMME : EXTRAIT_FEMME;
  const LOOKS_EXTRAIT = homme ? LOOKS_EXTRAIT_HOMME : LOOKS_EXTRAIT_FEMME;
  /** La petite image du bloc « Conseil du styliste » (maquette du 03/10/2026) : la pièce ou l'accessoire que le conseil évoque. */
  const imageConseil = homme ? "/images/avis/extrait-conseil-homme.webp" : "/images/avis/extrait-conseil.webp";
  const photoSrc = homme ? "/images/avis/extrait-avis-homme.webp" : "/images/avis/extrait-avis.webp";
  const [photo, setPhoto] = useState(true);
  const imageRef = useRef<HTMLImageElement>(null);
  // Une erreur de chargement qui survient avant l'hydratation n'atteint jamais onError : on relit l'état de l'image.
  useEffect(() => {
    const img = imageRef.current;
    if (img && img.complete && img.naturalWidth === 0) setPhoto(false);
  }, []);
  // Sans photo, le décalage d'une carte sur deux garde la disposition en escalier de la maquette.
  const decalage = (i: number) => (photo ? "" : i === 1 ? "ml-[7%]" : "mr-[7%]");
  return (
    <section className="mt-[22px]" aria-label="Extrait d'un avis">
      <div className="t-label text-muted">Extrait d&apos;un avis</div>
      <div className="mt-[10px] flex items-start">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imageRef}
            src={photoSrc}
            alt=""
            width={258}
            height={864}
            decoding="async"
            onError={() => setPhoto(false)}
            className="w-[36%] flex-shrink-0 self-stretch object-cover object-top rounded-t-[999px] rounded-b-hero"
          />
        )}
        <ul className={"min-w-0 flex flex-col gap-[8px] " + (photo ? "-ml-[8%] flex-1 mt-[18px]" : "w-full")}>
          {EXTRAIT.map(([icone, etiquette, titre, texte], i) => (
            <li key={etiquette} className={decalage(i)}>
              <Card rayon="tuile" className="px-[14px] py-[12px] shadow-[0_6px_16px_rgba(29,26,22,.07)]">
                <div className={etiquette === "Le conseil de Capsela" ? "flex items-start gap-[10px]" : undefined}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-[7px] text-terracotta">
                      <IconeAvis nom={icone} taille={14} />
                      <span className="t-label">{etiquette}</span>
                    </div>
                    <div className="t-titre-ligne leading-[1.25] text-ink mt-[6px]">{titre}</div>
                    {texte && <div className="text-[12px] text-muted leading-[1.45] mt-[4px]">{texte}</div>}
                  </div>
                  {etiquette === "Le conseil de Capsela" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageConseil} alt="" width={162} height={202} decoding="async" loading="lazy" className="w-[34%] max-w-[88px] flex-shrink-0 rounded-champ bg-photo-bg object-cover" />
                  )}
                </div>
                {etiquette === "À tester" && (
                  <div className="grid grid-cols-3 gap-[6px] mt-[10px]">
                    {LOOKS_EXTRAIT.map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={src} src={src} alt="" width={144} height={290} decoding="async" loading="lazy" className="w-full aspect-[1/2] object-cover rounded-champ bg-photo-bg" />
                    ))}
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * CONSEILS PHOTO : discrets, repliés par défaut. Ce sont exactement les
 * causes d'échec que le serveur signale (trop sombre, trop flou, tenue non
 * visible) — les dire avant évite un aller-retour.
 */
function ConseilsPhoto() {
  return (
    <Card as="details" className="group mt-[18px] px-4 py-[12px]">
      <summary className="flex items-center justify-between gap-3 cursor-pointer list-none min-h-[28px]">
        <span className="t-surtitre text-muted">Pour un avis plus précis</span>
        <span aria-hidden="true" className="text-muted transition-transform duration-200 group-open:rotate-180">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </summary>
      {/* Trois colonnes séparées par un filet, comme sur la maquette du 03/10/2026 ; l'icône au-dessus du texte
          garde des lignes lisibles à 390 px (une colonne fait ~100 px). */}
      <ul className="mt-[12px] grid grid-cols-3">
        {[
          ["silhouette", "Montre ta silhouette en entier", "De la tête aux chaussures."],
          ["soleil", "Privilégie une lumière naturelle", "Pour des couleurs plus fidèles."],
          ["cadre", "Garde ta tenue bien visible", "Évite les photos trop recadrées ou floues."],
        ].map(([icone, titre, texte]) => (
          <li key={titre} className="px-[8px] first:pl-0 last:pr-0 border-l border-border first:border-l-0">
            <PastilleIcone nom={icone as NomIconeAvis} taille={30} />
            <span className="block text-[12px] text-ink leading-[1.3] mt-[8px]">{titre}</span>
            <span className="block text-[11px] text-muted leading-[1.4] mt-[3px]">{texte}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/**
 * ÉTAT D'ANALYSE ÉDITORIAL (V2, 26/09/2026 : des mots plutôt qu'une
 * checklist). Les temps décrivent ce que la styliste regarde réellement
 * (etapesAnalyse) ; ils avancent au fil de l'attente, et le dernier reste en
 * cours tant que la réponse n'est pas là. Rien n'est ralenti : dès que l'avis
 * arrive, cet écran disparaît, quel que soit le temps affiché. Aucun
 * pourcentage. ARBITRAGE ÉDITORIAL : le rythme (1,2 s par temps) est un
 * rendu, pas une mesure de l'analyse.
 */
function EtatAnalyse({ etapes, phrase }: { etapes: string[]; phrase: string }) {
  const [faites, setFaites] = useState(0);
  useEffect(() => {
    if (faites >= etapes.length - 1) return;
    const t = setTimeout(() => setFaites((n) => n + 1), 1200);
    return () => clearTimeout(t);
  }, [faites, etapes.length]);
  return (
    <div className="mt-[22px] text-center" aria-busy="true" aria-live="polite">
      <div className="t-titre-carte text-ink">
        Analyse de <span className="italic text-terracotta">ta tenue…</span>
      </div>
      <div className="text-[13px] text-muted-3 leading-[1.5] mt-[6px]">Je regarde chaque détail pour te donner un avis personnalisé.</div>
      <ul className="mt-[18px] inline-flex flex-col items-start gap-[9px] text-left">
        {etapes.map((e, i) => {
          const fait = i < faites;
          const enCours = i === faites;
          return (
            <li key={e} className={"flex items-center gap-[10px] text-[14px] transition-colors duration-300 " + (fait ? "text-ink" : "text-muted")}>
              <span aria-hidden="true" className="w-[16px] flex-shrink-0 flex items-center justify-center text-terracotta">
                {fait ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                ) : (
                  <span className={"block w-[10px] h-[10px] rounded-full border border-terracotta/60 " + (enCours ? "motion-safe:animate-pulse" : "")} />
                )}
              </span>
              <span className="font-serif">{e}</span>
              <span className="sr-only">{fait ? " : fait" : enCours ? " : en cours" : ""}</span>
            </li>
          );
        })}
      </ul>
      <div className="font-serif italic text-[14px] text-muted-3 leading-[1.5] mt-[20px] max-w-[300px] mx-auto">{phrase}</div>
    </div>
  );
}

/**
 * LA PHOTO EN HÉROS du résultat : ~78 % de la largeur (plafonnée en hauteur
 * pour une photo très verticale), coins arrondis, agrandissable d'un tap.
 *
 * Exportée (30/09/2026) pour l'avis rouvert depuis le Journal, qui n'a que
 * l'URL de sa photo : sans dimensions connues, la photo garde ses proportions
 * naturelles, entière, plafonnée en hauteur.
 */
export function PhotoHeros({
  url,
  largeur,
  hauteur,
  taille = "78%",
  onErreur,
}: {
  url: string;
  largeur?: number;
  hauteur?: number;
  taille?: string;
  /** Appelé quand la photo ne se charge pas (avis enregistré : ses liens sont alors renouvelés). */
  onErreur?: () => void;
}) {
  const [plein, setPlein] = useState(false);
  // Une photo qui ne se charge pas (lien signé expiré, fichier absent) disparaît plutôt que d'afficher une image cassée (05/11/2026).
  const [urlCassee, setUrlCassee] = useState<string | null>(null);
  const ratio = largeur && hauteur ? `${largeur} / ${hauteur}` : undefined;
  if (urlCassee === url) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setPlein(true)}
        aria-label="Agrandir la photo"
        className="relative block mx-auto rounded-feuille overflow-hidden border border-border bg-card cursor-zoom-in motion-safe:animate-[capsule-apparition_320ms_ease-out_both]"
        style={{ width: taille, aspectRatio: ratio, maxHeight: "62vh" }}
      >
        {/* Seul élément posé sur la photo : il dit qu'elle s'agrandit. */}
        <span aria-hidden="true" className="absolute top-[10px] right-[10px] w-[30px] h-[30px] rounded-full flex items-center justify-center text-cream" style={{ background: "rgba(29,26,22,.32)" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" style={{ display: "block" }}>
            <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Ta tenue"
          onError={() => {
            setUrlCassee(url);
            onErreur?.();
          }}
          className={ratio ? "w-full h-full object-cover block" : "w-full h-auto object-contain block"}
          style={ratio ? undefined : { maxHeight: "62vh" }}
        />
      </button>
      {plein && (
        <button
          type="button"
          onClick={() => setPlein(false)}
          aria-label="Fermer la photo"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 cursor-zoom-out"
          style={{ background: "rgba(29,26,22,.88)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Ta tenue" className="max-w-full max-h-full object-contain rounded-bloc" />
        </button>
      )}
    </>
  );
}

export default function AvisStylisteScreen() {
  const { state, weather, actions, avisStyliste, etatPremium } = useCapsela();
  const { profile } = useAuth();
  const { photo, analyse } = avisStyliste;
  // Le contexte que la styliste reçoit (le même que lancerAvisStyliste) : il
  // décide des temps annoncés pendant l'analyse et de la ligne « Avis donné
  // en tenant compte de… » — jamais plus que ce qui est réellement envoyé.
  const contexte = contexteDepuisProfil(profile);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galerieRef = useRef<HTMLInputElement>(null);
  /** États propres à la sélection d'une photo, avant qu'elle ne rejoigne la session. */
  const [selection, setSelection] = useState<"aucune" | "preparation" | "invalide">("aucune");
  const [sources, setSources] = useState(false);
  /** Refus serveur « non Premium » déjà vu et refermé : ne pas rouvrir le Gate à chaque rendu. */
  const [gateFerme, setGateFerme] = useState<string | null>(null);

  /**
   * LA DÉCISION D'ACCÈS À L'ENTRÉE (07/12/2026, L'œil de Capsela redevenu Premium) : la même que Planifier — un compte gratuit voit le
   * Gate avant de prendre une photo, un statut inconnu est vérifié d'abord et, toujours illisible, mène au Gate. Rien n'est décidé ici
   * tant que la règle est libre.
   */
  const [gateEntree, setGateEntree] = useState(false);
  useEffect(() => {
    if (!premiumRequis("AVIS_DE_STYLISTE")) return;
    let annule = false;
    const decider = async () => {
      let decision = decisionAcces("AVIS_DE_STYLISTE", etatPremium, false);
      if (decision === "verification") decision = decisionAcces("AVIS_DE_STYLISTE", await actions.verifierEtatPremium(), true);
      if (!annule && decision === "gate") setGateEntree(true);
    };
    void decider();
    return () => {
      annule = true;
    };
    // À l'entrée seulement : un changement de statut en cours d'écran passe par le refus serveur et son Gate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Avis restants ce mois-ci, lus au serveur avant toute demande ; null tant qu'inconnu (rien n'est alors affiché ni bloqué). */
  const [quota, setQuota] = useState<QuotaAvis | null>(null);
  useEffect(() => {
    if (photo) return;
    let annule = false;
    lireQuotaAvis().then((q) => {
      if (!annule) setQuota(q);
    });
    return () => {
      annule = true;
    };
  }, [photo]);
  const epuise = quota !== null && quota.restants <= 0;

  const choisir = (source: "camera" | "galerie") => {
    setSources(false);
    (source === "camera" ? cameraRef : galerieRef).current?.click();
  };

  const recevoir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    // Réinitialiser le champ : sans cela, choisir deux fois la même photo ne
    // déclencherait plus rien. Annuler le sélecteur n'envoie pas d'événement :
    // on reste alors exactement où l'on était.
    e.target.value = "";
    if (!fichier) return;
    setSources(false);
    setSelection("preparation");
    const r = await preparerPhotoAvis(fichier);
    if (!r.ok) {
      // La photo précédente, s'il y en a une, reste en place (cf. « Retour »).
      setSelection("invalide");
      return;
    }
    actions.definirPhotoAvis({ fichier: r.fichier, url: URL.createObjectURL(r.fichier), largeur: r.largeur, hauteur: r.hauteur });
    setSelection("aucune");
  };

  const reaction = analyse.etat === "echouee" ? reactionErreur(analyse.code, analyse.raison) : null;
  const cleRefus = analyse.etat === "echouee" ? `${analyse.code}:${photo?.url ?? ""}` : null;
  const gateOuvert = reaction?.action === "gate" && gateFerme !== cleRefus;

  /** La promesse du service n'est dite qu'à l'entrée, avant qu'une photo n'existe. */
  const introAffichee = selection === "aucune" && !photo;

  let contenu: React.ReactNode;
  if (selection === "preparation") {
    contenu = (
      <div className="mt-[60px] flex justify-center" aria-busy="true">
        <LoadingSpinner size={56} />
      </div>
    );
  } else if (selection === "invalide") {
    contenu = (
      <div className="mt-[30px]">
        <Card className="px-4 py-[16px] text-[13px] text-ink leading-[1.55]" role="alert">
          {TEXTES.fichierInvalide}
        </Card>
        <Button className="mt-[16px]" onClick={() => setSources(true)}>
          {TEXTES.changer}
        </Button>
        {photo && (
          <button type="button" onClick={() => setSelection("aucune")} className={LIEN + " mt-[6px]"}>
            {TEXTES.retour}
          </button>
        )}
      </div>
    );
  } else if (!photo) {
    // Écran 1 — introduction du service, conseils photo, choix de la source
    // (optimisation du parcours, 26/09/2026). « Prendre une photo » reste
    // l'action dominante ; la galerie est secondaire.
    contenu = (
      <>
        <ExtraitAvis homme={profile.gender === "homme"} />
        <IntroService />
        <ConseilsPhoto />
        <div className="mt-[20px] flex flex-col gap-[10px]">
          {/* Le quota, AU-DESSUS des boutons (02/10/2026) : on le lit avant d'agir. Secondaire : une phrase, jamais en
              couleur seule. Rien tant qu'il est inconnu. */}
          {quota && <IndicateurQuota quota={quota} />}
          <Button onClick={() => choisir("camera")} disabled={epuise}>
            {TEXTES.analyserEntree}
          </Button>
          <Button variante="secondaire" onClick={() => choisir("galerie")} disabled={epuise}>
            {TEXTES.galerie}
          </Button>
          {epuise && (
            <Button variante="secondaire" onClick={actions.goHistory}>
              {TEXTES.voirJournal}
            </Button>
          )}
        </div>
      </>
    );
  } else if (analyse.etat === "en_cours") {
    // Écran 5 — analyse. Aucun « Annuler » : l'analyse continue même si l'on
    // quitte l'écran (point 16) ; le CTA a disparu, donc pas de double envoi.
    contenu = (
      <div className="mt-[24px]">
        <Apercu photo={photo} hauteurMax="30vh" />
        <EtatAnalyse etapes={etapesAnalyse(contexte)} phrase={phraseAnalyse(contexte, state.items.length > 0)} />
      </div>
    );
  } else if (analyse.etat === "reussie") {
    // Écrans 6 à 9 et 12, en un écran unique qui défile — À ARBITRER: écran
    // unique ou écrans séparés (point 12) ; l'écran unique est le plus
    // réversible. L'avis global est toujours lu en premier, les points forts
    // avant le conseil [§6].
    const enregistrement = avisStyliste.enregistrement;
    contenu = (
      <div className="mt-[22px]">
        <PhotoHeros url={photo.url} largeur={photo.largeur} hauteur={photo.hauteur} />
        <ResultatAvis
          avis={analyse.avis}
          pieces={analyse.dressing}
          items={state.items}
          onOuvrirPiece={(id) => actions.openItem(id, false)}
          personnalisation={personnalisationAvis(contexte)}
          note={noteDeLAvis({ avis: analyse.avis, pieces: analyse.dressing, reconnaissance: analyse.reconnaissance, dressing: state.items, profile, meteo: weather })}
          /* PHOTO → PIÈCES DU DRESSING → COMPOSITION → ACTIONS (26/09/2026). Les pièces reconnues se vérifient et se
             corrigent ici — depuis le 03/10/2026 dans l'onglet « Pièces » ; la composition qui en sort est la seule que
             lisent les actions. */
          piecesReconnues={
            analyse.reconnaissance.length > 0 ? (
              <>
                <PiecesReconnues
                  reconnaissance={analyse.reconnaissance}
                  dressing={state.items}
                  onCorriger={actions.corrigerReconnaissanceAvis}
                  onOuvrirPiece={(id) => actions.openItem(id, false)}
                  onAjouterPiece={actions.ajouterPieceNonReconnue}
                  etatJournal={avisStyliste.reconnaissanceJournal}
                  onReessayerJournal={actions.reessayerReconnaissanceJournal}
                />
                {/* DE L'AVIS À L'IMPORT (04/11/2026, retour du test fermé : « que l'application fasse une capture de chaque élément de
                    la tenue pour recommander de l'ajouter à mon dressing »). La même photo est confiée à « Importer une tenue »
                    (importTenue.ts, le passage déjà utilisé par « Ajouter une pièce ») : chaque pièce y est repérée, découpée et
                    détourée, et c'est la personne qui choisit celles qu'elle garde. Rien n'est ajouté sans elle. */}
                <button
                  onClick={() => {
                    // Dressing plein (version gratuite) : l'ouverture mène à Premium ; la photo n'est alors pas confiée, sinon le
                    // prochain import la relirait sans qu'on l'ait demandé (et le détourage est payant).
                    if (peutAjouter(etatPremium, state.items.length)) confierPhoto({ fichier: photo.fichier });
                    actions.openImporterTenue();
                  }}
                  className="mt-3 w-full flex items-center gap-3 text-left bg-card border border-border rounded-tuile px-[14px] py-[13px] cursor-pointer"
                >
                  <span className="flex-1 min-w-0 text-[13px] font-medium text-ink">Ajouter ces pièces à mon dressing</span>
                  <span aria-hidden="true" className="text-placeholder text-[15px] flex-shrink-0">›</span>
                </button>
                <EtMaintenantAvis
                  composition={compositionReconnue(analyse.reconnaissance, state.items)}
                  tenueDuJourPortee={state.outfitValidated}
                  onPorter={(ids) => actions.reWear(ids, { rester: true })}
                  onVoirTenue={actions.goTenues}
                  onPlanifier={actions.planifierComposition}
                />
              </>
            ) : undefined
          }
        />
        {/* STATUT JOURNAL (V2, 26/09/2026). L'avis part dans le Journal dès
            qu'il arrive (lancerAvisStyliste) : l'écran dit où il en est, sans
            jamais proposer d'« enregistrer » ce qui l'est déjà. En cas
            d'échec, message et nouvel essai, résultat intact ; un même
            résultat ne s'enregistre jamais deux fois. */}
        <div className="mt-[30px]">
          {enregistrement === "en_cours" && (
            <div className="text-[13px] text-muted-3 text-center py-[12px]" role="status">
              Enregistrement dans ton Journal…
            </div>
          )}
          {enregistrement === "fait" && (
            <div
              className="w-full rounded-carte bg-warm-bg border border-warm-border px-4 pt-[12px] flex flex-col items-center text-center motion-safe:animate-[capsule-apparition_240ms_ease-out_both]"
              role="status"
            >
              <span className="text-[13px] text-ink whitespace-nowrap">
                <span aria-hidden="true" className="text-terracotta mr-[6px]">
                  ✓
                </span>
                {TEXTES.enregistre}
              </span>
              <button type="button" onClick={actions.goHistory} className="t-lien text-terracotta cursor-pointer min-h-[44px] flex-shrink-0">
                {TEXTES.voirJournal} →
              </button>
            </div>
          )}
          {enregistrement === "echec" && (
            <>
              <div className="text-[12px] text-rust text-center leading-[1.45]" role="alert">
                {TEXTES.enregistrementEchoue}
              </div>
              <Button variante="secondaire" className="mt-[10px]" onClick={actions.enregistrerAvisStyliste}>
                {TEXTES.reessayer}
              </Button>
            </>
          )}
        </div>
        <button type="button" onClick={() => actions.definirPhotoAvis(null)} className={LIEN + " mt-[10px]"}>
          {TEXTES.nouvelle}
        </button>
        {/* Le plafond mensuel, dit à l'utilisatrice (01/10/2026) : seulement si le serveur l'a rendu. */}
        {analyse.restants !== null && (
          <div className="text-[12px] text-muted mt-[8px] leading-[1.45]">
            {analyse.restants === 0
              ? "C'était ton dernier avis de ce mois-ci."
              : `Il te reste ${analyse.restants} avis ce mois-ci.`}
          </div>
        )}
      </div>
    );
  } else if (reaction && reaction.action !== "gate") {
    // Écran 13 — erreur : message humain, jamais technique, et une sortie.
    contenu = (
      <div className="mt-[24px]">
        <Apercu photo={photo} hauteurMax="30vh" />
        <Card className="mt-[20px] px-4 py-[16px]" role="alert">
          <div className="text-[14px] text-ink leading-[1.5]">{reaction.message}</div>
          {(reaction.action === "reessayer" || reaction.action === "limite") && reaction.sousTexte && (
            <div className="text-[12px] text-muted mt-[4px] leading-[1.45]">{reaction.sousTexte}</div>
          )}
        </Card>
        {reaction.action === "limite" ? null : reaction.action === "reessayer" ? (
          <Button className="mt-[16px]" onClick={actions.lancerAvisStyliste}>
            {TEXTES.reessayer}
          </Button>
        ) : (
          <Button className="mt-[16px]" onClick={() => setSources(true)}>
            {TEXTES.changer}
          </Button>
        )}
        <button type="button" onClick={actions.revenirAApercuAvis} className={LIEN + " mt-[6px]"}>
          {TEXTES.retour}
        </button>
      </div>
    );
  } else {
    // Écran 4 — photo sélectionnée. L'analyse ne part que sur ce clic [DÉCIDÉ].
    contenu = (
      <div className="mt-[24px]">
        <Apercu photo={photo} />
        <Button className="mt-[20px]" onClick={actions.lancerAvisStyliste}>
          {TEXTES.analyser}
        </Button>
        <Button variante="secondaire" className="mt-[10px]" onClick={() => setSources(true)}>
          {TEXTES.changer}
        </Button>
        <button type="button" onClick={() => actions.definirPhotoAvis(null)} className={LIEN + " mt-[4px]"}>
          {TEXTES.supprimer}
        </button>
      </div>
    );
  }

  return (
    <div className="scrollarea absolute inset-0 overflow-y-auto px-6 pt-[6px] pb-safe-nav">
      {/* EN-TÊTE GLOBAL (V2, 26/09/2026) : le même que sur toutes les pages —
          logo centré, profil à droite — sur l'entrée, l'analyse et le
          résultat. Le retour descend dans le contenu. */}
      {/* Le retour dans le bandeau, comme sur Compte, Profil, Préférences, Premium, Planifier, Valise (02/10/2026). */}
      {/* « L'œil de Capsela » (30/10/2026, choisi par la propriétaire) dans le bandeau, sans surtitre (13/11/2026, tableau validé). */}
      <AppHeader onBack={actions.goHome} backLabel="Revenir à l'accueil" titre={<>L&apos;œil de <span className="italic">Capsela</span></>} />
      {premiumRequis("AVIS_DE_STYLISTE") && (
        <div className="mb-[6px]">
          <BadgePremium />
        </div>
      )}
      <div className="t-chapeau text-muted-3">
        {introAffichee
          ? "Un regard personnalisé sur ta silhouette, tes couleurs et l'harmonie de ta tenue."
          : "Un regard expert sur ta tenue, pensé pour ton style."}
      </div>

      {/* Champs natifs, invisibles : la caméra arrière, et la galerie / les fichiers. */}
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={recevoir} className="hidden" />
      <input ref={galerieRef} type="file" accept="image/*" onChange={recevoir} className="hidden" />

      {contenu}

      {/* « Changer de photo » : retour au choix de la source (spec §3). La photo
          actuelle reste en place tant qu'une nouvelle photo valide ne l'a pas
          remplacée — annuler ne fait rien perdre. */}
      <BottomSheet title={TEXTES.changer} open={sources} onClose={() => setSources(false)}>
        <div className="flex flex-col gap-[10px]">
          <Button onClick={() => choisir("camera")}>
            {TEXTES.prendre}
          </Button>
          <Button variante="secondaire" onClick={() => choisir("galerie")}>
            {TEXTES.importer}
          </Button>
        </div>
      </BottomSheet>

      {/* Refus serveur « non Premium » (compte gratuit ou expiré) : le même Gate
          que l'accueil. « Plus tard » laisse sur cet écran, photo intacte. */}
      <GateAvisStyliste
        open={gateOuvert}
        onClose={() => {
          setGateFerme(cleRefus);
          actions.revenirAApercuAvis();
        }}
        onDecouvrirPremium={() => {
          setGateFerme(cleRefus);
          actions.revenirAApercuAvis();
          actions.goPremium();
        }}
      />
      {/* Compte gratuit à l'entrée : « Plus tard » ramène à l'accueil, puisque rien ne peut être fait ici sans Premium. */}
      <GateAvisStyliste
        open={gateEntree}
        onClose={() => {
          setGateEntree(false);
          actions.goHome();
        }}
        onDecouvrirPremium={() => {
          setGateEntree(false);
          actions.goPremium();
        }}
      />
    </div>
  );
}
