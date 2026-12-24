/**
 * L'INITIALE DU PROFIL, DESSINÉE COMME LE LOGO (24/12/2026, demandé : « affiche la lettre du profil comme le logo de Capsela en icône avec un
 * . derrière »). Une minuscule en Bodoni très grasse suivie du point, comme le « c. » de l'icône de l'app.
 *
 * EXCEPTION À LA RÈGLE DU 04/11/2026 (pas de Bodoni sous 19 px) : elle visait les déliés d'un texte courant, qui disparaissaient. Ici une
 * seule lettre, en graisse 900 et au dessin des petites tailles (« opsz » 11, aux déliés renforcés). Le bouton porte le
 * nom lu par les lecteurs d'écran : le dessin est masqué.
 *
 * En SVG, pas en texte : une minuscule posée dans une ligne tombe trop bas, et différemment selon qu'elle monte (« l »), descend (« p ») ou
 * ni l'un ni l'autre (« a »). La ligne de base est donc choisie selon la forme de la lettre, pour un dessin centré à toutes les tailles.
 */
/** Milieu du dessin au-dessus de la ligne de base, en part du corps : mesuré dans le fichier de police (graisse 900, « opsz » 11). */
function milieu(lettre: string): number {
  if (lettre === "t") return 0.29;
  if (lettre === "j") return 0.25;
  if (/[gpqyç]/.test(lettre)) return 0.11;
  if (/[bdfhiklßà-öø-ÿ0-9]/.test(lettre)) return 0.37;
  return 0.23;
}

export default function MonogrammeProfil({ initiale }: { initiale: string }) {
  const lettre = initiale.toLocaleLowerCase("fr");
  const corps = /[mwæœ]/.test(lettre) ? 50 : 62;
  return (
    <svg viewBox="0 0 100 100" className="block w-full h-full" aria-hidden="true">
      {/* La graisse en `style` : la règle des titres (.font-serif, globals.css) l'emporte sur l'attribut SVG. Le « j » déborde à gauche. */}
      <text x={lettre === "j" ? 56 : 51} y={50 + corps * milieu(lettre)} textAnchor="middle" fontSize={corps} fill="currentColor" className="font-serif" style={{ fontWeight: 900 }}>
        {lettre}.
      </text>
    </svg>
  );
}
