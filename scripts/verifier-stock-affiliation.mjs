// LA VÉRIFICATION QUOTIDIENNE DU STOCK DES PIÈCES AFFILIÉES (03/12/2026). Appelée par .github/workflows/stock-affiliation.yml.
//
// Télécharge le flux produit Awin du marchand, retrouve la variante de chaque lien d'affiliation du catalogue (stockAffiliation.mjs),
// puis écrit `affiliation_disponible` et `affiliation_verifiee_le` (migration 0072). Le lien n'est JAMAIS effacé : l'app masque
// seulement « Acheter » tant que la pièce est indisponible, et le rend dès qu'elle revient en stock.
//
// Entrées : FLUX_URL (secret AWIN_FLUX_MACALYSTER, l'adresse de téléchargement du flux, qui contient la clé Awin), SUPABASE_URL,
// SB_SECRET_KEY, ECRIRE (« non » : lecture seule, rien n'est écrit).

import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";
import { decider, lireCsv } from "./stockAffiliation.mjs";

const { FLUX_URL, SUPABASE_URL, SB_SECRET_KEY } = process.env;
const ecrire = (process.env.ECRIRE ?? "oui") !== "non";
const resume = (texte) => process.env.GITHUB_STEP_SUMMARY && appendFileSync(process.env.GITHUB_STEP_SUMMARY, texte + "\n");
const arreter = (message) => {
  console.log(`::error::${message}`);
  process.exit(1);
};

if (!FLUX_URL) {
  console.log("::warning::Secret AWIN_FLUX_MACALYSTER absent : le stock n'est pas vérifié (docs/stock-affiliation.md).");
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

// 2. Les pièces du catalogue qui ont un lien.
const supabase = createClient(SUPABASE_URL, SB_SECRET_KEY);
const { data: pieces, error } = await supabase
  .from("vestiaire_universel")
  .select("id, name, lien_affiliation, affiliation_disponible")
  .not("lien_affiliation", "is", null);
if (error) arreter(/affiliation_disponible/.test(error.message) ? "La colonne affiliation_disponible n'existe pas : exécute la migration 0072." : `Lecture du catalogue refusée : ${error.message}`);

// 3. La décision, puis l'écriture (seulement ce qui change, et la date de vérification de toutes).
let resultats;
try {
  resultats = decider(pieces ?? [], lignes);
} catch (e) {
  arreter(e.message);
}
const changes = resultats.filter((r) => r.avant !== r.apres);
console.log(`${lignes.length} lignes dans le flux, ${resultats.length} pièces vérifiées, ${changes.length} changement(s).`);
resume(`### Stock des pièces affiliées\n\n${resultats.length} pièces vérifiées, ${changes.length} changement(s)${ecrire ? "" : " (lecture seule : rien n'est écrit)"}.\n`);
resume("| Pièce | Variante | État | Bouton « Acheter » |\n| --- | --- | --- | --- |");
for (const r of resultats) resume(`| ${r.id} · ${r.nom} | ${r.variante} | ${r.raison} | ${r.apres ? "affiché" : "masqué"}${r.avant !== r.apres ? " (changé)" : ""} |`);

if (!ecrire) process.exit(0);
const maintenant = new Date().toISOString();
for (const r of resultats) {
  const { error: e } = await supabase.from("vestiaire_universel").update({ affiliation_disponible: r.apres, affiliation_verifiee_le: maintenant }).eq("id", r.id);
  if (e) arreter(`Écriture refusée pour la pièce ${r.id} : ${e.message}`);
}
for (const r of changes) console.log(`::notice::${r.nom} (${r.id}) : ${r.raison}, « Acheter » ${r.apres ? "réaffiché" : "masqué"}.`);
