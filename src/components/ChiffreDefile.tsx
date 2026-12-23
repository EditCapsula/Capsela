"use client";

import { useLayoutEffect, useRef } from "react";
import { COURBE, DUREE, mouvementReduit } from "@/lib/mouvement";

/**
 * Un petit texte qui défile quand il change (« 2 / 7 » → « 3 / 7 », cartes de Composer, 23/12/2026) : l'ancien sort vers le haut quand on
 * avance, vers le bas quand on recule. L'ancien texte vit dans un calque que React ne remplit pas ; lu par personne, il disparaît à la fin.
 */
export default function ChiffreDefile({ texte, rang, className, hauteur = 12 }: { texte: string; rang: number; className?: string; hauteur?: number }) {
  const actuel = useRef<HTMLSpanElement>(null);
  const calque = useRef<HTMLSpanElement>(null);
  const avant = useRef({ texte, rang });
  useLayoutEffect(() => {
    const a = avant.current;
    avant.current = { texte, rang };
    if (a.texte === texte || !actuel.current || !calque.current || mouvementReduit()) return;
    const sens = rang >= a.rang ? 1 : -1;
    const o: KeyframeAnimationOptions = { duration: DUREE.chiffre, easing: COURBE };
    const sortant = calque.current;
    sortant.getAnimations().forEach((x) => x.cancel());
    sortant.textContent = a.texte;
    const sortie = sortant.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-sens * 100}%)`, opacity: 0 }], { ...o, fill: "forwards" });
    sortie.onfinish = () => sortant.replaceChildren();
    actuel.current.animate([{ transform: `translateY(${sens * 100}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], o);
  }, [texte, rang]);
  return (
    <span className={"relative block w-full text-center overflow-hidden " + (className ?? "")} style={{ height: hauteur, lineHeight: `${hauteur}px` }}>
      <span ref={actuel} className="block">{texte}</span>
      <span ref={calque} aria-hidden="true" className="absolute inset-0 block" />
    </span>
  );
}
