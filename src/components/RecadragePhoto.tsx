"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/Button";
import { cadreEnPixels, deplacer, tailleDeSortie, type Cadre, type Poignee } from "@/lib/recadrage";

/**
 * L'ÉDITEUR DE RECADRAGE (11/12/2026, option A retenue par la propriétaire) : la photo d'origine en entier, le cadre de la pièce posé
 * dessus. On tire un coin pour l'agrandir ou le resserrer, on glisse l'intérieur pour le déplacer ; « Valider le cadrage » découpe ce
 * rectangle dans la photo d'origine (jamais dans l'image déjà détourée, qui a pu perdre la pièce) et le rend en fichier. Le détourage
 * se fait ensuite à l'ajout, comme pour toute pièce importée.
 *
 * Par-dessus l'écran, plein écran : Échap (et donc le retour Android, cf. retourSysteme.ts) ferme sans rien changer.
 */
export default function RecadragePhoto({
  source,
  cadreDepart,
  titre,
  onAnnuler,
  onValider,
}: {
  /** La photo d'origine : un fichier (choisi sur l'appareil) ou une URL de stockage lisible. */
  source: File | string;
  cadreDepart: Cadre;
  titre: string;
  onAnnuler: () => void;
  onValider: (fichier: File, cadre: Cadre) => void;
}) {
  const [cadre, setCadre] = useState<Cadre>(cadreDepart);
  const [erreur, setErreur] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const geste = useRef<{ poignee: Poignee; x: number; y: number; cadre: Cadre } | null>(null);

  // Un fichier de l'appareil se lit par une URL locale, libérée quand l'éditeur se ferme.
  const url = useMemo(() => (typeof source === "string" ? source : URL.createObjectURL(source)), [source]);
  useEffect(() => () => {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }, [source, url]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") onAnnuler();
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [onAnnuler]);

  const commencer = (poignee: Poignee, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    geste.current = { poignee, x: e.clientX, y: e.clientY, cadre };
  };
  const bouger = (e: React.PointerEvent) => {
    const g = geste.current;
    const img = imageRef.current;
    if (!g || !img) return;
    const r = img.getBoundingClientRect();
    setCadre(deplacer(g.cadre, g.poignee, (e.clientX - g.x) / r.width, (e.clientY - g.y) / r.height));
  };
  const finir = () => {
    geste.current = null;
  };

  const valider = async () => {
    const img = imageRef.current;
    if (!img || !img.naturalWidth) return;
    setEnCours(true);
    setErreur(false);
    try {
      // naturalWidth/naturalHeight sont ceux de l'image ORIENTÉE (orientation EXIF appliquée), la même que celle qu'a lue le serveur.
      const px = cadreEnPixels(cadre, img.naturalWidth, img.naturalHeight);
      const sortie = tailleDeSortie(px.l, px.h);
      const canvas = document.createElement("canvas");
      canvas.width = sortie.l;
      canvas.height = sortie.h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.drawImage(img, px.x, px.y, px.l, px.h, 0, 0, sortie.l, sortie.h);
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.92));
      if (!blob) throw new Error("toBlob");
      onValider(new File([blob], "recadrage.jpg", { type: "image/jpeg" }), cadre);
    } catch {
      // Une URL d'une autre origine sans CORS rend le canvas illisible : on le dit plutôt que de rendre une image vide.
      setErreur(true);
      setEnCours(false);
    }
  };

  const coin = (p: Poignee, style: React.CSSProperties) => (
    <span
      key={p}
      role="presentation"
      onPointerDown={(e) => commencer(p, e)}
      className="absolute w-[36px] h-[36px] -m-[18px] flex items-center justify-center touch-none cursor-pointer"
      style={style}
    >
      <span className="w-[16px] h-[16px] rounded-full bg-cream border-2 border-terracotta-deep" />
    </span>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink" role="dialog" aria-modal="true" aria-label={`Recadrer ${titre}`}>
      <div className="px-4 pt-[max(16px,env(safe-area-inset-top))] pb-3 text-cream">
        <p className="t-titre-ligne">Recadrer {titre}</p>
        <p className="text-[12.5px] opacity-80 mt-[2px] leading-[1.4]">Tire les coins pour entourer la pièce seule, sans ce qui l&apos;entoure.</p>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center px-4" onPointerMove={bouger} onPointerUp={finir} onPointerCancel={finir}>
        {(
          <div className="relative max-w-full max-h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imageRef}
              src={url}
              alt=""
              crossOrigin={typeof source === "string" ? "anonymous" : undefined}
              className="block max-w-full max-h-[calc(100svh-210px)] select-none"
              draggable={false}
            />
            {/* Le voile autour du cadre : quatre bandes, la pièce reste nette. */}
            <span className="absolute left-0 right-0 top-0 bg-black/55 pointer-events-none" style={{ height: `${cadre.y * 100}%` }} />
            <span className="absolute left-0 right-0 bottom-0 bg-black/55 pointer-events-none" style={{ height: `${(1 - cadre.y - cadre.h) * 100}%` }} />
            <span className="absolute left-0 bg-black/55 pointer-events-none" style={{ top: `${cadre.y * 100}%`, height: `${cadre.h * 100}%`, width: `${cadre.x * 100}%` }} />
            <span className="absolute right-0 bg-black/55 pointer-events-none" style={{ top: `${cadre.y * 100}%`, height: `${cadre.h * 100}%`, width: `${(1 - cadre.x - cadre.l) * 100}%` }} />
            <span
              role="presentation"
              onPointerDown={(e) => commencer("centre", e)}
              className="absolute border-2 border-cream touch-none cursor-move"
              style={{ left: `${cadre.x * 100}%`, top: `${cadre.y * 100}%`, width: `${cadre.l * 100}%`, height: `${cadre.h * 100}%` }}
            />
            {coin("hg", { left: `${cadre.x * 100}%`, top: `${cadre.y * 100}%` })}
            {coin("hd", { left: `${(cadre.x + cadre.l) * 100}%`, top: `${cadre.y * 100}%` })}
            {coin("bg", { left: `${cadre.x * 100}%`, top: `${(cadre.y + cadre.h) * 100}%` })}
            {coin("bd", { left: `${(cadre.x + cadre.l) * 100}%`, top: `${(cadre.y + cadre.h) * 100}%` })}
          </div>
        )}
      </div>
      <div className="px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] flex flex-col gap-2">
        {erreur && <p className="text-[12.5px] text-cream text-center">Le recadrage n&apos;a pas pu être préparé. Réessaie.</p>}
        <Button disabled={enCours} onClick={() => void valider()}>
          Valider le cadrage
        </Button>
        <Button variante="claire" disabled={enCours} onClick={onAnnuler}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
