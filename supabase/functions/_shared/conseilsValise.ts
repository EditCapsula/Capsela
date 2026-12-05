// Les conseils d'une valise (04/12/2026, demandé en capture d'un planificateur de voyage : une « Note du styliste » et un « N'oubliez
// pas » ; arbitré : rédigés par une IA, le rappel couvrant la pluie, le soleil, le lavage et les chaussures).
//
// Servis par la fonction `conseils-valise`. Seules des données de la VALISE partent chez OpenAI : la destination, la météo jour par jour,
// le nom, la catégorie, la couleur et la matière des pièces, le nombre de looks, et les faits du rappel, déjà calculés par l'app — jamais
// un identifiant, une photo ni une donnée de profil. La réponse est contrôlée avant d'être rendue : longueur, aucun des mots interdits de
// Capsela (messages morphologiques négatifs), aucune pièce citée qui ne soit dans la liste. Une réponse qui ne passe pas donne null, et
// l'app n'affiche pas de note (le rappel garde son texte de repli, tiré des faits).
//
// « L'ESPRIT DU SÉJOUR » (05/12/2026, demandé : « le texte de cette note est beaucoup trop mécanique », puis un cahier des charges) : la
// note d'un bloc devient un titre éditorial en deux temps et trois conseils courts — « Tout en douceur » (matières, chaleur,
// superpositions), « Le bon pas » (chaussures, marche, pluie), « L'art d'associer » (couleurs, associations). Les faits du rappel
// nourrissent ces conseils au lieu d'un paragraphe à part. Même contrôle : une réponse qui ne passe pas donne null.
//
// Module pur (aucun accès à Deno) : testé côté app (src/lib/__tests__/conseilsValise.test.ts).

export interface JourMeteoConseil {
  jour: string;
  temps: string;
  tempMin: number | null;
  tempMax: number | null;
  pluie: number | null;
  uv: number | null;
}
export interface PieceConseil {
  nom: string;
  categorie: string;
  couleur: string | null;
  matiere: string | null;
}
export interface DonneesConseils {
  destination: string;
  /** La période du séjour, en clair (« du 14 au 20 décembre ») : le titre peut s'y accorder. Vide : inconnue. */
  periode: string;
  jours: number;
  meteo: JourMeteoConseil[];
  pieces: PieceConseil[];
  looks: number;
  /** Les faits du rappel, calculés par l'app (pluie, soleil, lavage, chaussures) : l'IA les met en phrase, n'en ajoute aucun. */
  rappels: string[];
}
export interface ConseilsLus {
  /** Le titre en deux temps : le second s'affiche en italique terracotta, comme les titres de l'app. */
  titre: string;
  titreSuite: string;
  douceur: string;
  pas: string;
  associer: string;
}

const ligne = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/[\r\n"`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
const nombre = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);

/** Les données telles qu'elles partent vers le modèle : bornées, sans retour à la ligne ni guillemet. null : rien d'utilisable. */
export function donneesPropres(brut: unknown): DonneesConseils | null {
  if (!brut || typeof brut !== "object") return null;
  const b = brut as Record<string, unknown>;
  const destination = ligne(b.destination, 80);
  const pieces = (Array.isArray(b.pieces) ? b.pieces : [])
    .slice(0, 40)
    .map((p) => {
      const x = (p ?? {}) as Record<string, unknown>;
      return { nom: ligne(x.nom, 60), categorie: ligne(x.categorie, 20), couleur: ligne(x.couleur, 24) || null, matiere: ligne(x.matiere, 24) || null };
    })
    .filter((p) => p.nom);
  if (!destination || !pieces.length) return null;
  const meteo = (Array.isArray(b.meteo) ? b.meteo : []).slice(0, 31).map((m) => {
    const x = (m ?? {}) as Record<string, unknown>;
    return { jour: ligne(x.jour, 10), temps: ligne(x.temps, 24), tempMin: nombre(x.tempMin), tempMax: nombre(x.tempMax), pluie: nombre(x.pluie), uv: nombre(x.uv) };
  });
  const rappels = (Array.isArray(b.rappels) ? b.rappels : []).slice(0, 6).map((r) => ligne(r, 160)).filter(Boolean);
  return { destination, periode: ligne(b.periode, 40), jours: Math.max(1, Math.min(60, nombre(b.jours) ?? 1)), meteo, pieces, looks: Math.max(0, Math.min(100, nombre(b.looks) ?? 0)), rappels };
}

export function inviteConseils(d: DonneesConseils): string {
  const meteo = d.meteo.length
    ? d.meteo
        .map((m) => `${m.jour} : ${m.temps}${m.tempMax != null ? `, ${m.tempMin ?? "?"}° à ${m.tempMax}°` : ""}${m.pluie != null ? `, pluie ${m.pluie} %` : ""}${m.uv != null ? `, UV ${m.uv}` : ""}`)
        .join(" ; ")
    : "non connue";
  const pieces = d.pieces.map((p) => `${p.nom} (${p.categorie}${p.couleur ? `, ${p.couleur}` : ""}${p.matiere ? `, ${p.matiere}` : ""})`).join(" ; ");
  return [
    "Tu es la styliste d'une application de garde-robe haut de gamme. Tu rédiges en français, en tutoyant, « L'esprit du séjour » : les conseils de la valise d'une personne qui part en voyage. Ton : éditorial, chaleureux, précis, jamais technique.",
    `Destination : ${d.destination}.${d.periode ? ` Période : ${d.periode}.` : ""} Durée : ${d.jours} jours. ${d.looks} tenues composées.`,
    `Météo prévue : ${meteo}.`,
    `Pièces de la valise : ${pieces}.`,
    d.rappels.length ? `Faits utiles : ${d.rappels.join(" ; ")}.` : "",
    "Réponds en JSON : { \"titre\": \"…\", \"titreSuite\": \"…\", \"douceur\": \"…\", \"pas\": \"…\", \"associer\": \"…\" }.",
    "- titre et titreSuite : un titre éditorial en deux temps, lié à la destination et à la saison, 2 à 6 mots chacun, le second finit par un point (ex. titre « Cap sur », titreSuite « le froid nordique. »).",
    "- douceur (« Tout en douceur ») : matières, confort thermique, superpositions, d'après le climat et les pièces.",
    "- pas (« Le bon pas ») : chaussures, confort de marche, protection contre la pluie ou la chaleur, d'après les conditions du séjour.",
    "- associer (« L'art d'associer ») : harmonies de couleurs, associations, polyvalence des pièces pour plusieurs tenues.",
    "Chaque conseil : une seule phrase de 15 à 20 mots, concrète, propre à cette valise. Tu peux citer une ou deux pièces EXACTEMENT comme dans la liste, entourées de ** (ex. **Chemise en lin**). Aucune autre pièce. Ne répète ni le nombre de tenues, ni le nombre de pièces, ni la durée.",
    "Aucun adjectif ni participe accordé au genre de la personne, dans le titre comme dans les conseils (ni « prête », ni « protégé ») : tourne la phrase autrement.",
    "Règles : aucune donnée qui ne figure pas ci-dessus (ni lieu, ni température, ni pièce) ; aucun avis sur le corps ; jamais les mots cacher, dissimuler, camoufler, corriger, défaut, grossir, amincir, flatteur ; pas d'émoji.",
  ]
    .filter(Boolean)
    .join("\n");
}

const MOTS_INTERDITS = /\b(cach(er|e|é|ent)|dissimul|camoufl|corrig|défaut|grossi|aminci|flatteu)/i;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const mots = (t: string) => t.split(" ").filter(Boolean).length;
const propre = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

/** Le texte du modèle, contrôlé : null si une règle n'est pas tenue. Les pièces citées doivent être dans la liste. */
export function conseilsLus(brut: unknown, d: DonneesConseils): ConseilsLus | null {
  if (!brut || typeof brut !== "object") return null;
  const b = brut as Record<string, unknown>;
  const lu = { titre: propre(b.titre), titreSuite: propre(b.titreSuite), douceur: propre(b.douceur), pas: propre(b.pas), associer: propre(b.associer) };
  const noms = new Set(d.pieces.map((p) => p.nom.toLowerCase()));
  for (const [cle, texte] of Object.entries(lu)) {
    const titre = cle === "titre" || cle === "titreSuite";
    const n = mots(texte);
    // Le titre : 1 à 7 mots par temps, sans pièce citée. Un conseil : une phrase courte (15 à 20 mots demandés, 8 à 32 acceptés).
    if (titre ? n < 1 || n > 7 || /\*\*/.test(texte) : n < 8 || n > 32) return null;
    if (MOTS_INTERDITS.test(texte) || EMOJI.test(texte)) return null;
    for (const m of texte.matchAll(/\*\*(.+?)\*\*/g)) if (!noms.has(m[1].trim().toLowerCase())) return null;
  }
  return lu;
}
