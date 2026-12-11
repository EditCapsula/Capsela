"use client";

import { useEffect, useMemo, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { FlatLayCapsela } from "@/components/FlatLayCapsela";
import { Puces } from "@/components/DressingUI";
import MentionPartenaire, { REL_PARTENAIRE } from "@/components/MentionPartenaire";
import { useAuth } from "@/lib/auth";
import { representativeWeatherFor } from "@/lib/capsule";
import { ecrireChoixFetes, lireChoixFetes, type ChoixFetes } from "@/lib/choixFetes";
import { colorimetrieMoteur } from "@/lib/colorimetrieMoteur";
import { CATS } from "@/lib/data";
import {
  AMBIANCES_FETES,
  ambiancePossible,
  CHOIX_PULL_NOEL,
  OCCASIONS_FETES,
  composerTenuesDeFete,
  jourDeLOccasion,
  piecesDeFete,
  poolDeFete,
  type ChoixPullNoel,
  type CleAmbiance,
  type CleOccasionFete,
  type TenueDeFete,
} from "@/lib/editionFetes";
import { nomAffiche, t } from "@/lib/langue";
import { clePieces } from "@/lib/outfitFeedback";
import { paletteHexes } from "@/lib/profile";
import { lienAffiliationValide } from "@/lib/remplacementPiece";
import { poolDePlanification } from "@/lib/selectors";
import { useCapsela } from "@/lib/store";
import type { CategoryKey, Item } from "@/lib/types";

/*
 * « LES FÊTES, À TON IMAGE » (10/12/2026, brief de la propriétaire ; editionFetes.ts, docs/edition-fetes.md). La landing de l'édition,
 * dans l'ordre du brief : le hero éditorial, l'occasion, l'ambiance, la question du pull de Noël, puis trois looks composés par le moteur
 * avec le détail de leurs pièces (du dressing, ou suggestion avec son lien d'achat quand il existe), et l'accès à la tenue pour
 * l'enregistrer. L'ambiance et le pull de Noël sont FACULTATIFS : les looks s'affichent dès l'ouverture, sans questionnaire.
 *
 * La météo : celle d'une journée d'hiver type (representativeWeatherFor), les fêtes étant presque toujours hors de la prévision.
 * Calculées après le premier affichage (le moteur prend une à deux secondes) et gardées pour chaque combinaison tant que le dressing et
 * le profil ne changent pas.
 */
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];
const memoire = new Map<string, TenueDeFete[]>();

export default function FetesScreen() {
  const { state, defaultCapsule, vestiairePool, actions } = useCapsela();
  const { profile, userId } = useAuth();
  const meteo = useMemo(() => representativeWeatherFor("Hiver"), []);
  const genre = profile.gender === "femme" || profile.gender === "homme" ? profile.gender : null;

  // Les choix de l'utilisatrice, gardés sur l'appareil (choixFetes.ts) : elle les retrouve en revenant.
  const [choix, setChoix] = useState<ChoixFetes>(() => lireChoixFetes(userId));
  const occasion = OCCASIONS_FETES.find((o) => o.cle === choix.occasion) ?? OCCASIONS_FETES[0];
  const choisir = (c: Partial<ChoixFetes>) => {
    const suivant = { ...choix, ...c };
    setChoix(suivant);
    ecrireChoixFetes(userId, suivant);
  };

  const pool = useMemo(() => {
    const base = poolDePlanification({ items: state.items, capsule: defaultCapsule, occasion: occasion.occasion, dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel" });
    return poolDeFete(base, piecesDeFete(vestiairePool, genre, profile.styles ?? [], choix.pull), choix.pull);
  }, [state.items, defaultCapsule, vestiairePool, meteo, genre, profile.styles, occasion.occasion, choix.pull]);

  // L'ambiance retenue pour composer : « Esprit de Noël » ne vaut que pour Noël (ambiancePossible) ; gardée sur l'appareil, elle revient
  // si l'on repasse au repas de Noël ou au brunch.
  const ambiance = choix.ambiance && ambiancePossible(choix.ambiance, occasion.cle) ? choix.ambiance : null;
  const cle = [clePieces(pool.map((p) => p.id)).join(","), genre, profile.morphology, occasion.cle, ambiance, choix.pull].join("#");
  const [tenues, setTenues] = useState<{ cle: string; liste: TenueDeFete[] } | null>(() => (memoire.has(cle) ? { cle, liste: memoire.get(cle)! } : null));
  useEffect(() => {
    // Laisser l'écran se peindre avant de lancer le moteur (ou de rendre ce qui est déjà calculé pour cette combinaison).
    const minuteur = window.setTimeout(() => {
      const liste =
        memoire.get(cle) ??
        composerTenuesDeFete({
          pool,
          meteo,
          occasion,
          ambiance,
          pull: choix.pull,
          preferredHexes: paletteHexes(profile),
          gender: genre,
          // La morphologie DÉCLARÉE entre dans la note pour une femme seulement (arbitrage du 10/12/2026).
          morphology: genre === "femme" ? profile.morphology : null,
          colorimetrie: colorimetrieMoteur(profile.colorimetrie),
          coupesPreferees: profile.preferencesSilhouette?.coupes ?? null,
        });
      memoire.set(cle, liste);
      setTenues({ cle, liste });
    }, memoire.has(cle) ? 0 : 60);
    return () => window.clearTimeout(minuteur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  const enCours = tenues?.cle !== cle;
  const liste = !tenues || enCours ? [] : tenues.liste;
  const resoudre = (ids: number[]): Item[] => ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
  const duDressing = (p: Item) => state.items.some((x) => x.id === p.id);
  const sansStyle = !(profile.styles ?? []).length;

  return (
    <div className="scrollarea absolute inset-0 overflow-y-auto pb-safe-nav">
      <div className="px-6 pt-[6px]">
        <AppHeader onBack={actions.goHome} backLabel={t("Revenir à l'accueil")} titre={<>{t("Édition")} <span className="italic">{t("fêtes")}</span></>} />
      </div>

      {/* 1. LE HERO ÉDITORIAL : la photo d'ambiance (docs/edition-fetes.md), la signature et l'accroche du brief. */}
      <div className="px-6">
        <div className="relative overflow-hidden rounded-hero" style={{ aspectRatio: "4 / 3" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- export statique (CLAUDE.md : images en <img>) */}
          <img src="/images/fetes/hero-fetes.webp" alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(48,37,32,0) 35%, rgba(48,37,32,.78))" }} />
          <div className="absolute left-0 right-0 bottom-0 p-5">
            <h1 className="font-serif text-[26px] leading-[1.1] text-cream">
              {t("Les fêtes,")} <span className="italic">{t("à ton image.")}</span>
            </h1>
            <p className="text-[13px] leading-[1.45] mt-2" style={{ color: "rgba(251,246,238,.9)" }}>
              {t("Du chic tout en douceur à l'esprit de Noël assumé, découvre les tenues qui te ressemblent.")}
            </p>
          </div>
        </div>
      </div>

      {/* 2. L'OCCASION */}
      <section className="mt-6 px-6" aria-label={t("L'occasion")}>
        <div className="t-surtitre text-muted">{t("L'occasion")}</div>
        <Puces
          ariaLabel={t("L'occasion")}
          puces={OCCASIONS_FETES.map((o) => ({ id: o.cle as CleOccasionFete, libelle: `${t(o.titre)} ${t(o.titreItalique)}` }))}
          actif={occasion.cle}
          onChange={(c) => choisir({ occasion: c })}
        />
        <p className="t-chapeau text-muted-3 -mt-1">{t(occasion.phrase)}</p>
      </section>

      {/* 3. L'AMBIANCE — facultative, sans hiérarchie : toucher l'ambiance choisie la retire. */}
      <section className="mt-6 px-6" aria-label={t("L'ambiance")}>
        <div className="t-surtitre text-muted">
          {t("L'ambiance")} · {t("facultatif")}
        </div>
        <div role="group" aria-label={t("L'ambiance")} className="grid grid-cols-3 gap-2 mt-3 items-stretch">
          {AMBIANCES_FETES.map((a) => {
            const possible = ambiancePossible(a.cle as CleAmbiance, occasion.cle);
            const on = possible && ambiance === a.cle;
            return (
              <button
                key={a.cle}
                type="button"
                aria-pressed={on}
                aria-disabled={!possible}
                disabled={!possible}
                title={possible ? undefined : t("Pour le repas de Noël et le brunch")}
                onClick={() => choisir({ ambiance: on ? null : (a.cle as CleAmbiance) })}
                // Alignées (10/12/2026, demandé : « aligne tous les éléments ») : le titre de chaque carte en haut, à la même hauteur, quelle
                // que soit la longueur du texte.
                className={"flex flex-col justify-start text-left rounded-[16px] border px-3 py-[10px] cursor-pointer " + (on ? "border-terracotta-deep bg-terracotta-deep text-on-terracotta" : "border-border bg-card text-ink") + (possible ? "" : " opacity-40 cursor-not-allowed")}
              >
                <span className="block t-titre-vignette">{t(a.titre)}</span>
                <span className="block text-[11.5px] leading-[1.35] mt-1" style={{ color: on ? "rgba(253,245,241,.85)" : "var(--color-muted)" }}>
                  {t(a.phrase)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. LE PULL DE NOËL — facultatif : sans réponse, les looks s'affichent quand même. */}
      <section className="mt-6 px-6" aria-label={t("Envie d'un pull de Noël ?")}>
        <div className="t-titre-ligne text-ink">{t("Envie d'un pull de Noël ?")}</div>
        {/* Les trois réponses sur une ligne, de même largeur (10/12/2026, « aligne tous les éléments ») : plus de réponse seule en dessous. */}
        <div role="radiogroup" aria-label={t("Envie d'un pull de Noël ?")} className="grid grid-cols-3 gap-2 mt-3">
          {CHOIX_PULL_NOEL.map((c) => {
            const on = choix.pull === c.cle;
            return (
              <button
                key={c.cle}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choisir({ pull: on ? null : (c.cle as ChoixPullNoel) })}
                className={"min-h-[44px] px-2 py-[6px] rounded-[14px] border text-[12px] leading-[1.25] font-medium text-center cursor-pointer " + (on ? "bg-terracotta-deep border-terracotta-deep text-on-terracotta" : "bg-card border-border text-ink")}
              >
                {t(c.libelle)}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5 à 9. LES LOOKS, le détail de leurs pièces, les suggestions d'achat, l'enregistrement (par la tenue). */}
      <section className="mt-7" aria-label={t("Tes looks de fêtes")} aria-busy={enCours}>
        <div className="px-6">
          <h2 className="t-titre-section text-ink">
            {t("Tes looks")} <span className="italic text-terracotta">{t("pour les fêtes")}</span>
          </h2>
        </div>

        {sansStyle && <p className="px-6 mt-2 text-[14px] text-muted leading-[1.5]">{t("Choisis ton style dans ton profil : les pièces de fête sont sélectionnées pour lui.")}</p>}
        {!enCours && !liste.length && (
          <p className="px-6 mt-2 text-[14px] text-muted leading-[1.5]">
            {t("Pas encore de look complet pour cette occasion : ajoute à ton dressing une pièce habillée, une robe, une chemise ou des chaussures de soirée, ou essaie une autre ambiance.")}
          </p>
        )}

        <div className="scrollarea flex items-start gap-[12px] overflow-x-auto px-6 mt-4 pb-2" style={{ overscrollBehaviorX: "contain" }}>
          {enCours &&
            [0, 1].map((i) => (
              <div key={i} className="flex-shrink-0 w-[78%] motion-safe:animate-pulse" aria-hidden="true">
                <div style={{ aspectRatio: "4 / 5", borderRadius: 18, background: "var(--color-photo-bg)" }} />
              </div>
            ))}
          {liste.map((tenue, i) => {
            const pieces = resoudre(tenue.ids);
            const clef = clePieces(tenue.ids).join(",");
            return (
              <article key={clef} className="flex-shrink-0 w-[78%] rounded-[20px] bg-card border border-border overflow-hidden">
                <div className="relative" style={{ aspectRatio: "4 / 5", background: "var(--color-photo-bg)" }}>
                  <FlatLayCapsela items={pieces} context="look-detail" layoutSeed={clef} />
                </div>
                <div className="p-4">
                  <div className="t-titre-carte text-ink">{t("Look {n}", { n: String(i + 1) })}</div>
                  <ul className="mt-2 flex flex-col gap-[6px]">
                    {pieces.map((p) => {
                      const lien = duDressing(p) ? null : lienAffiliationValide(p.affLink);
                      return (
                        <li key={p.id} className="flex items-baseline justify-between gap-3 text-[12.5px] leading-[1.35]">
                          <span className="min-w-0 text-ink">{nomAffiche(p)}</span>
                          {duDressing(p) ? (
                            <span className="flex-shrink-0 text-[11px] font-semibold text-terracotta">{t("Dans ton dressing")}</span>
                          ) : lien ? (
                            <a href={lien} target="_blank" rel={REL_PARTENAIRE} className="flex-shrink-0 text-[11px] font-semibold text-terracotta underline underline-offset-2">
                              {t("Acheter")}
                            </a>
                          ) : (
                            <span className="flex-shrink-0 text-[11px] text-muted">{t("Suggestion")}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {pieces.some((p) => !duDressing(p) && lienAffiliationValide(p.affLink)) && <MentionPartenaire className="mt-2" />}
                  <button
                    type="button"
                    // La tenue s'ouvre avec son évènement (10/12/2026) : sa date, « Planifier cette tenue », pas de manteau.
                    onClick={() => actions.consulterTenue(tenue.ids, occasion.occasion, null, { libelle: t(occasion.titre), italique: t(occasion.titreItalique), jour: jourDeLOccasion(occasion, new Date()) })}
                    className="mt-3 w-full h-[44px] rounded-full border border-terracotta text-terracotta t-bouton cursor-pointer"
                  >
                    {t("Voir la tenue")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
