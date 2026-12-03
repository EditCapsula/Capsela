"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCapsela } from "@/lib/store";
import { abonnerMenuActions, actionContextuelle, instantaneMenuActions, menuActionsMasque, menuActionsVisible } from "@/lib/menuActions";

/**
 * LE MENU D'ACTIONS FLOTTANT (12/11/2026, brief « Speed Dial », lib/menuActions.ts). Un composant, monté UNE fois par App.tsx.
 *
 * Les quatre actions ouvrent les parcours EXISTANTS, par les actions du store qui les ouvrent déjà ailleurs — aucun parcours
 * parallèle :
 *   1. Ajouter une pièce au dressing → openAddEtRevenir (l'écran d'ajout : photo, catalogue, saisie ; la limite du dressing gratuit
 *      y est vérifiée), et l'on revient d'où l'on vient.
 *   2. Planifier une tenue → planifierDirect (Planifier ouvert à l'étape Occasion, puis date et lieu).
 *   3. Planifier une valise → ouvrirValise(null) (le parcours valise entier, sa règle d'accès comprise).
 *   4. Demander l'avis Capsela → goAvisStyliste (l'avis de styliste sur une photo de tenue : analyse réelle par la fonction Edge,
 *      quota et accès Premium gérés par son écran).
 *
 * Couleurs : uniquement des jetons existants — le bouton reprend le « + » du Dressing qu'il remplace (terracotta-deep, crème), les
 * actions le fond des cartes. La future couleur d'accent n'aura qu'à remplacer `bg-terracotta-deep` du bouton.
 *
 * Accessibilité : bouton nommé et `aria-expanded` ; ouvert, le menu est un dialogue (le retour Android le ferme par Échap,
 * retourSysteme.ts), le focus va à la première action et revient au bouton à la fermeture. Les animations (180 à 220 ms) tombent
 * à zéro si le téléphone demande moins de mouvement.
 */
export default function MenuActions() {
  const { state, actions } = useCapsela();
  const masque = useSyncExternalStore(abonnerMenuActions, () => (instantaneMenuActions(), menuActionsMasque()), () => false);
  // L'action contextuelle d'un écran (le Dressing et ses deux onglets) : le « + » la lance directement, sans menu.
  const contexte = useSyncExternalStore(abonnerMenuActions, () => (instantaneMenuActions(), actionContextuelle()), () => null);
  const clavier = useClavierOuvert();
  const [ouvert, setOuvert] = useState(false);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const premiereRef = useRef<HTMLButtonElement>(null);
  const visible = menuActionsVisible({ screen: state.screen, masque, clavier });

  // Un changement d'écran (ou le clavier, ou un masque) referme le menu : il ne reste jamais ouvert sur une page qui ne le propose pas.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!visible) setOuvert(false);
  }, [visible]);

  useEffect(() => {
    if (!ouvert) return;
    premiereRef.current?.focus();
    const echap = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOuvert(false);
      boutonRef.current?.focus();
    };
    document.addEventListener("keydown", echap);
    return () => document.removeEventListener("keydown", echap);
  }, [ouvert]);

  if (!visible) return null;

  const lancer = (f: () => void) => () => {
    setOuvert(false);
    f();
  };
  const ACTIONS: { libelle: string; icone: React.ReactNode; onClick: () => void }[] = [
    { libelle: "Ajouter au dressing", icone: ICONE_CINTRE, onClick: lancer(actions.openAddEtRevenir) },
    { libelle: "Planifier une tenue", icone: ICONE_CALENDRIER_PLUS, onClick: lancer(() => actions.planifierDirect(state.screen)) },
    { libelle: "Préparer une valise", icone: ICONE_VALISE, onClick: lancer(() => void actions.ouvrirValise(null)) },
    { libelle: "Demander l'avis Capsela", icone: ICONE_ETINCELLES, onClick: lancer(actions.goAvisStyliste) },
  ];
  // SUR LA LIGNE DE LA BARRE DU BAS (03/12/2026, demandé : « le même fonctionnement que Alta ») : le bouton occupe la place que la
  // pastille des onglets lui réserve à sa droite (TabBar), à 14 px du bas ; le panneau s'ouvre au-dessus, sur toute la largeur.
  const bas = "calc(env(safe-area-inset-bottom) + 14px)";

  return (
    <>
      {/* Le voile : au-dessus du contenu et de la barre du bas (z-20), sous le menu. Un toucher le referme. */}
      <div
        aria-hidden="true"
        onClick={() => setOuvert(false)}
        className={
          "absolute inset-0 z-40 transition-opacity duration-200 motion-reduce:transition-none " +
          (ouvert ? "opacity-100" : "opacity-0 pointer-events-none")
        }
        style={{ background: "rgba(29,26,22,.42)" }}
      />
      {/* UN PANNEAU, FAÇON ALTA (03/12/2026) : à la place de quatre pastilles empilées à droite, un seul panneau encre sur toute la
          largeur, au-dessus de la barre ; une ligne par action, sa vignette à gauche. */}
      {ouvert && (
        <div
          id="menu-actions"
          role="dialog"
          aria-label="Actions rapides"
          className="absolute left-3 right-3 z-50 flex flex-col rounded-[26px] bg-ink p-2 motion-safe:animate-[menu-action-apparition_200ms_ease-out_both]"
          style={{ bottom: `calc(${bas} + 60px + 14px)`, boxShadow: "0 10px 30px rgba(29,26,22,.30)" }}
        >
          {ACTIONS.map((a, i) => (
            <button
              key={a.libelle}
              ref={i === 0 ? premiereRef : undefined}
              type="button"
              onClick={a.onClick}
              className={"flex items-center gap-[14px] rounded-[18px] px-[10px] py-[10px] text-left cursor-pointer active:bg-ink-soft " + (i > 0 ? "border-t border-white/10" : "")}
              style={{ minHeight: 64 }}
            >
              <span aria-hidden="true" className="w-[44px] h-[44px] flex-shrink-0 rounded-full bg-ink-soft text-warm-bg flex items-center justify-center">
                {a.icone}
              </span>
              <span className="text-[15px] font-semibold text-card">{a.libelle}</span>
            </button>
          ))}
        </div>
      )}
      <button
        ref={boutonRef}
        type="button"
        onClick={() => (contexte ? contexte.onClick() : setOuvert((o) => !o))}
        aria-expanded={contexte ? undefined : ouvert}
        aria-controls={contexte ? undefined : "menu-actions"}
        aria-label={contexte ? contexte.libelle : ouvert ? "Fermer les actions rapides" : "Actions rapides : ajouter une pièce, planifier, demander un avis"}
        // Repère de la visite guidée du Dressing (VisiteGuidee) : ce bouton remplace le « + » qui le portait.
        data-tour={state.screen === "wardrobe" || state.screen === "looks" ? "dressing-ajouter" : undefined}
        // Fermé, sous les feuilles (BottomSheet, z-50) et au-dessus de la barre du bas (z-20) : une feuille ouverte le recouvre (12/11/2026,
        // vu en rendu sur la feuille d'une pièce). Ouvert, au-dessus de son voile (z-40).
        className={
          "absolute right-3 flex items-center justify-center rounded-full text-cream cursor-pointer transition-transform active:scale-[.95] " +
          // Ouvert, le « + » devient « × » sur fond encre, comme le panneau.
          (ouvert ? "z-50 bg-ink" : "z-30 bg-terracotta-deep active:bg-terracotta-hover")
        }
        // Plus de réduction au défilement (24/11/2026 → 03/12/2026) : posé sur la ligne de la barre, il ne recouvre plus le contenu.
        style={{ bottom: bas, width: 60, height: 60, boxShadow: "0 6px 18px rgba(29,26,22,.22)" }}
      >
        <svg
          width={24}
          height={24}
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={"transition-transform duration-200 ease-out motion-reduce:transition-none " + (ouvert ? "rotate-45" : "")}
        >
          <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
    </>
  );
}

/** Le clavier est ouvert : un champ de saisie a le focus. Le bouton s'efface pour ne pas flotter au-dessus du clavier. */
function useClavierOuvert(): boolean {
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => {
    const champ = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || (el.tagName === "INPUT" && !["checkbox", "radio", "button", "file"].includes((el as HTMLInputElement).type)) || el.isContentEditable);
    const entree = (e: FocusEvent) => setOuvert(champ(e.target));
    // Après la sortie, le focus peut être passé à un autre champ : relu au tour suivant.
    const sortie = () => setTimeout(() => setOuvert(champ(document.activeElement)), 0);
    document.addEventListener("focusin", entree);
    document.addEventListener("focusout", sortie);
    return () => {
      document.removeEventListener("focusin", entree);
      document.removeEventListener("focusout", sortie);
    };
  }, []);
  return ouvert;
}

const trait = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const ICONE_CINTRE = (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <path d="M12 3.2a1.9 1.9 0 00-.6 3.7v1.1L4.6 12.9a1.4 1.4 0 00.8 2.55h13.2a1.4 1.4 0 00.8-2.55L12.6 8V6.9A1.9 1.9 0 0012 3.2z" {...trait} />
    <path d="M4.8 18.6h14.4" {...trait} />
  </svg>
);
const ICONE_CALENDRIER_PLUS = (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <rect x="4" y="6" width="16" height="14" rx="2" {...trait} />
    <path d="M4 10h16M8.5 3.5V7M15.5 3.5V7M12 12.5v5M9.5 15h5" {...trait} />
  </svg>
);
const ICONE_VALISE = (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <rect x="3" y="7.5" width="18" height="13" rx="2.5" {...trait} />
    <path d="M9 7.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2.5M9.5 11.5v5M14.5 11.5v5" {...trait} />
  </svg>
);
const ICONE_ETINCELLES = (
  <svg width="18" height="18" viewBox="0 0 24 24">
    <path d="M10 4l1.4 4.6L16 10l-4.6 1.4L10 16l-1.4-4.6L4 10l4.6-1.4L10 4zM17.5 14l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3z" {...trait} />
  </svg>
);
