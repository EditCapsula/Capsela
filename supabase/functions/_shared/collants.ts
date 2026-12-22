// L'opacité d'un collant dans les consignes de génération, partagée par la photo du catalogue (imagePrompt.ts) et le visuel posé
// (heroPrompt.ts).
//
// LA TEINTE SUIT LE DEN (16/11/2026, arbitré : « des teintes différentes selon les deniers » — la couleur du catalogue reste la même,
// seule son intensité perçue change) : d'un voile fumé et transparent à 15–20 DEN jusqu'à un noir profond et mat à 100 DEN et plus.
// Étendu à la photo du catalogue le 22/12/2026 : le 496 (15–20 DEN), régénéré, était sorti presque opaque, sa consigne ne disant
// rien des deniers. L'opacité suit le DEN du nom : jamais inventée au-delà des données du catalogue.
export function opaciteCollants(nom: string | null | undefined): string {
  const den = Number((`${nom ?? ""}`.match(/(\d+)\s*(?:\+|–|-)?\s*(?:\d+\s*)?DEN/i) ?? [])[1] ?? NaN);
  if (!Number.isFinite(den)) return "Keep the exact opacity of the product.";
  if (den <= 20)
    return "Sheer, transparent nylon in a light smoky tint of the product color — clearly the lightest of the range: the surface behind shows through softly, with a light sheen.";
  if (den <= 40)
    return "Semi-opaque, in a veiled, softened shade of the product color — lighter than opaque tights, darker than sheer ones: slightly see-through, the fine knit texture visible.";
  if (den <= 80) return "Opaque, in the full matte shade of the product color: dense, even, uniform fabric.";
  return "Very opaque, thick and warm, in the deepest, richest shade of the product color — the darkest of the range: dense, soft, matte knit.";
}
