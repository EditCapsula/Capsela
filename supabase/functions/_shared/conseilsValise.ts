// Les conseils d'une valise (04/12/2026, demandé en capture d'un planificateur de voyage : une « Note du styliste » et un « N'oubliez
// pas » ; arbitré : rédigés par une IA, le rappel couvrant la pluie, le soleil, le lavage et les chaussures).
//
// Servis par la fonction `conseils-valise`. Seules des données de la VALISE partent chez OpenAI : la destination, la météo jour par jour,
// le nom, la catégorie, la couleur et la matière des pièces, le nombre de looks, et les faits du rappel, déjà calculés par l'app — jamais
// un identifiant, une photo ni une donnée de profil. La réponse est contrôlée avant d'être rendue : longueur, aucun des mots interdits de
// Capsela (messages morphologiques négatifs), aucune pièce citée qui ne soit dans la liste. Une réponse qui ne passe pas donne null, et
// l'app n'affiche pas de note (le rappel garde son texte de repli, tiré des faits).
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
  jours: number;
  meteo: JourMeteoConseil[];
  pieces: PieceConseil[];
  looks: number;
  /** Les faits du rappel, calculés par l'app (pluie, soleil, lavage, chaussures) : l'IA les met en phrase, n'en ajoute aucun. */
  rappels: string[];
}
export interface ConseilsLus {
  note: string;
  rappel: string | null;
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
  return { destination, jours: Math.max(1, Math.min(60, nombre(b.jours) ?? 1)), meteo, pieces, looks: Math.max(0, Math.min(100, nombre(b.looks) ?? 0)), rappels };
}

export function inviteConseils(d: DonneesConseils): string {
  const meteo = d.meteo.length
    ? d.meteo
        .map((m) => `${m.jour} : ${m.temps}${m.tempMax != null ? `, ${m.tempMin ?? "?"}° à ${m.tempMax}°` : ""}${m.pluie != null ? `, pluie ${m.pluie} %` : ""}${m.uv != null ? `, UV ${m.uv}` : ""}`)
        .join(" ; ")
    : "non connue";
  const pieces = d.pieces.map((p) => `${p.nom} (${p.categorie}${p.couleur ? `, ${p.couleur}` : ""}${p.matiere ? `, ${p.matiere}` : ""})`).join(" ; ");
  return [
    "Tu es la styliste d'une application de garde-robe. Tu rédiges en français, en tutoyant, les conseils de la valise d'une personne qui part en voyage.",
    `Destination : ${d.destination}. Durée : ${d.jours} jours. ${d.looks} tenues composées.`,
    `Météo prévue : ${meteo}.`,
    `Pièces de la valise : ${pieces}.`,
    d.rappels.length ? `Faits à rappeler : ${d.rappels.join(" ; ")}.` : "Aucun fait à rappeler.",
    "Réponds en JSON : { \"note\": \"…\", \"rappel\": \"…\" }.",
    "- note : 60 à 110 mots. Explique pourquoi cette valise convient à ce climat et à ce séjour : les matières, la palette de couleurs, deux ou trois pièces clés et comment elles se combinent. Cite les pièces EXACTEMENT comme dans la liste, entourées de ** (ex. **Chemise en lin**). Aucune autre pièce.",
    "- rappel : une ou deux phrases qui reprennent seulement les faits à rappeler, sans en ajouter. Sans fait à rappeler : null.",
    "Règles : aucune donnée qui ne figure pas ci-dessus (ni lieu, ni température, ni pièce) ; aucun avis sur le corps ; jamais les mots cacher, dissimuler, camoufler, corriger, défaut, grossir, amincir, flatteur ; pas d'émoji ; pas de titre.",
  ].join("\n");
}

const MOTS_INTERDITS = /\b(cach(er|e|é|ent)|dissimul|camoufl|corrig|défaut|grossi|aminci|flatteu)/i;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

/** Le texte du modèle, contrôlé : null si une règle n'est pas tenue. Les pièces citées doivent être dans la liste. */
export function conseilsLus(brut: unknown, d: DonneesConseils): ConseilsLus | null {
  if (!brut || typeof brut !== "object") return null;
  const b = brut as Record<string, unknown>;
  const note = typeof b.note === "string" ? b.note.replace(/\s+/g, " ").trim() : "";
  const mots = note.split(" ").filter(Boolean).length;
  if (mots < 30 || mots > 160) return null;
  if (MOTS_INTERDITS.test(note) || EMOJI.test(note)) return null;
  const noms = new Set(d.pieces.map((p) => p.nom.toLowerCase()));
  for (const m of note.matchAll(/\*\*(.+?)\*\*/g)) if (!noms.has(m[1].trim().toLowerCase())) return null;
  let rappel = typeof b.rappel === "string" ? b.rappel.replace(/\s+/g, " ").trim() : null;
  if (rappel && (MOTS_INTERDITS.test(rappel) || EMOJI.test(rappel) || rappel.length > 400 || /\*\*/.test(rappel))) rappel = null;
  if (!d.rappels.length) rappel = null;
  return { note, rappel: rappel || null };
}
