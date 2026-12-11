"use client";

import { t } from "@/lib/langue";
import { libelle } from "@/lib/traductions/libellesDonnees";
import { useLayoutEffect, useRef, useState } from "react";
import BottomSheet from "@/components/BottomSheet";
import { GlypheSousChoix } from "@/components/GlyphesOccasion";
import { DATE_CONTEXTS, OCCASIONS, WORK_MODES } from "@/lib/data";
import { libelleDeclencheur, phraseOccasion, sansBarre } from "@/lib/phraseOccasion";
import { useCapsela } from "@/lib/store";
import type { DateContext, OccasionKey, TravelMode, WorkMode } from "@/lib/types";

/** Padding gauche de la ligne d'onglets : celui de la page (px-6), pour que le premier onglet s'aligne sur l'eyebrow. */
const PAD_GAUCHE = 24;
/** Largeur du fondu de droite, et padding droit de la ligne : le dernier onglet peut sortir entièrement du fondu. */
const FONDU = 36;

/**
 * SÉLECTEUR D'OCCASION DE TENUE (brief du 14/10/2026, options 2e et 2d de « Sélecteur Occasions »).
 *
 * Remplace les deux pilules du 22/09 (occasion terracotta pleine + sous-choix sable), dont la première ouvrait une feuille des huit
 * occasions. Les occasions sont maintenant des onglets texte sur UNE ligne qui défile, la sous-occasion un déclencheur compact sur la
 * ligne de la phrase éditoriale. Cette ligne a la même hauteur avec ou sans déclencheur : la carte tenue démarre au même endroit pour
 * toutes les occasions.
 *
 * Aucune taxonomie locale : OCCASIONS, WORK_MODES et DATE_CONTEXTS restent les sources, libellés tels quels. Les TROIS sous-choix
 * survivent (travail, date, voyage — arbitré le 22/09 pour le voyage : sans lui, « Longue distance » et son conseil deviennent
 * inatteignables). Les actions du store (setOccasion, setWorkMode…) recalculent la tenue, comme avant : aucune logique parallèle.
 */
/**
 * La forme de la ligne des occasions (18/11/2026, exploration « Ma tenue du jour », écran d'essai seulement) : « onglets » était celle
 * de la page jusqu'au 10/12/2026 ; depuis (demandé : « harmonise le système de tab sur la page Tenue, reprends celui du dressing »),
 * la page prend les « pastilles », identiques aux catégories du Dressing ; « segmente » un segmented control (piste et segment actif plein) ; « pastilles » des catégories en pastilles qui défilent.
 * Mêmes occasions, mêmes actions, même clavier : seule la forme change.
 */
export type FormeOccasions = "onglets" | "segmente" | "pastilles";

/**
 * LES OCCASIONS DE L'ÉDITION FÊTES (11/12/2026, demandé : « depuis la page tenue du réveillon, je clique sur une autre occasion, je retombe
 * sur les tenues du jour » — option A) : sur la tenue d'un évènement, la ligne propose les occasions de l'édition (Repas de Noël, Brunch,
 * Réveillon, Soirée de fêtes) à la place de celles du quotidien ; en toucher une recompose la tenue de cet évènement (TenuesScreen).
 */
export interface OccasionsDeFete {
  liste: { cle: string; libelle: string }[];
  actif: string;
  choisir: (cle: string) => void;
}

export default function SelecteurOccasion({ forme = "pastilles", fetes }: { forme?: FormeOccasions; fetes?: OccasionsDeFete } = {}) {
  const { state, actions } = useCapsela();
  const [feuilleOuverte, setFeuilleOuverte] = useState(false);
  const ligne = useRef<HTMLDivElement>(null);

  // L'onglet actif entièrement visible, hors du fondu, au montage et à chaque sélection. scrollLeft et non scrollIntoView : ce dernier
  // ferait aussi défiler l'écran verticalement.
  useLayoutEffect(() => {
    const el = ligne.current;
    const onglet = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el || !onglet) return;
    const gauche = onglet.offsetLeft - PAD_GAUCHE;
    const droite = onglet.offsetLeft + onglet.offsetWidth + FONDU - el.clientWidth;
    if (el.scrollLeft > gauche) el.scrollLeft = gauche;
    else if (el.scrollLeft < droite) el.scrollLeft = droite;
  }, [state.occasion, fetes?.actif]);

  const sousChoix: {
    titre: string;
    valeurs: readonly (WorkMode | DateContext | TravelMode)[];
    courant: WorkMode | DateContext | TravelMode;
    choisir: (v: string) => void;
  } | null = fetes
    ? null
    : state.occasion === "travail_formel"
      ? {
          // « Où travailles-tu aujourd'hui ? » (brief) ne couvre pas « Entretien » : le titre d'avant reste (14/10/2026).
          titre: t("Quel type de journée ?"),
          valeurs: WORK_MODES,
          courant: state.workMode,
          choisir: (v) => actions.setWorkMode(v as WorkMode),
        }
      : state.occasion === "date"
        ? {
            titre: t("Quel type de date ?"),
            valeurs: DATE_CONTEXTS.map(([m]) => m),
            courant: state.dateContext,
            choisir: (v) => actions.setDateContext(v as DateContext),
          }
        : state.occasion === "voyage"
          ? {
              titre: t("Quel type de trajet ?"),
              valeurs: ["Court trajet", "Longue distance"] as const,
              courant: state.travelMode,
              choisir: (v) => actions.setTravelMode(v as TravelMode),
            }
          : null;

  // Une tenue de l'édition fêtes (10/12/2026, demandé : « à la place de Une sortie en soirée, mets Repas de Noël… ») : le nom de
  // l'évènement, tant que son occasion reste choisie.
  const evenement = state.consultation?.evenement ?? null;
  const phrase = evenement ? { debut: evenement.libelle, fin: evenement.italique ?? "" } : phraseOccasion(state.occasion, state);

  // Flèches gauche/droite entre onglets (motif tablist) : la sélection suit le focus, comme un tap.
  const auClavier = (e: React.KeyboardEvent, index: number) => {
    const pas = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!pas) return;
    e.preventDefault();
    const suivant = (index + pas + lignes.length) % lignes.length;
    choisirLigne(lignes[suivant][0]);
    ligne.current?.querySelectorAll<HTMLElement>('[role="tab"]')[suivant]?.focus();
  };
  const lignes: (readonly [string, string])[] = fetes ? fetes.liste.map((o) => [o.cle, o.libelle] as const) : OCCASIONS.map(([k, l]) => [k, l] as const);
  const actifLigne = fetes ? fetes.actif : state.occasion;
  const choisirLigne = (k: string) => (fetes ? fetes.choisir(k) : actions.setOccasion(k as OccasionKey));
  const indexActif = lignes.findIndex(([k]) => k === actifLigne);

  return (
    <>
      {/* « Qu'est-ce qui est prévu aujourd'hui ? » retiré, sans remplacement (12/11/2026, brief « Optimisation UX/UI – Ma tenue du jour »,
          point 1) : les onglets d'occasion se suffisent. L'espace au-dessus est gardé. */}
      <div className={forme === "pastilles" ? "mt-[4px]" : "mt-[14px]"} />

      {/* La ligne déborde jusqu'aux bords de l'écran (marges négatives = padding de page) ; le filet bas court sur toute sa largeur. */}
      <div className={"relative -mx-6 mt-[4px] " + (forme === "onglets" ? "border-b border-border" : "")}>
        <div
          ref={ligne}
          role="tablist"
          aria-label="Occasion"
          className={"scrollarea flex overflow-x-auto whitespace-nowrap " + (forme === "onglets" ? "gap-[22px]" : forme === "pastilles" ? "gap-2 py-3" : "")}
          style={{ paddingLeft: PAD_GAUCHE, paddingRight: forme === "pastilles" ? PAD_GAUCHE : FONDU, overscrollBehaviorX: "contain", scrollbarWidth: "none" }}
        >
          <div className={forme === "segmente" ? "flex flex-shrink-0 rounded-full p-[3px] gap-[2px]" : "contents"} style={forme === "segmente" ? { background: "var(--color-warm-bg)", border: "1px solid var(--color-border)" } : undefined}>
          {lignes.map(([key, label], i) => {
            const actif = actifLigne === key;
            return (
              <button
                key={key}
                role="tab"
                aria-selected={actif}
                // "all" (aucune occasion choisie) : le premier onglet reste atteignable au clavier.
                tabIndex={actif || (indexActif < 0 && i === 0) ? 0 : -1}
                onClick={() => choisirLigne(key)}
                onKeyDown={(e) => auClavier(e, i)}
                className={
                  forme === "onglets"
                    ? "relative flex-shrink-0 h-[44px] text-[13.5px] cursor-pointer " + (actif ? "font-semibold text-ink" : "font-medium text-muted")
                    : forme === "segmente"
                      ? "relative flex-shrink-0 h-[38px] px-[14px] rounded-full text-[13px] cursor-pointer " + (actif ? "font-semibold" : "font-medium text-muted")
                      : // Les pastilles du Dressing (Puces, DressingUI.tsx), à l'identique (10/12/2026, harmonisation demandée).
                        "relative flex-shrink-0 h-[40px] px-[15px] rounded-full border text-[12.5px] font-medium whitespace-nowrap cursor-pointer " +
                        (actif ? "bg-terracotta-deep border-terracotta-deep text-on-terracotta" : "bg-card border-border text-ink")
                }
                style={
                  forme === "segmente"
                    ? actif
                      ? { background: "var(--color-card)", color: "var(--color-ink)", boxShadow: "0 1px 3px rgba(29,26,22,.12)" }
                      : undefined
                    : undefined
                }
              >
                {libelle(label)}
                {actif && forme === "onglets" && <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[2px] bg-terracotta-deep" />}
              </button>
            );
          })}
          </div>
        </div>
        {/* Fondu discret à droite, sans flèche : il dit qu'il reste des onglets. Pas sur les pastilles, coupées au bord comme au Dressing. */}
        {forme !== "pastilles" && <div
          aria-hidden="true"
          className="absolute top-0 right-0 bottom-0 pointer-events-none"
          style={{ width: FONDU, background: "linear-gradient(to right, rgba(243,238,229,0), var(--color-cream))" }}
        />}
      </div>

      {/* Phrase + déclencheur sur UNE ligne, pour toutes les occasions. Une phrase longue passe à la ligne dans sa colonne, le
          déclencheur reste à droite. 58 px et non les 52 du brief : mesuré le 14/10/2026, à 52 une phrase sur deux lignes (« Un
          rendez-vous autour d'un verre » à 390 px) poussait la carte tenue de 5 px. Deux lignes de serif 19 px y tiennent (revérifié le 19/10/2026 en Bodoni Moda : 46 px). */}
      <div className="flex items-center justify-between gap-3 min-h-[58px] py-[6px]">
        <p aria-live="polite" className="min-w-0 t-titre-section text-ink" style={{ textWrap: "balance" }}>
          {phrase && (
            <>
              {libelle(phrase.debut)} <span className="italic" style={{ color: "var(--color-terracotta)" }}>{libelle(phrase.fin)}</span>
            </>
          )}
        </p>
        {sousChoix && (
          <button
            onClick={() => setFeuilleOuverte(true)}
            aria-haspopup="dialog"
            aria-label={sousChoix.titre}
            className="flex-shrink-0 inline-flex items-center gap-[7px] h-[40px] pl-[13px] pr-[11px] rounded-full bg-card border border-border cursor-pointer"
          >
            <span className="text-terracotta">
              <GlypheSousChoix valeur={sousChoix.courant} taille={15} />
            </span>
            <span className="text-[12px] font-semibold text-ink whitespace-nowrap">{libelle(sansBarre(libelleDeclencheur(sousChoix.courant)))}</span>
            <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" className="text-muted" style={{ display: "block" }}>
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      <BottomSheet title={sousChoix?.titre ?? ""} open={feuilleOuverte && Boolean(sousChoix)} onClose={() => setFeuilleOuverte(false)}>
        <div role="radiogroup" aria-label={sousChoix?.titre} className="flex flex-col -mt-[16px]">
          {sousChoix?.valeurs.map((v) => {
            const actif = sousChoix.courant === v;
            return (
              <button
                key={v}
                role="radio"
                aria-checked={actif}
                onClick={() => {
                  sousChoix.choisir(v);
                  setFeuilleOuverte(false);
                }}
                className="flex items-center gap-3 text-left px-1 py-[10px] min-h-[52px] cursor-pointer border-b border-border"
              >
                <span style={{ color: actif ? "var(--color-terracotta-deep)" : "var(--color-ink-soft)" }}>
                  <GlypheSousChoix valeur={v} taille={20} />
                </span>
                <span
                  className={"flex-1 min-w-0 text-[14px] " + (actif ? "font-semibold" : "text-ink")}
                  style={actif ? { color: "var(--color-terracotta)" } : undefined}
                >
                  {libelle(sansBarre(v))}
                </span>
                {actif && (
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block", color: "var(--color-terracotta)" }}>
                    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
