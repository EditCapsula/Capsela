"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Marges } from "@/lib/catalogMarges";
import { COURBE, DUREE, mouvementReduit, opaciteSortante, ordreDePose } from "@/lib/mouvement";

/**
 * LES PIÈCES DE LA PLANCHE QUI BOUGENT (23/12/2026, lib/mouvement.ts) : la pièce qui suit le doigt, celle qui sort quand la suivante entre,
 * et la tenue qui se pose pièce après pièce.
 *
 * La planche reste celle de FlatLayCapsela, et React son seul maître : une pièce remplacée est démontée comme avant. Pour la voir partir,
 * on en garde une COPIE, prise juste avant le changement (`annoncer`), dans un calque vide que React ne remplit pas. Les pièces qui
 * arrivent sont les vraies. Seules les propriétés `translate`, `rotate`, `scale` et `opacity` bougent : le placement de la planche est
 * dans `transform`, qu'on ne touche pas.
 */
export type Mouvement =
  /** Les pièces de `sortantes` partent d'un côté, celles que `entrante` reconnaît arrivent de l'autre. */
  | { type: "glisse"; sens: 1 | -1; decalage: number; sortantes: readonly number[]; entrante: (id: number) => boolean }
  /** « Autre tenue » : les pièces nouvelles se posent l'une après l'autre. */
  | { type: "cascade" };

/** De quoi dessiner la pièce suivante pendant le geste : son image, sa forme et ses marges (formeAffichee, FlatLayCapsela). */
export interface PieceVoisine {
  id: number;
  url: string;
  ratio: number;
  marges: Marges | null;
}

/** Au-delà, l'annonce ne vaut plus : le changement annoncé n'a pas eu lieu (la même tenue est revenue). */
const VALIDITE_MS = 1500;

/** Les pièces affichées sur la planche, par identifiant (`data-piece`, posé par FlatLayCapsela). */
function piecesPosees(cadre: HTMLElement | null): Map<number, HTMLElement> {
  const m = new Map<number, HTMLElement>();
  cadre?.querySelectorAll<HTMLElement>("[data-piece]").forEach((el) => m.set(Number(el.dataset.piece), el));
  return m;
}
/** Le chemin d'une pièce pour sortir : un peu plus d'une demi-planche. */
const course = (cadre: HTMLElement | null): number => (cadre?.clientWidth ?? 0) * 0.55;
const penche = (dx: number) => `${(dx * 0.03).toFixed(2)}deg`;

/** `planche` : le cadre qui contient FlatLayCapsela ; `calque` : un élément vide, posé dans ce cadre, pour les pièces qui sortent. */
export function useMouvementPlanche(cleTenue: string, planche: RefObject<HTMLDivElement | null>, calque: RefObject<HTMLDivElement | null>) {
  const annonce = useRef<{ m: Mouvement; avant: Map<number, HTMLElement>; quand: number } | null>(null);

  /** À appeler juste AVANT de changer l'état : garde une copie des pièces affichées, là où elles sont. */
  const annoncer = (m: Mouvement) => {
    annonce.current = null;
    if (mouvementReduit()) return;
    calque.current?.replaceChildren();
    const avant = new Map<number, HTMLElement>();
    for (const [id, el] of piecesPosees(planche.current)) {
      const copie = el.cloneNode(true) as HTMLElement;
      const s = getComputedStyle(el);
      Object.assign(copie.style, { translate: s.translate, rotate: s.rotate, scale: s.scale, opacity: s.opacity, transition: "none" });
      copie.removeAttribute("role");
      copie.removeAttribute("tabindex");
      copie.removeAttribute("aria-label");
      copie.removeAttribute("data-piece");
      avant.set(id, copie);
    }
    annonce.current = { m, avant, quand: performance.now() };
  };

  useLayoutEffect(() => {
    const a = annonce.current;
    annonce.current = null;
    const zone = calque.current;
    const cadre = planche.current;
    if (!a || !zone || !cadre || performance.now() - a.quand > VALIDITE_MS) return;
    const apres = piecesPosees(cadre);
    // Le calque des copies prend la boîte exacte de la planche : leurs places, en pourcentages, y restent justes.
    const boite = [...apres.values()][0]?.parentElement;
    if (!boite) return;
    caler(zone, boite, cadre);

    const w = course(cadre);
    const { m } = a;
    for (const [id, copie] of a.avant) {
      if (apres.has(id)) continue;
      zone.append(copie);
      const depart = { translate: copie.style.translate, rotate: copie.style.rotate, opacity: copie.style.opacity };
      const glisse = m.type === "glisse" && m.sortantes.includes(id);
      const anim = copie.animate(
        glisse
          ? [depart, { translate: `${-m.sens * w}px 0px`, rotate: penche(-m.sens * w), opacity: 0 }]
          : [depart, { translate: "0px 8px", opacity: 0 }],
        { duration: glisse ? DUREE.glisse : DUREE.sortie, easing: COURBE, fill: "forwards" }
      );
      anim.onfinish = () => copie.remove();
    }

    const nouvelles = [...apres].filter(([id]) => !a.avant.has(id));
    const places = nouvelles.map(([id, el]) => ({ id, el, haut: el.offsetTop, gauche: el.offsetLeft }));
    ordreDePose(places).forEach(({ id, el }, rang) => {
      if (m.type === "glisse" && m.entrante(id)) {
        const x = m.sens * w + m.decalage;
        el.animate([{ translate: `${x}px 0px`, rotate: penche(x), opacity: Math.min(1, Math.abs(m.decalage) / (w || 1)) }, { translate: "0px 0px", rotate: "0deg", opacity: 1 }], {
          duration: DUREE.glisse,
          easing: COURBE,
        });
        return;
      }
      el.animate([{ translate: "0px -16px", scale: "0.93", opacity: 0 }, { translate: "0px 0px", scale: "1", opacity: 1 }], {
        duration: DUREE.pose,
        delay: m.type === "cascade" ? 70 + rang * DUREE.ecartPose : 0,
        easing: COURBE,
        fill: "backwards",
      });
    });
    // Une pièce lâchée qui reste dans la tenue (l'emplacement suivant a pris le relais) revient à sa place.
    for (const [id, el] of apres) if (a.avant.has(id)) reposer(el);
  }, [cleTenue, planche, calque]);

  /** La pièce suit le doigt ; `voisine`, celle qui la remplacera, arrive derrière elle (null : aucune à montrer). */
  const suivre = (el: HTMLElement | null, dx: number, voisine: PieceVoisine | null) => {
    const zone = calque.current;
    if (!el || !zone || mouvementReduit()) return;
    const w = course(planche.current) || 1;
    Object.assign(el.style, { translate: `${dx}px 0px`, rotate: penche(dx), opacity: String(opaciteSortante(dx, w)) });
    let v = zone.firstElementChild as HTMLElement | null;
    if (v && v.dataset.voisine !== String(voisine?.id)) {
      zone.replaceChildren();
      v = null;
    }
    if (!voisine) return;
    if (!v) {
      if (el.parentElement && planche.current) caler(zone, el.parentElement, planche.current);
      v = dessinerVoisine(voisine, el);
      zone.append(v);
    }
    const x = (dx < 0 ? 1 : -1) * w + dx;
    Object.assign(v.style, { translate: `${x}px 0px`, rotate: penche(x), opacity: String(Math.min(1, Math.abs(dx) / w)) });
  };

  /** Geste abandonné : la pièce revient à sa place. */
  const revenir = (el: HTMLElement | null) => {
    if (el) reposer(el);
    const v = calque.current?.firstElementChild as HTMLElement | null | undefined;
    if (v) v.animate([{}, { opacity: 0 }], { duration: DUREE.retour, easing: COURBE, fill: "forwards" }).onfinish = () => v.remove();
  };

  /** Une pièce brièvement soulevée : celle que la carte touchée fait varier. */
  const soulever = (id: number | undefined) => {
    if (id === undefined || mouvementReduit()) return;
    piecesPosees(planche.current)
      .get(id)
      ?.animate([{ translate: "0px 0px", scale: "1" }, { translate: "0px -7px", scale: "1.035", offset: 0.4 }, { translate: "0px 0px", scale: "1" }], { duration: DUREE.soulever, easing: "ease-out" });
  };

  return { annoncer, suivre, revenir, soulever };
}

/** Donne au calque la boîte de la planche. */
function caler(zone: HTMLElement, boite: HTMLElement, cadre: HTMLElement): void {
  const b = boite.getBoundingClientRect();
  const c = cadre.getBoundingClientRect();
  Object.assign(zone.style, { left: `${b.left - c.left}px`, top: `${b.top - c.top}px`, width: `${b.width}px`, height: `${b.height}px` });
}

/** La pièce suivante, à la place et à la hauteur de celle qu'on fait glisser ; sa vraie place est calculée par la planche au lâcher. */
function dessinerVoisine({ id, url, ratio, marges: m }: PieceVoisine, el: HTMLElement): HTMLElement {
  const v = document.createElement("div");
  v.dataset.voisine = String(id);
  Object.assign(v.style, {
    position: "absolute", left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, height: `${el.offsetHeight}px`, width: `${el.offsetHeight * ratio}px`,
    transform: "translate(-50%, -50%)", overflow: "hidden",
  });
  const img = document.createElement("img");
  img.src = url;
  img.alt = "";
  const lc = m ? 1 - m.g - m.d : 1;
  const hc = m ? 1 - m.h - m.b : 1;
  Object.assign(img.style, m
    ? { position: "absolute", maxWidth: "none", width: `${100 / lc}%`, height: `${100 / hc}%`, left: `${(-m.g / lc) * 100}%`, top: `${(-m.h / hc) * 100}%` }
    : { width: "100%", height: "100%", objectFit: "contain" });
  v.append(img);
  return v;
}

/** Retire le déplacement posé par le doigt, en douceur. */
function reposer(el: HTMLElement): void {
  const { translate, rotate, opacity } = el.style;
  if (!translate) return;
  Object.assign(el.style, { translate: "", rotate: "", opacity: "" });
  el.animate([{ translate, rotate, opacity }, { translate: "0px 0px", rotate: "0deg", opacity: 1 }], { duration: DUREE.retour, easing: COURBE });
}
