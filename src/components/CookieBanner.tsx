"use client";

import { setConsent } from "@/lib/consent";

/**
 * Bandeau de consentement aux mesures d'audience — affiché tant que le choix
 * n'a pas été fait, jamais ensuite (cf. lib/consent.ts).
 *
 * Refuser est aussi accessible qu'accepter, au même niveau visuel : la CNIL
 * exige que le refus soit aussi simple que l'acceptation, ce qui exclut un
 * lien discret face à un bouton plein. Non bloquant : l'app reste utilisable
 * derrière, seul le chargement de la mesure attend une réponse.
 */
export default function CookieBanner() {
  const choose = (state: "granted" | "denied") => setConsent(state);

  // UNE CARTE POSÉE AU-DESSUS DE LA PAGE (03/12/2026, demandé : « que la strate Mesure d'audience se détache visuellement davantage de
  // la page ») : le bandeau collé au bas, du même ton que les champs de l'écran, se confondait avec lui. Il devient une carte flottante,
  // décollée des bords, aux coins arrondis et portée par l'ombre des feuilles (BottomSheet) ; titre de carte et texte un cran plus grands.
  // Les deux boutons gardent la même taille : refuser reste aussi simple qu'accepter.
  return (
    <div
      role="region"
      aria-label="Mesure d'audience"
      className="absolute left-3 right-3 z-40 rounded-carte bg-card border border-border px-5 pt-[18px] pb-4 bottom-[calc(env(safe-area-inset-bottom)+12px)]"
      style={{ boxShadow: "0 -10px 30px rgba(0,0,0,.18)" }}
    >
      <div className="t-titre-carte text-ink">Mesure d&apos;audience</div>
      <div className="text-[12.5px] text-muted-3 leading-[1.5] mt-[6px]">
        Nous aimerions mesurer l&apos;usage de l&apos;application pour l&apos;améliorer. Ces statistiques sont établies par
        Google Analytics. Tu peux refuser : l&apos;application fonctionne exactement pareil.
      </div>
      <div className="flex items-center gap-[10px] mt-[16px]">
        <button
          onClick={() => choose("denied")}
          className="flex-1 h-[46px] rounded-full border border-border bg-cream text-[13px] font-semibold text-ink cursor-pointer"
        >
          Refuser
        </button>
        <button
          onClick={() => choose("granted")}
          className="flex-1 h-[46px] rounded-full bg-terracotta-deep text-[13px] font-semibold text-on-terracotta cursor-pointer"
        >
          Accepter
        </button>
      </div>
    </div>
  );
}
