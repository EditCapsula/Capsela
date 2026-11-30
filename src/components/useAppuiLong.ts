import { useRef } from "react";

/**
 * L'APPUI LONG (30/11/2026, repris du Dressing — WardrobeScreen, 14/10/2026 — pour les voyages de « Mon agenda ») : le geste de la galerie
 * du téléphone. 500 ms sans bouger de plus de 10 px déclenchent `surAppuiLong` ; un défilement ou un doigt relevé avant, rien. Le clic qui
 * suit un appui long est avalé (`clicAvale`), sinon il ouvrirait l'élément.
 */
export function useAppuiLong() {
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fait = useRef(false);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const annuler = () => {
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = null;
    depart.current = null;
  };
  /** Les gestionnaires à poser sur l'élément ; `surAppuiLong` s'exécute à l'appui long. */
  const gestes = (surAppuiLong: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      fait.current = false;
      depart.current = { x: e.clientX, y: e.clientY };
      minuteur.current = setTimeout(() => {
        minuteur.current = null;
        fait.current = true;
        surAppuiLong();
      }, 500);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = depart.current;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) annuler();
    },
    onPointerUp: annuler,
    onPointerCancel: annuler,
    onPointerLeave: annuler,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  /** Vrai (une fois) quand le clic en cours suit un appui long : l'appelant ne fait alors rien. */
  const clicAvale = () => {
    if (!fait.current) return false;
    fait.current = false;
    return true;
  };
  return { gestes, clicAvale };
}
