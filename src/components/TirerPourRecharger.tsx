"use client";

import { useEffect, useRef, useState } from "react";
import { SEUIL_TIRAGE, hauteurTiree, tirageSuffisant } from "@/lib/tirerPourRecharger";

/**
 * LE GESTE « TIRER POUR RECHARGER » (05/12/2026, lib/tirerPourRecharger.ts). Posé sur la zone qui défile d'un écran : quand elle est
 * tout en haut, le doigt qui descend fait apparaître une flèche circulaire qui tourne avec le geste ; relâchée au-delà du seuil, elle
 * tourne le temps du rechargement (au moins un instant, pour qu'on voie que quelque chose s'est passé). Au toucher seulement : sur
 * ordinateur, l'écran garde ses autres moyens de se mettre à jour.
 */
export function useTirerPourRecharger(recharger: () => Promise<unknown>) {
  const zone = useRef<HTMLDivElement | null>(null);
  const action = useRef(recharger);
  useEffect(() => {
    action.current = recharger;
  }, [recharger]);
  const [hauteur, setHauteur] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const occupe = useRef(false);

  useEffect(() => {
    const el = zone.current;
    if (!el) return;
    let depart: number | null = null;
    let h = 0;
    const debut = (e: TouchEvent) => {
      depart = el.scrollTop <= 0 && !occupe.current ? e.touches[0].clientY : null;
      h = 0;
    };
    const mouvement = (e: TouchEvent) => {
      if (depart == null) return;
      h = hauteurTiree(e.touches[0].clientY - depart);
      setHauteur(h);
      // Le geste tire l'indicateur, pas la page : sans cela, le navigateur rebondit ou recharge toute l'app.
      if (h > 0 && e.cancelable) e.preventDefault();
    };
    const fin = async () => {
      if (depart == null) return;
      depart = null;
      if (!tirageSuffisant(h)) return setHauteur(0);
      occupe.current = true;
      setEnCours(true);
      setHauteur(SEUIL_TIRAGE);
      try {
        await Promise.all([action.current(), new Promise((r) => setTimeout(r, 700))]);
      } finally {
        occupe.current = false;
        setEnCours(false);
        setHauteur(0);
      }
    };
    el.addEventListener("touchstart", debut, { passive: true });
    el.addEventListener("touchmove", mouvement, { passive: false });
    el.addEventListener("touchend", fin);
    el.addEventListener("touchcancel", fin);
    return () => {
      el.removeEventListener("touchstart", debut);
      el.removeEventListener("touchmove", mouvement);
      el.removeEventListener("touchend", fin);
      el.removeEventListener("touchcancel", fin);
    };
  }, []);

  const indicateur = (
    <div
      aria-hidden={!enCours}
      className="flex items-end justify-center overflow-hidden text-terracotta"
      style={{ height: hauteur, transition: depuisLeDoigt(hauteur, enCours) ? "none" : "height .25s ease" }}
    >
      <span
        className="mb-[10px] w-[34px] h-[34px] rounded-full bg-card border border-border flex items-center justify-center"
        style={{ opacity: Math.min(1, hauteur / SEUIL_TIRAGE) }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          className={enCours ? "motion-safe:animate-spin" : undefined}
          style={enCours ? undefined : { transform: `rotate(${Math.round((hauteur / SEUIL_TIRAGE) * 270)}deg)` }}
        >
          <path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5v3.5h-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {enCours && <span className="sr-only" role="status">Actualisation…</span>}
    </div>
  );
  return { zone, indicateur, enCours };
}

/** Pendant le geste, l'indicateur suit le doigt sans délai ; au relâché, il se replie en douceur. */
const depuisLeDoigt = (hauteur: number, enCours: boolean) => hauteur > 0 && !enCours;
