"use client";

import BottomSheet from "@/components/BottomSheet";
import { IconeTuile, type IconePlanifier } from "@/components/PlanifierUI";
import { JOUR_MAX } from "@/lib/jourConsulte";
import { langue } from "@/lib/langue";
import { HORIZON_PREVISION_JOURS, joursPrevision } from "@/lib/prevision";
import { useCapsela } from "@/lib/store";
import { libelle } from "@/lib/traductions/libellesDonnees";
import { degres } from "@/lib/unites";

/*
 * LES PRÉVISIONS SUR 10 JOURS (04/12/2026, demandé en capture : « au clic sur la météo ce serait bien d'avoir quelque chose comme ça »).
 * Ouverte depuis la météo de la barre du jour. Un jour par ligne : son pictogramme, le jour et sa date, le temps, la maximale et la
 * minimale — seulement ce que la prévision du service contient (joursPrevision) : ni risque de pluie, ni vent, ni UV, qu'il ne fournit
 * pas. Les jours que l'app sait consulter (jusqu'à JOUR_MAX) ouvrent leur tenue ; les suivants se lisent seulement.
 *
 * 22/12/2026 (MET Norway) : aujourd'hui et les HORIZON_PREVISION_JOURS suivants, soit 9 jours — le jour d'après n'a qu'une partie de sa
 * journée, sa minimale et sa maximale seraient fausses. La source est nommée sous la liste : la licence CC BY 4.0 de MET Norway le demande.
 */

const JOURS = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Le pictogramme d'un temps (« Pluvieux », « Éclaircies »…), partagé avec la météo de la valise. */
export function iconeDuTemps(label: string): IconePlanifier {
  if (/neig/i.test(label)) return "neige";
  if (/pluie|pluv|orag|averse|bruine/i.test(label)) return "pluie";
  if (/éclairc|eclairc/i.test(label)) return "eclaircie";
  if (/soleil|ensoleill|dégagé|clair/i.test(label)) return "apresmidi";
  return "nuage";
}

/** Le risque de pluie et l'indice UV du jour, quand le service les donne (04/12/2026) ; rien sinon. Partagé avec la valise. */
export function PluieEtUv({ pluie, uv, centre = false }: { pluie: number | null; uv: number | null; centre?: boolean }) {
  if (pluie == null && uv == null) return null;
  return (
    <span className={"flex items-center gap-[10px] text-[11.5px] text-muted mt-[2px] tabular-nums " + (centre ? "justify-center flex-col gap-[2px]" : "")}>
      {pluie != null && (
        <span className="inline-flex items-center gap-[4px]" aria-label={`Risque de pluie ${pluie} %`}>
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 0118 0z" />
            <path d="M12 12v7a2 2 0 01-4 0" />
          </svg>
          {pluie} %
        </span>
      )}
      {uv != null && (
        <span className="inline-flex items-center gap-[4px]" aria-label={`Indice UV ${uv}`}>
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
          </svg>
          UV {uv}
        </span>
      )}
    </span>
  );
}

const cleLocale = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function FeuillePrevisions({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { previsionVille, geoCity, actions } = useCapsela();
  const aujourdHui = new Date();
  const jours = previsionVille ? joursPrevision(previsionVille, cleLocale(aujourdHui), HORIZON_PREVISION_JOURS + 1) : [];
  const anglais = langue() === "en";

  return (
    <BottomSheet title={`Prévisions sur ${jours.length || HORIZON_PREVISION_JOURS + 1} jours`} open={open} onClose={onClose}>
      <div className="text-[13px] text-muted -mt-[6px] mb-[10px]">{previsionVille?.city || geoCity.city}</div>
      {jours.length === 0 ? (
        <p className="text-[13px] text-muted-3 leading-[1.5] py-4">Les prévisions ne sont pas disponibles pour le moment. Réessaie dans un instant.</p>
      ) : (
        <ul className="flex flex-col">
          {jours.map((j) => {
            const [a, m, d] = j.cle.split("-").map(Number);
            const date = new Date(a, m - 1, d);
            const ecart = Math.round((date.getTime() - new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), aujourdHui.getDate()).getTime()) / 86400000);
            const nomJour = ecart === 0 ? "Aujourd'hui" : anglais ? DAYS[date.getDay()] : JOURS[date.getDay()];
            const dateCourte = anglais ? `${MONTHS[date.getMonth()]} ${date.getDate()}` : `${date.getDate()} ${MOIS[date.getMonth()]}`;
            const consultable = ecart >= 0 && ecart <= JOUR_MAX;
            const contenu = (
              <>
                <span className="text-terracotta flex-shrink-0" aria-hidden="true">
                  <IconeTuile nom={iconeDuTemps(j.label)} taille={26} />
                </span>
                <span className="w-[86px] flex-shrink-0">
                  <span className="block t-titre-ligne text-ink">{nomJour}</span>
                  <span className="block text-[12px] text-muted">{dateCourte}</span>
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] text-ink-soft truncate">{libelle(j.label)}</span>
                  <PluieEtUv pluie={j.pluie} uv={j.uv} />
                </span>
                <span className="text-right flex-shrink-0 tabular-nums">
                  <span className="block text-[15px] font-semibold text-ink">{degres(j.tempMax)}</span>
                  <span className="block text-[12px] text-muted">{degres(j.tempMin)}</span>
                </span>
              </>
            );
            return (
              <li key={j.cle} className="border-b border-border last:border-b-0">
                {consultable ? (
                  <button
                    type="button"
                    onClick={() => {
                      actions.choisirJour(ecart);
                      onClose();
                    }}
                    aria-label={`${nomJour} ${dateCourte}, ${libelle(j.label)}, de ${degres(j.tempMin)} à ${degres(j.tempMax)}. Voir la tenue de ce jour`}
                    className="w-full flex items-center gap-[14px] py-[12px] text-left cursor-pointer"
                  >
                    {contenu}
                  </button>
                ) : (
                  <div className="flex items-center gap-[14px] py-[12px]">{contenu}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {/* Les deux services qui fournissent la météo de l'app (fonction `weather`) : MET Norway pour la prévision, OpenWeather pour la
          météo du jour et en repli. */}
      <p className="text-[11px] text-muted-3 mt-[10px]">{anglais ? "Weather data: MET Norway and OpenWeather" : "Données météo : MET Norway et OpenWeather"}</p>
    </BottomSheet>
  );
}
