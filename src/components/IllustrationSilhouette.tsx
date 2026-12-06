/**
 * UNE SILHOUETTE ILLUSTRÉE (06/12/2026, maquette validée par la propriétaire, inspirée d'une capture) : le contour au trait de l'étape
 * (arbitrage du 01/11/2026 : aucun visage ni détail, même hauteur et même posture pour les cinq), sur fond transparent, et derrière lui
 * une forme géométrique très pâle qui dit la silhouette d'un coup d'œil — sablier, A, V, rectangle, ovale. Aucune forme n'est plus
 * marquée qu'une autre : même couleur, même opacité.
 */
const TRAITS: Record<string, string> = {
  f_sablier: "/onboarding/silhouettes/trait/sablier.webp",
  f_poire: "/onboarding/silhouettes/trait/poire.webp",
  f_pomme: "/onboarding/silhouettes/trait/pomme.webp",
  f_rectangle: "/onboarding/silhouettes/trait/rectangle.webp",
  f_triangle_inverse: "/onboarding/silhouettes/trait/triangle-inverse.webp",
};

/** Les formes, dans le cadre 300 × 400 du contour, autour du torse. */
const FORMES: Record<string, string> = {
  f_sablier: "M88 92 L212 92 Q210 130 168 178 Q156 192 168 206 Q212 252 214 292 L86 292 Q88 252 132 206 Q144 192 132 178 Q90 130 88 92 Z",
  f_poire: "M150 90 Q118 92 112 150 Q100 230 80 280 Q150 315 220 280 Q200 230 188 150 Q182 92 150 90 Z",
  f_triangle_inverse: "M78 95 L222 95 L150 295 Z",
  f_rectangle: "M108 92 L192 92 L192 292 L108 292 Z",
  f_pomme: "M150 90 C215 90 222 180 214 220 C205 270 182 292 150 292 C118 292 95 270 86 220 C78 180 85 90 150 90 Z",
};

export const aUneIllustration = (m: string | null | undefined): m is string => !!m && m in TRAITS;

export default function IllustrationSilhouette({ morphology, largeur = 84 }: { morphology: string; largeur?: number }) {
  if (!aUneIllustration(morphology)) return null;
  return (
    <span aria-hidden="true" className="relative block flex-shrink-0" style={{ width: largeur, height: Math.round((largeur * 4) / 3) }}>
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full">
        <path d={FORMES[morphology]} fill="var(--color-terracotta)" fillOpacity={0.13} />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={TRAITS[morphology]} alt="" width={300} height={400} decoding="async" className="absolute inset-0 w-full h-full object-contain" />
    </span>
  );
}
