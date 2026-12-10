"use client";

import { useEffect, useMemo, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { FlatLayCapsela } from "@/components/FlatLayCapsela";
import { useAuth } from "@/lib/auth";
import { representativeWeatherFor } from "@/lib/capsule";
import { isCatalogId } from "@/lib/catalog";
import { colorimetrieMoteur } from "@/lib/colorimetrieMoteur";
import { CATS } from "@/lib/data";
import { MOMENTS_FETES, composerTenuesDeFete, momentsAVenir, estPieceDeFete, piecesDeFeteDuStyle, poolDesFetes, type CleMomentFete, type TenueDeFete } from "@/lib/coinDesFetes";
import { t } from "@/lib/langue";
import { clePieces } from "@/lib/outfitFeedback";
import { paletteHexes } from "@/lib/profile";
import { poolDePlanification } from "@/lib/selectors";
import { useCapsela } from "@/lib/store";
import type { CategoryKey, Item } from "@/lib/types";

/*
 * LE COIN DES FÊTES (10/12/2026, coinDesFetes.ts) : le réveillon de Noël et le Nouvel An, trois tenues chacun, composées par le moteur
 * dans le dressing, la capsule et les pièces de fête du style. Ouvert depuis la carte de l'Accueil (1er décembre – 1er janvier).
 *
 * La météo : celle d'une soirée d'hiver type (representativeWeatherFor("Hiver")) — les deux soirées sont à plus de huit jours pour la
 * plupart des visites, hors de la prévision ; la couche pour sortir reste, comme partout, la pièce « Pour l'extérieur » de la tenue.
 *
 * Les tenues sont tirées au hasard : gardées ici tant que le dressing, la capsule et le profil ne changent pas, pour qu'un retour
 * depuis une tenue ouverte retrouve les mêmes.
 *
 * Calculées APRÈS le premier affichage (10/12/2026, mesuré en rendu : environ 3 s de moteur, pendant lesquelles le toucher sur la carte
 * de l'accueil semblait sans effet) : l'écran s'ouvre tout de suite, avec la place des tenues, puis elles arrivent.
 */
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];
let memoire: { cle: string; tenues: Record<CleMomentFete, TenueDeFete[]> } | null = null;

export default function FetesScreen() {
  const { state, defaultCapsule, vestiairePool, actions } = useCapsela();
  const { profile } = useAuth();
  const meteo = useMemo(() => representativeWeatherFor("Hiver"), []);
  const genre = profile.gender === "femme" || profile.gender === "homme" ? profile.gender : null;

  const pool = useMemo(() => {
    const base = poolDePlanification({ items: state.items, capsule: defaultCapsule, occasion: "soiree", dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel" });
    return poolDesFetes(base, piecesDeFeteDuStyle(vestiairePool, genre, profile.styles ?? []));
  }, [state.items, defaultCapsule, vestiairePool, meteo, genre, profile.styles]);

  const cle = [clePieces(pool.map((p) => p.id)).join(","), genre, profile.morphology, (profile.styles ?? []).join("|")].join("#");
  const [tenues, setTenues] = useState<Record<CleMomentFete, TenueDeFete[]> | null>(memoire?.cle === cle ? memoire.tenues : null);
  useEffect(() => {
    // Déjà calculées pour ce dressing et ce profil : l'état initial les porte.
    if (memoire?.cle === cle) return;
    // Laisser l'écran se peindre avant de lancer le moteur.
    const minuteur = window.setTimeout(() => {
    const parMoment = {} as Record<CleMomentFete, TenueDeFete[]>;
    for (const moment of MOMENTS_FETES) {
      parMoment[moment.cle] = composerTenuesDeFete({
        pool,
        meteo,
        moment,
        preferredHexes: paletteHexes(profile),
        gender: genre,
        // La morphologie DÉCLARÉE entre dans le tri pour une femme seulement (arbitrage du 10/12/2026).
        morphology: genre === "femme" ? profile.morphology : null,
        colorimetrie: colorimetrieMoteur(profile.colorimetrie),
        coupesPreferees: profile.preferencesSilhouette?.coupes ?? null,
      });
    }
    memoire = { cle, tenues: parMoment };
    setTenues(parMoment);
    }, 60);
    return () => window.clearTimeout(minuteur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  const resoudre = (ids: number[]): Item[] => ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
  // Les moments encore à venir aujourd'hui (le réveillon n'est plus proposé après Noël).
  const moments = momentsAVenir(new Date());
  const aucune = tenues !== null && moments.every((m) => !tenues[m.cle]?.length);

  return (
    <div className="scrollarea absolute inset-0 overflow-y-auto px-6 pt-[6px] pb-safe-nav">
      <AppHeader onBack={actions.goHome} backLabel={t("Revenir à l'accueil")} titre={<>{t("Le coin des")} <span className="italic">{t("fêtes")}</span></>} />
      <div className="t-chapeau text-muted-3">{t("Des tenues pour les fêtes de fin d'année, composées pour ton style avec ton dressing et ta capsule.")}</div>

      {aucune && (
        <div className="mt-6 text-[14px] text-muted leading-[1.5]">
          {t("Pas encore de tenue de fête à te proposer : ajoute à ton dressing des pièces habillées, une robe, une chemise ou des chaussures de soirée.")}
        </div>
      )}

      {moments.map((moment) => {
        const liste = tenues?.[moment.cle] ?? [];
        if (tenues && !liste.length) return null;
        return (
          <section key={moment.cle} className="mt-7" aria-label={`${t(moment.titre)} ${t(moment.titreItalique)}`}>
            <div className="t-surtitre text-muted">
              <span className="font-serif italic text-terracotta" aria-hidden="true">✦</span> {t(moment.quand)}
            </div>
            <h2 className="t-titre-section text-ink mt-2">
              {t(moment.titre)} <span className="italic text-terracotta">{t(moment.titreItalique)}</span>
            </h2>
            <div className="t-chapeau text-muted-3 mt-1">{t(moment.phrase)}</div>
            <div className="scrollarea flex items-start gap-[12px] overflow-x-auto -mx-6 px-6 mt-4 pb-1" style={{ overscrollBehaviorX: "contain" }} aria-busy={tenues === null}>
              {/* Pendant le calcul : la place des tenues, sans rien inventer. */}
              {tenues === null &&
                [0, 1].map((i) => (
                  <div key={i} className="flex-shrink-0 w-[62%] motion-safe:animate-pulse" aria-hidden="true">
                    <div style={{ aspectRatio: "4 / 5", borderRadius: 18, background: "var(--color-photo-bg)" }} />
                  </div>
                ))}
              {liste.map((tenue, i) => {
                const pieces = resoudre(tenue.ids);
                // Une pièce de fête du catalogue que l'utilisatrice n'a pas : la tenue la signale, sans rien inventer.
                const decouverte = pieces.some((p) => isCatalogId(p.id) && estPieceDeFete(p) && !state.items.some((x) => x.id === p.id));
                return (
                  <button
                    key={clePieces(tenue.ids).join(",")}
                    onClick={() => actions.consulterTenue(tenue.ids, "soiree", null)}
                    aria-label={t("Voir la tenue {n}", { n: String(i + 1) })}
                    className="block flex-shrink-0 w-[62%] text-left cursor-pointer active:opacity-80"
                  >
                    <div className="relative overflow-hidden" style={{ aspectRatio: "4 / 5", borderRadius: 18, background: "var(--color-photo-bg)" }}>
                      <FlatLayCapsela items={pieces} context="look-detail" layoutSeed={clePieces(tenue.ids).join(",")} />
                    </div>
                    <div className="t-titre-vignette text-ink mt-[8px] px-[2px]">{t("Tenue {n}", { n: String(i + 1) })}</div>
                    <div className="text-[12px] px-[2px]" style={{ color: "var(--color-muted-3)", lineHeight: 1.35 }}>
                      {decouverte ? t("Avec une pièce de fête à découvrir") : t("{n} pièces", { n: String(pieces.length) })}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
