"use client";

import { t } from "@/lib/langue";
import { CRITERES_MOT_DE_PASSE, LONGUEUR_MIN_MOT_DE_PASSE } from "@/lib/motDePasse";

/**
 * LES CRITÈRES DU MOT DE PASSE, COCHÉS PENDANT LA SAISIE (07/12/2026, demandé : « un mot de passe plus sécurisé », sur le modèle d'une
 * liste qui se coche au fil de la frappe). Une ligne par critère de motDePasse.ts — la liste affichée EST la règle vérifiée.
 *
 * Trois états : champ vide, tout est neutre (rien n'est encore « faux ») ; puis chaque critère passe au vert quand il est respecté, en
 * rouille tant qu'il ne l'est pas. Jamais la couleur seule : l'icône change aussi (coche ou croix), et le lecteur d'écran lit
 * « respecté » ou « manquant ».
 */
export default function ExigencesMotDePasse({ motDePasse, id }: { motDePasse: string; id?: string }) {
  const saisi = motDePasse.length > 0;
  return (
    <ul id={id} className="flex flex-col gap-[7px] mt-[2px] px-[4px]" aria-live="polite">
      {CRITERES_MOT_DE_PASSE.map((c) => {
        const ok = c.respecte(motDePasse);
        const couleur = !saisi ? "text-muted" : ok ? "text-success" : "text-rust";
        return (
          <li key={c.cle} className={`flex items-center gap-[10px] text-[12.5px] leading-[1.3] ${couleur}`}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              {saisi && ok ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M7 7l10 10M17 7L7 17" />}
            </svg>
            <span>
              {t(c.libelle, { n: LONGUEUR_MIN_MOT_DE_PASSE })}
              <span className="sr-only"> : {saisi && ok ? t("respecté") : t("manquant")}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
