"use client";

import { useEffect, useMemo, useState } from "react";
import { t } from "@/lib/langue";
import { useCapsela } from "@/lib/store";
import { looksAccueil } from "@/lib/looksAccueil";
import Button from "@/components/Button";
import LogoCapsela from "@/components/LogoCapsela";
import { FlatLayCapsela } from "@/components/FlatLayCapsela";

/** Le temps passé sur chaque look avant le suivant. */
const DUREE_LOOK_MS = 4200;

/**
 * UN ACCUEIL QUI MONTRE CE QUE FAIT CAPSELA (07/12/2026, demandé : « rendre plus attrayant et dynamique cette première étape »).
 * En haut, des looks du moteur s'enchaînent (looksAccueil.ts) : les pièces se posent l'une après l'autre, la légende dit la météo et
 * l'occasion pour lesquelles le moteur les a composés. Puis le logo, la promesse et les boutons apparaissent en fondu.
 *
 * Sans look illustré (mode démo, catalogue pas encore chargé ou injoignable), l'écran est celui d'avant, centré, en texte seul : la
 * zone des looks n'apparaît qu'une fois la première planche prête. Si le téléphone demande moins d'animations, le premier look reste
 * affiché, immobile, et rien n'entre en fondu.
 */
export default function WelcomeScreen() {
  const { actions, vestiairePool } = useCapsela();
  const looks = useMemo(() => looksAccueil(vestiairePool, t), [vestiairePool]);
  const [prets, setPrets] = useState<ReadonlySet<string>>(new Set());
  const [actif, setActif] = useState(0);
  const [mouvementReduit, setMouvementReduit] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const suivre = () => setMouvementReduit(mq.matches);
    suivre();
    mq.addEventListener("change", suivre);
    return () => mq.removeEventListener("change", suivre);
  }, []);

  // Seuls les looks dont toutes les images sont chargées entrent dans la ronde.
  const ronde = useMemo(() => looks.filter((l) => prets.has(l.cle)), [looks, prets]);
  const avecLooks = ronde.length > 0;
  const lookActif = ronde.length ? ronde[actif % ronde.length] : null;

  useEffect(() => {
    if (mouvementReduit || ronde.length < 2) return;
    const id = window.setInterval(() => setActif((i) => i + 1), DUREE_LOOK_MS);
    return () => window.clearInterval(id);
  }, [mouvementReduit, ronde.length]);

  return (
    <div className="absolute inset-0 flex flex-col bg-ink overflow-hidden">
      {/* Les looks, montés dès que le catalogue est là (les images se chargent), affichés quand la première planche est prête. */}
      {looks.length > 0 && (
        <div
          className="relative mx-5 mt-[max(env(safe-area-inset-top),20px)] rounded-[28px] bg-cream overflow-hidden transition-[flex-grow,opacity] duration-700 ease-out motion-reduce:transition-none"
          style={{ flexGrow: avecLooks ? 1 : 0, flexBasis: 0, minHeight: 0, opacity: avecLooks ? 1 : 0 }}
          aria-hidden="true"
        >
          {looks.map((l) => {
            const visible = lookActif?.cle === l.cle;
            return (
              <div
                key={l.cle}
                className={`absolute inset-x-0 top-0 bottom-9 transition-opacity duration-700 ease-out motion-reduce:transition-none accueil-planche${visible && !mouvementReduit ? " accueil-planche-active" : ""}`}
                style={{ opacity: visible ? 1 : 0 }}
              >
                <FlatLayCapsela
                  items={l.pieces}
                  layoutSeed={l.cle}
                  context="hero-home"
                  attendre={!prets.has(l.cle)}
                  onPret={() => setPrets((s) => (s.has(l.cle) ? s : new Set(s).add(l.cle)))}
                />
              </div>
            );
          })}
          {lookActif && (
            <div
              key={lookActif.cle}
              className="absolute inset-x-0 bottom-3 text-center text-[11px] tracking-[0.14em] uppercase text-muted motion-safe:animate-[capsule-apparition_.6s_ease-out_.5s_both]"
            >
              {lookActif.legende}
            </div>
          )}
        </div>
      )}
      <div
        className={`flex flex-col items-center text-center px-[34px] ${avecLooks ? "pt-7 pb-2" : "flex-1 justify-center"}`}
      >
        {/* Le logo Capsela, en clair sur le fond sombre (LogoCapsela). */}
        <div className="motion-safe:animate-[capsule-apparition_.7s_ease-out_both]">
          <LogoCapsela taille={avecLooks ? "md" : "lg"} claire />
        </div>
        <div
          className={`font-serif italic text-cream-dark-soft leading-[1.35] motion-safe:animate-[capsule-apparition_.7s_ease-out_.15s_both] ${avecLooks ? "text-[19px] mt-3" : "text-[21px] mt-5"}`}
        >
          {t("La bonne tenue,")}
          <br />
          {t("au bon moment")}
        </div>
        <div className="text-[13px] text-muted mt-3 leading-[1.55] max-w-[280px] motion-safe:animate-[capsule-apparition_.7s_ease-out_.3s_both]">
          {t("Des idées de tenues adaptées à ton style, à la météo et à tes occasions — pensées à partir de ta capsule et de ton dressing.")}
        </div>
      </div>
      <div className="px-7 pt-5 pb-10 flex flex-col gap-3 motion-safe:animate-[capsule-apparition_.7s_ease-out_.45s_both]">
        <Button variante="principal" pleine={false}
          onClick={actions.startOnb}
        >
          {t("Commencer")}
        </Button>
        {/* UN VRAI BOUTON SECONDAIRE (03/12/2026, demandé : « le même principe que Jow, avec un CTA secondaire J'ai déjà un compte
            Capsela ») : le lien discret sous « Commencer » devient un bouton de même taille, en filet clair sur le fond sombre — un seul
            bouton plein dans le groupe. */}
        <Button variante="secondaire" pleine={false} className="!border-cream/40 !text-cream" onClick={actions.goLogin}>
          {t("J'ai déjà un compte Capsela")}
        </Button>
      </div>
    </div>
  );
}
