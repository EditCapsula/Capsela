"use client";

import { useEffect, useState } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { CLE_DERNIERE_ASTUCE, choisirAstuce } from "@/lib/astuces";
import { langue, t } from "@/lib/langue";
import { astucesDepuis } from "@/lib/textesApp";
import { textesGardes } from "@/lib/textesAppDonnees";

/*
 * L'ÉCRAN DE CHARGEMENT DE L'APPLICATION (05/11/2026) : le monogramme qui tourne, et dessous une astuce sur une fonction de
 * Capsela (lib/astuces.ts, modifiable depuis l'Administration depuis le 03/12/2026 : textesApp.ts). Affiché avant que l'app ne soit chargée (AppLoader) puis tant que la session n'est pas lue (App).
 *
 * L'astuce est choisie APRÈS le montage : ce composant est aussi rendu dans la page statique (export Next), où un tirage au
 * hasard figerait une astuce dans le HTML et différerait du rendu côté navigateur.
 */
export default function ChargementApp() {
  const [astuce, setAstuce] = useState<string | null>(null);
  useEffect(() => {
    let precedente: number | null = null;
    try {
      const lue = Number.parseInt(localStorage.getItem(CLE_DERNIERE_ASTUCE) ?? "", 10);
      precedente = Number.isFinite(lue) ? lue : null;
    } catch {
      precedente = null;
    }
    // Les astuces modifiables depuis l'Administration (03/12/2026), gardées au dernier lancement ; sinon celles du code.
    const astuces = astucesDepuis(textesGardes());
    const i = choisirAstuce(precedente, Math.random(), astuces.length);
    try {
      localStorage.setItem(CLE_DERNIERE_ASTUCE, String(i));
    } catch {
      // Stockage indisponible : l'astuce s'affiche quand même.
    }
    const a = astuces[i];
    // Lu sur l'appareil après le montage : il n'existe pas pendant le rendu statique.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAstuce(langue() === "en" && a.en ? a.en : t(a.fr));
  }, []);

  return (
    <div className="relative w-full max-w-[480px] mx-auto h-dvh flex flex-col items-center justify-center bg-cream px-8">
      <LoadingSpinner size={76} />
      {/* Hauteur réservée : le monogramme ne bouge pas quand l'astuce apparaît. */}
      <div className="mt-8 min-h-[92px] max-w-[320px] text-center" aria-live="polite">
        {astuce && (
          <div className="motion-safe:animate-[capsule-apparition_320ms_ease-out_both]">
            <div className="t-surtitre text-terracotta">{t("Le savais-tu ?")}</div>
            <p className="mt-[8px] text-[14px] leading-[1.5] text-muted-3">{astuce}</p>
          </div>
        )}
      </div>
    </div>
  );
}
