"use client";

import { libelle } from "@/lib/traductions/libellesDonnees";
import { useState } from "react";
import { IconeTuile } from "@/components/PlanifierUI";
import { useDonneesJour, type RetroJour } from "@/components/JourMeteo";
import LoadingSpinner from "@/components/LoadingSpinner";
import FeuillePrevisions from "@/components/FeuillePrevisions";
import { JOUR_MAX, libelleJour, libelleJourCourt } from "@/lib/jourConsulte";
import { useCapsela } from "@/lib/store";
import { degres } from "@/lib/unites";
import { langue } from "@/lib/langue";

/**
 * LA BARRE DU JOUR DE L'ACCUEIL (maquette « Accueil V9 », 07/10/2026) : à gauche le jour et la ville, à droite la température
 * du moment et la condition. Sans carte ni filet — c'est une ligne posée sur le fond.
 *
 * Mêmes données et mêmes gestes que JourEtMeteo (useDonneesJour) : les chevrons changent le jour consulté — ou remontent aux
 * tenues passées —, la ville ouvre « Localisation & météo ». « Max · min » vient de la prévision (previsionPour) ; sans prévision complète du jour, la ligne n'est pas affichée.
 */
function Chevron({ vers, taille = 13 }: { vers: "gauche" | "droite"; taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block" }}>
      <path d={vers === "gauche" ? "M14.5 6l-6 6 6 6" : "M9.5 6l6 6-6 6"} fill="none" stroke="currentColor" strokeWidth={taille > 13 ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Le « i » d'information (15 px, trait de l'app) — barre du jour et barre d'un look planifié. */
function IconeInfo() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block" }}>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 11v5.2" />
      </g>
      <circle cx="12" cy="7.9" r="1" fill="currentColor" />
    </svg>
  );
}

// La zone touchable déborde de 7 px de chaque côté (25/11/2026, audit d'accessibilité) : 44 × 44 px, le dessin ne bouge pas.
const chevron = "relative after:absolute after:content-[''] after:-inset-x-[7px] after:inset-y-0 w-[30px] h-[44px] flex items-center justify-center flex-shrink-0 cursor-pointer disabled:cursor-default disabled:opacity-30 text-terracotta";

export default function BarreDuJour({
  className = "",
  retro,
}: {
  className?: string;
  retro?: RetroJour;
  /** Sans effet depuis le 03/12/2026 (piste C : la météo est toujours sur sa ligne, sous la date) ; gardé pour les appelants. */
  meteoEnLigne?: boolean;
}) {
  const { actions } = useCapsela();
  // La note sur la source de la météo (« Météo actuelle de ta ville — active la géolocalisation… ») est derrière un « i » (14/10/2026,
  // demandé) : elle ne s'affiche qu'à la demande au lieu d'occuper une ligne sous la barre.
  const [noteOuverte, setNoteOuverte] = useState(false);
  const { geoCity, geoLoading, decalage, date, enRetro, enAttente, meteoEnRetard, temp, label, note, amplitude } = useDonneesJour(retro);
  const [previsionsOuvertes, setPrevisionsOuvertes] = useState(false);
  const soleil = !!label && /soleil|dégagé|clair|ensoleill/i.test(label);
  const libelleDuJour = enRetro ? libelleJour(-retro!.jours, retro!.date) : libelleJour(decalage, date);

  /*
   * LA DATE EN SURTITRE (03/12/2026, piste C retenue sur la planche « Entête du jour » : « on part sur C »). Avant : le jour et la ville
   * à gauche, la température, la condition et « Max · min » empilés à droite — trois hauteurs différentes, l'œil ne savait pas où lire.
   * Désormais, centrés entre les deux flèches : en capitales espacées le jour, sa date et la ville (« AUJOURD'HUI · JEUDI 3 · PARIS ») ;
   * dessous, l'icône du ciel, la température et la plage du jour. La condition n'est plus écrite (demandé : « l'icône est assez
   * claire, pas besoin d'afficher Ensoleillé »). Mêmes gestes : flèches, jour (retour à aujourd'hui), ville (Localisation & météo), « i ».
   */
  return (
    <div className={className}>
      {/* data-tour : la cible « Prépare les jours suivants » de la visite guidée de l'accueil (lib/visites.ts). */}
      {/* LE BLOC BLANC SUR TOUTE LA LARGEUR, FLÈCHES COMPRISES (03/12/2026, demandé : « il faut que ce soit toute la largeur et les
          flèches incluses ; agrandis les flèches ») : une carte (fond, filet, coins de 18 px) ; flèches de 20 px au lieu de 13. */}
      <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center bg-card border border-border rounded-[18px] px-[2px] py-[6px]" data-tour="jour-meteo">
        <button
          onClick={() => (retro && decalage === 0 ? retro.precedent != null && retro.onChange(retro.precedent) : actions.choisirJour(decalage - 1))}
          disabled={retro && decalage === 0 ? retro.precedent == null : decalage === 0}
          aria-label={retro && decalage === 0 ? "Tenue passée précédente" : "Jour précédent"}
          className={chevron + " justify-self-start"}
        >
          <Chevron vers="gauche" taille={20} />
        </button>

        <div className="min-w-0 flex justify-center">
          <div className="inline-flex flex-col items-center max-w-full min-w-0 text-center">
          <div className="flex items-center justify-center max-w-full min-w-0 t-surtitre text-sand-text">
            <button
              onClick={() => (enRetro ? retro!.onChange(0) : decalage > 0 && actions.choisirJour(0))}
              aria-label={enRetro || decalage > 0 ? `${libelleDuJour}. Revenir à aujourd'hui` : libelleDuJour}
              aria-live="polite"
              className={"uppercase tracking-[inherit] whitespace-nowrap min-h-[28px] " + (enRetro || decalage > 0 ? "cursor-pointer" : "cursor-default")}
            >
              {libelleDuJour}
            </button>
            {/* Un bouton n'hérite pas de la mise en capitales (règle des navigateurs) : posée sur chacun. */}
            <span aria-hidden="true" className="mx-[6px]">·</span>
            <button
              onClick={() => actions.goPreferences("localisation")}
              aria-label={`Localisation : ${geoCity.city}. Régler la localisation et la météo`}
              className="uppercase tracking-[inherit] min-w-0 truncate min-h-[28px] cursor-pointer"
            >
              {enAttente ? (geoLoading ? "Localisation…" : "Prévision…") : geoCity.city}
            </button>
            {note && (
              <button
                type="button"
                onClick={() => setNoteOuverte((v) => !v)}
                aria-expanded={noteOuverte}
                aria-label="D'où vient cette météo ?"
                className="relative w-[26px] h-[28px] flex items-center justify-center flex-shrink-0 cursor-pointer text-terracotta after:absolute after:content-[''] after:-inset-[8px]"
              >
                <IconeInfo />
              </button>
            )}
          </div>

          <div className="min-h-[22px] flex items-center justify-center gap-[6px] text-[14px] text-ink-soft tabular-nums">
            {meteoEnRetard && (
              <span role="status" aria-label="Météo en cours de chargement" className="inline-flex">
                <LoadingSpinner size={20} />
              </span>
            )}
            {/* La météo ouvre les prévisions jour par jour (04/12/2026, FeuillePrevisions ; leur nombre suit ce que la prévision couvre) ; une tenue passée garde sa météo enregistrée. */}
            {!enAttente && temp != null && (
              <button
                type="button"
                onClick={enRetro ? undefined : () => setPrevisionsOuvertes(true)}
                disabled={enRetro}
                className={"inline-flex items-center gap-[6px] whitespace-nowrap min-h-[32px] " + (enRetro ? "cursor-default" : "cursor-pointer")}
                aria-label={`${degres(temp)}${label ? `, ${libelle(label)}` : ""}${amplitude ? `, de ${degres(amplitude.min)} à ${degres(amplitude.max)}` : ""}${enRetro ? "" : ". Voir les prévisions jour par jour"}`}
              >
                <span aria-hidden="true" className="text-terracotta">
                  <IconeTuile nom={soleil ? "apresmidi" : "nuage"} taille={18} />
                </span>
                <span aria-hidden="true" className="font-semibold text-ink">{degres(temp)}</span>
                {amplitude && (
                  <span aria-hidden="true">
                    · {degres(amplitude.min)} à {degres(amplitude.max)}
                  </span>
                )}
              </button>
            )}
            {enRetro && temp == null && <span className="text-muted">Météo non conservée</span>}
          </div>
          </div>
        </div>

        <button
          onClick={() => (enRetro ? retro!.onChange(retro!.suivant) : actions.choisirJour(decalage + 1))}
          disabled={enRetro ? false : decalage >= JOUR_MAX}
          aria-label={enRetro ? "Tenue passée suivante" : "Jour suivant"}
          className={chevron + " justify-self-end"}
        >
          <Chevron vers="droite" taille={20} />
        </button>
      </div>
      {note && noteOuverte && (
        <div role="status" className="text-[11.5px] text-ink-soft leading-[1.45] mt-[4px] rounded-[12px] bg-warm-bg px-3 py-2">
          {note}
        </div>
      )}
      <FeuillePrevisions open={previsionsOuvertes} onClose={() => setPrevisionsOuvertes(false)} />
    </div>
  );
}

const JOURS_ABREGES = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
const MOIS_ABREGES = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const DAYS_EN_ABREGES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_EN_ABREGES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * L'EN-TÊTE DU JOUR DANS LA CARTE DE LA TENUE (17/11/2026, arbitré sur une maquette : « intègre-les dans la card »). Les mêmes données et
 * les mêmes gestes que BarreDuJour (useDonneesJour) : les chevrons changent le jour consulté ou remontent aux tenues passées, la ville
 * ouvre « Localisation & météo », le « i » dit d'où vient la météo. Deux lignes centrées : le jour et sa date, puis la ville et la météo,
 * avec « max · min » — la minimale décide de « Pour l'extérieur » (coucheExterieure.ts) : elle reste à l'écran.
 */
export function EnTeteJour({ retro, className = "" }: { retro?: RetroJour; className?: string }) {
  const { actions } = useCapsela();
  const [noteOuverte, setNoteOuverte] = useState(false);
  const { geoCity, geoLoading, decalage, date, enRetro, enAttente, meteoEnRetard, temp, label, note, amplitude } = useDonneesJour(retro);
  const soleil = !!label && /soleil|dégagé|clair|ensoleill/i.test(label);
  const jour = enRetro ? -retro!.jours : decalage;
  const d = enRetro ? retro!.date : date;
  const anglais = langue() === "en";
  const dateCourte = anglais ? `${DAYS_EN_ABREGES[d.getDay()]} ${MONTHS_EN_ABREGES[d.getMonth()]} ${d.getDate()}` : `${JOURS_ABREGES[d.getDay()]} ${d.getDate()} ${MOIS_ABREGES[d.getMonth()]}`;
  const nomJour = libelleJourCourt(jour, d);
  // « Aujourd'hui · Lun. 17 nov. » ; un autre jour (« Mar. 18 ») n'a pas besoin de se répéter : sa date seule.
  const relatif = Math.abs(jour) <= 1;
  return (
    <div className={className} data-tour="jour-meteo">
      <div className="flex items-center justify-between">
        <button
          onClick={() => (retro && decalage === 0 ? retro.precedent != null && retro.onChange(retro.precedent) : actions.choisirJour(decalage - 1))}
          disabled={retro && decalage === 0 ? retro.precedent == null : decalage === 0}
          aria-label={retro && decalage === 0 ? "Tenue passée précédente" : "Jour précédent"}
          className={chevron}
        >
          <Chevron vers="gauche" />
        </button>
        <button
          onClick={() => (enRetro ? retro!.onChange(0) : decalage > 0 && actions.choisirJour(0))}
          aria-label={enRetro ? `${libelleJour(-retro!.jours, retro!.date)}. Revenir à aujourd'hui` : decalage > 0 ? `${libelleJour(decalage, date)}. Revenir à aujourd'hui` : libelleJour(decalage, date)}
          aria-live="polite"
          className={"flex-1 min-w-0 min-h-[40px] truncate text-center " + (enRetro || decalage > 0 ? "cursor-pointer" : "cursor-default")}
        >
          {/* Le jour et sa date dans la typographie du surtitre de la tenue (« Ton look du jour », t-surtitre), demandé le 17/11/2026. */}
          <span className="t-surtitre text-ink">{relatif ? `${nomJour} · ${dateCourte}` : dateCourte}</span>
        </button>
        <button
          onClick={() => (enRetro ? retro!.onChange(retro!.suivant) : actions.choisirJour(decalage + 1))}
          disabled={enRetro ? false : decalage >= JOUR_MAX}
          aria-label={enRetro ? "Tenue passée suivante" : "Jour suivant"}
          className={chevron}
        >
          <Chevron vers="droite" />
        </button>
      </div>
      <div className="flex items-center justify-center gap-3 text-[12.5px] font-medium min-w-0">
        <button
          onClick={() => actions.goPreferences("localisation")}
          aria-label={`Localisation : ${geoCity.city}. Régler la localisation et la météo`}
          className="flex items-center gap-[5px] min-w-0 min-h-[36px] text-ink cursor-pointer"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="flex-shrink-0 text-muted" style={{ display: "block" }}>
            <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
              <path d="M12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z" />
            </g>
          </svg>
          <span className="truncate">{enAttente ? (geoLoading ? "Localisation…" : "Prévision…") : enRetro ? "Météo enregistrée" : geoCity.city}</span>
        </button>
        {note && (
          <button
            type="button"
            onClick={() => setNoteOuverte((v) => !v)}
            aria-expanded={noteOuverte}
            aria-label="D'où vient cette météo ?"
            className="w-[24px] h-[36px] -ml-2 flex items-center justify-center flex-shrink-0 cursor-pointer text-terracotta"
          >
            <IconeInfo />
          </button>
        )}
        {meteoEnRetard && (
          <span role="status" aria-label="Météo en cours de chargement" className="flex-shrink-0 inline-flex">
            <LoadingSpinner size={22} />
          </span>
        )}
        {!enAttente && temp != null && (
          <>
            <span aria-hidden="true" className="w-px h-[16px] bg-border flex-shrink-0" />
            <span className="flex items-center gap-[5px] flex-shrink-0 whitespace-nowrap" aria-label={`${degres(temp)}${label ? `, ${libelle(label)}` : ""}${amplitude ? `, max ${degres(amplitude.max)}, min ${degres(amplitude.min)}` : ""}`}>
              <span aria-hidden="true" className="text-terracotta">
                <IconeTuile nom={soleil ? "apresmidi" : "nuage"} taille={17} />
              </span>
              {/* Les tailles de la barre du jour d'avant (température 15 px, condition 13 px), reprises telles quelles : mêmes styles qu'ailleurs. */}
              <span aria-hidden="true" className="text-[15px] font-medium text-ink tabular-nums">{degres(temp)}</span>
              {label && <span aria-hidden="true" className="text-[13px] text-muted max-[359px]:hidden">{libelle(label)}</span>}
            </span>
          </>
        )}
      </div>
      {!enAttente && temp != null && amplitude && (
        <div aria-hidden="true" className="text-center text-[11px] text-muted-3 tabular-nums -mt-[6px]">
          Max {degres(amplitude.max)} · min {degres(amplitude.min)}
        </div>
      )}
      {note && noteOuverte && (
        <div role="status" className="text-[11.5px] text-ink-soft leading-[1.45] mt-[4px] rounded-[12px] bg-warm-bg px-3 py-2">
          {note}
        </div>
      )}
    </div>
  );
}

/**
 * LA BARRE D'UN LOOK PLANIFIÉ (14/10/2026) : la même ligne que celle de l'accueil — à gauche la date et le lieu, à droite la température,
 * la condition et « Max · min » —, mais pour le LIEU et le MOMENT du plan, pas pour la position de la personne. Un « i » près de la date
 * dit d'où vient la météo (`info`) : la prévision du lieu pour le moment planifié (useMeteoDuPlan), ou, sans elle (plan hors de l'horizon,
 * sans lieu connu, sans réponse), la météo enregistrée à la planification — jamais une température d'ailleurs.
 */
export function BarreDuPlan({
  date,
  lieu,
  prevision,
  enregistree,
  info,
  className = "",
  children,
}: {
  date: string;
  lieu: string;
  prevision: { temp: number; tempMin: number; tempMax: number; label: string } | null;
  enregistree: { temp: number | null; label: string | null };
  /** La source de la météo, dite dans l'infobulle du « i » ; null : pas de « i ». */
  info?: string | null;
  className?: string;
  /** Les notes sous la barre : prévision changée, alerte. */
  children?: React.ReactNode;
}) {
  const [infoOuverte, setInfoOuverte] = useState(false);
  const temp = prevision ? prevision.temp : enregistree.temp;
  const label = prevision ? prevision.label : enregistree.label;
  const soleil = !!label && /soleil|dégagé|clair|ensoleill/i.test(label);
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center min-w-0 text-[12.5px] font-medium text-muted-3 min-h-[44px]">
          <span className="whitespace-nowrap">{date}</span>
          {info && (
            <button
              type="button"
              onClick={() => setInfoOuverte((v) => !v)}
              aria-expanded={infoOuverte}
              aria-label="D'où vient cette météo ?"
              className="w-[30px] h-[44px] flex items-center justify-center flex-shrink-0 cursor-pointer text-terracotta"
            >
              <IconeInfo />
            </button>
          )}
          <span aria-hidden="true" className="text-muted mx-[6px]">·</span>
          <span className="flex items-center gap-[6px] min-w-0 text-ink">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="flex-shrink-0 text-muted" style={{ display: "block" }}>
              <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                <path d="M12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z" />
              </g>
            </svg>
            <span className="truncate">{lieu || "Lieu non précisé"}</span>
          </span>
        </div>
        {temp != null && (
          <div className="flex-shrink-0 text-right" aria-label={`${degres(temp)}${label ? `, ${libelle(label)}` : ""}`}>
            <div className="flex items-center justify-end gap-[6px] text-terracotta">
              <IconeTuile nom={soleil ? "apresmidi" : "nuage"} taille={22} />
              <span className="text-[20px] font-medium text-ink tabular-nums">{degres(temp)}</span>
            </div>
            {label && <div className="text-[11px] text-muted mt-[2px] whitespace-nowrap">{libelle(label)}</div>}
            {prevision && <div className="text-[11px] text-muted-3 whitespace-nowrap tabular-nums">Max {degres(prevision.tempMax)} · min {degres(prevision.tempMin)}</div>}
          </div>
        )}
      </div>
      {infoOuverte && info && (
        <div role="status" className="text-[11.5px] text-ink-soft leading-[1.45] mt-[2px] rounded-[12px] bg-warm-bg px-3 py-2">
          {info}
        </div>
      )}
      {children}
    </div>
  );
}
