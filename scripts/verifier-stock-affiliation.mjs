// LA VÉRIFICATION QUOTIDIENNE DU STOCK DES PIÈCES AFFILIÉES (03/12/2026). Appelée par .github/workflows/stock-affiliation.yml.
//
// Télécharge le flux produit Awin du marchand, retrouve la variante de chaque lien d'affiliation du catalogue (stockAffiliation.mjs),
// puis écrit `affiliation_disponible` et `affiliation_verifiee_le` (migration 0072). Le lien n'est JAMAIS effacé : l'app masque
// seulement « Acheter » tant que la pièce est indisponible, et le rend dès qu'elle revient en stock.
//
// Entrées : FLUX_URL (l'adresse de téléchargement du flux, qui contient la clé Awin : un secret par partenaire), SECRET (le nom de ce
// secret, pour le message), MARCHAND (l'identifiant Awin du partenaire : seules ses pièces sont vérifiées par ce flux), MARQUE (son
// nom, pour le rapport), SUPABASE_URL, SB_SECRET_KEY, ECRIRE (« non » : lecture seule, rien n'est écrit).

import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";
import { aDetourer, COLONNES_PHOTO, decider, empreintePhoto, lireCsv } from "./stockAffiliation.mjs";

const { FLUX_URL, SUPABASE_URL, SB_SECRET_KEY } = process.env;
const SECRET = process.env.SECRET || "AWIN_FLUX_MACALYSTER";
const MARCHAND = process.env.MARCHAND || null;
const MARQUE = process.env.MARQUE || "le partenaire";
const ecrire = (process.env.ECRIRE ?? "oui") !== "non";
const resume = (texte) => process.env.GITHUB_STEP_SUMMARY && appendFileSync(process.env.GITHUB_STEP_SUMMARY, texte + "\n");
const arreter = (message) => {
  console.log(`::error::${message}`);
  process.exit(1);
};

if (!FLUX_URL) {
  console.log(`::warning::Secret ${SECRET} absent : le stock de ${MARQUE} n'est pas vérifié (docs/stock-affiliation.md).`);
  process.exit(0);
}
if (!SUPABASE_URL || !SB_SECRET_KEY) arreter("SUPABASE_URL et SB_SECRET_KEY sont requis.");

// 1. Le flux : un CSV, éventuellement zippé (Create-a-Feed) ou compressé en gzip.
const reponse = await fetch(FLUX_URL);
if (!reponse.ok) arreter(`Le flux n'a pas pu être téléchargé (${reponse.status}). L'adresse du secret est peut-être périmée.`);
const octets = Buffer.from(await reponse.arrayBuffer());
let texte;
if (octets[0] === 0x50 && octets[1] === 0x4b) {
  const dossier = mkdtempSync(join(tmpdir(), "flux-"));
  const zip = join(dossier, "flux.zip");
  writeFileSync(zip, octets);
  texte = execFileSync("unzip", ["-p", zip], { maxBuffer: 512 * 1024 * 1024 }).toString("utf8");
} else if (octets[0] === 0x1f && octets[1] === 0x8b) texte = gunzipSync(octets).toString("utf8");
else texte = octets.toString("utf8");
const lignes = lireCsv(texte);
// Les colonnes de photo présentes dans le flux (06/12/2026) : le rapport le dit, pour vérifier le format sans rien écrire.
const colonnesPhoto = lignes.length ? COLONNES_PHOTO.filter((c) => c in lignes[0]) : [];
console.log(`Colonnes de photo du flux : ${colonnesPhoto.join(", ") || "aucune"}.`);

// 2. Les pièces du catalogue qui ont un lien.
const supabase = createClient(SUPABASE_URL, SB_SECRET_KEY);
const { data: pieces, error } = await supabase
  .from("vestiaire_universel")
  .select("id, name, lien_affiliation, affiliation_disponible, affiliate_image_url")
  .not("lien_affiliation", "is", null);
if (error) arreter(/affiliation_disponible/.test(error.message) ? "La colonne affiliation_disponible n'existe pas : exécute la migration 0072." : `Lecture du catalogue refusée : ${error.message}`);

// 3. La décision, puis l'écriture (seulement ce qui change, et la date de vérification de toutes).
let resultats;
try {
  resultats = decider(pieces ?? [], lignes, MARCHAND);
} catch (e) {
  arreter(e.message);
}
const changes = resultats.filter((r) => r.avant !== r.apres);
console.log(`${lignes.length} lignes dans le flux, ${resultats.length} pièces vérifiées, ${changes.length} changement(s).`);
// Diagnostic (06/12/2026) : combien de pièces ont une photo dans le flux, et à quoi ressemble la valeur brute (début seulement :
// l'adresse d'une image du marchand, pas la clé Awin, qui n'est que dans l'adresse du flux).
console.log(`${resultats.filter((r) => r.photo).length} pièce(s) avec une photo dans le flux.`);
if (lignes.length) console.log(`Exemple de valeur image_link : « ${String(lignes[0].image_link ?? "").slice(0, 60)} »`);
resume(`### Stock des pièces affiliées · ${MARQUE}\n\n${resultats.length} pièces vérifiées, ${changes.length} changement(s)${ecrire ? "" : " (lecture seule : rien n'est écrit)"}.\n`);
const visuelActuel = new Map((pieces ?? []).map((p) => [p.id, p.affiliate_image_url]));
resume(`Colonnes de photo du flux : ${colonnesPhoto.join(", ") || "aucune"}.\n`);
resume("| Pièce | Variante ou page | État | Bouton « Acheter » | Photo du partenaire |\n| --- | --- | --- | --- | --- |");
for (const r of resultats)
  resume(
    `| ${r.id} · ${r.nom} | ${r.variante} | ${r.raison} | ${r.apres ? "affiché" : "masqué"}${r.avant !== r.apres ? " (changé)" : ""} | ${
      !r.photo ? "aucune dans le flux" : aDetourer(r.photo, visuelActuel.get(r.id)) ? "à détourer" : "déjà détourée"
    } |`
  );

if (!ecrire) process.exit(0);
const maintenant = new Date().toISOString();
for (const r of resultats) {
  const { error: e } = await supabase.from("vestiaire_universel").update({ affiliation_disponible: r.apres, affiliation_verifiee_le: maintenant }).eq("id", r.id);
  if (e) arreter(`Écriture refusée pour la pièce ${r.id} : ${e.message}`);
}
for (const r of changes) console.log(`::notice::${r.nom} (${r.id}) : ${r.raison}, « Acheter » ${r.apres ? "réaffiché" : "masqué"}.`);

// LA PHOTO DU PARTENAIRE, DÉTOURÉE (06/12/2026, fonction visuel-partenaire) : seulement si la pièce n'en a pas encore, ou si le
// partenaire a changé sa photo (empreinte dans le nom du fichier). Détourée même en rupture : l'app ne la montre que tant que la pièce
// est en stock (vestiaire.ts), et la reprend dès son retour. Un échec n'arrête rien : la pièce garde son visuel généré.
let detourees = 0;
for (const r of resultats) {
  if (!aDetourer(r.photo, visuelActuel.get(r.id))) continue;
  const rep = await fetch(`${SUPABASE_URL}/functions/v1/visuel-partenaire`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SB_SECRET_KEY}`, apikey: SB_SECRET_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ item_id: r.id, photo_url: r.photo, empreinte: empreintePhoto(r.photo) }),
  }).catch(() => null);
  const corps = rep ? await rep.text().catch(() => "") : "";
  if (rep?.ok) {
    detourees++;
    console.log(`::notice::${r.nom} (${r.id}) : photo du partenaire détourée.`);
  } else console.log(`::warning::${r.nom} (${r.id}) : détourage impossible (${rep?.status ?? "réseau"}) ${corps.slice(0, 160)}`);
}
resume(`\n${detourees} photo(s) du partenaire détourée(s).`);

// SANS PHOTO À PLAT, PAS DE PHOTO DU PARTENAIRE (09/12/2026, « je ne veux pas de visuel porté pour le partenariat ») : une pièce dont le
// flux n'a plus de photo retenue (photoDuFlux) perd la photo détourée qu'elle avait ; l'app reprend le visuel du catalogue.
let retirees = 0;
for (const r of resultats) {
  if (r.photo || !visuelActuel.get(r.id)) continue;
  const { error: e } = await supabase.from("vestiaire_universel").update({ affiliate_image_url: null }).eq("id", r.id);
  if (e) console.log(`::warning::${r.nom} (${r.id}) : photo du partenaire non retirée (${e.message})`);
  else retirees++;
}
resume(`${retirees} photo(s) du partenaire retirée(s) faute de photo à plat.`);
