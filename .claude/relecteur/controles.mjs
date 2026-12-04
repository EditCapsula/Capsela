// LES CONTRÔLES MÉCANIQUES DU RELECTEUR DES RÈGLES (03/12/2026, .claude/agents/relecteur-regles.md).
//
// Lit les lignes AJOUTÉES d'un diff (par défaut : origin/main...HEAD, plus les modifications non commitées) et signale ce qu'une
// expression régulière peut trouver sans se tromper souvent. Chaque signalement est un INDICE : l'agent relit le contexte et juge.
// Ce qui demande de comprendre l'écran (une feuille à la fois, un seul bouton plein, aucune donnée inventée) reste à sa lecture.
//
// Usage : node .claude/relecteur/controles.mjs [base]   — sortie : une ligne par indice, « fichier:ligne · règle · extrait ».

import { execFileSync } from "node:child_process";

const base = process.argv[2] ?? "origin/main";
const diff = (args) => execFileSync("git", ["diff", "--unified=0", "--no-color", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const texte = diff([`${base}...HEAD`]) + diff(["HEAD"]);

const INTERFACE = /^src\/(components|app)\/.*\.tsx$/;
const CODE = /^src\/.*\.(ts|tsx)$/;
const MOTS_INTERDITS = /\b(cach(er|e|ent|ée?s?)|dissimul\w*|camoufl\w*|corrig\w*|grossi\w*|aminci\w*|peu flatteu\w*|défauts?)\b/i;
// Les emoji et pictogrammes que les téléphones affichent en couleur (✉, ✔, ⭐…), hors des symboles typographiques admis (✦ · → ‹ ›).
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
const EMOJI_ADMIS = /[✦]/gu;

// Un commentaire n'est pas montré à l'écran : les règles d'écran l'ignorent.
const commentaire = (l) => /^\s*(\/\/|\/\*|\*|\{\/\*)/.test(l);

const regles = [
  { id: "mot-morphologique", quand: (f) => CODE.test(f), test: (l) => !commentaire(l) && /["'`>]/.test(l) && MOTS_INTERDITS.test(l) && !/par défaut|défaut de|valeurs? par défaut/i.test(l), texte: "Mot interdit dans un message (CLAUDE.md, « jamais de message morphologique négatif ») — vérifier s'il s'agit d'un texte montré" },
  { id: "emoji", quand: (f) => INTERFACE.test(f), test: (l) => !commentaire(l) && EMOJI.test(l.replace(EMOJI_ADMIS, "")), texte: "Emoji ou pictogramme coloré dans l'interface (« pas d'emoji ») — un SVG à la place" },
  { id: "next-image", quand: (f) => CODE.test(f), test: (l) => /from ["']next\/image["']/.test(l), texte: "next/image : site statique, images en <img> (CLAUDE.md, Architecture)" },
  { id: "serveur", quand: (f) => CODE.test(f), test: (l) => /["']use server["']|from ["']next\/headers["']|\bcookies\(\)|\bheaders\(\)/.test(l), texte: "API serveur dans un export statique (output: \"export\")" },
  { id: "dialogue-natif", quand: (f) => CODE.test(f), test: (l) => /\b(window\.)?(alert|confirm|prompt)\(/.test(l) && !/^\s*\/\//.test(l), texte: "alert/confirm/prompt : les confirmations passent par BottomSheet (arbitré le 22/10/2026)" },
  { id: "serif-petit", quand: (f) => INTERFACE.test(f), test: (l) => /font-serif/.test(l) && /text-\[(1[0-8]|[0-9])(\.\d+)?px\]/.test(l), texte: "font-serif sous 19 px : Manrope demi-gras (t-titre-carte, t-titre-ligne) depuis le 04/11/2026" },
  { id: "item-to-row", quand: (f) => f === "src/lib/dressing.ts", test: (l, ctx) => ctx.fonction === "itemToRow", texte: "Colonne ajoutée dans itemToRow : une nouvelle colonne s'écrit à part, sinon toutes les sauvegardes cassent avant la migration" },
  { id: "second-moteur", quand: (f) => CODE.test(f) && f !== "src/lib/logic.ts", test: (l) => /function\s+generate\w*Outfit|export\s+function\s+\w*[Tt]enue\w*\(.*pool/.test(l), texte: "Ce qui ressemble à un second moteur de tenues : un seul, generateOutfitWithFallback (logic.ts)" },
  { id: "moteur-sans-colorimetrie", quand: (f) => CODE.test(f) && !/__tests__|logic\.ts$/.test(f), test: (l) => /generateOutfitWithFallback\(/.test(l) && !/colorimetrieMoteur|colo\b/.test(l), texte: "Appel du moteur sans colorimetrieMoteur(profile.colorimetrie) sur la ligne : vérifier qu'il est passé" },
  { id: "adresse-email", quand: (f) => !/legal\//.test(f), test: (l) => /[\w.+-]+@(gmail|yahoo|hotmail|outlook|icloud|orange|free)\.\w+/i.test(l), texte: "Adresse e-mail personnelle dans un fichier commité (placeholder ADRESSE_DU_COMPTE)" },
  { id: "migration", quand: (f) => /^supabase\/migrations\/.*\.sql$/.test(f), test: (l, ctx) => ctx.premiere, texte: "Nouvelle migration : montrer le SQL dans la conversation ; la fonctionnalité doit marcher avant qu'elle soit exécutée" },
  { id: "migration-destructive", quand: (f) => /^supabase\/migrations\/.*\.sql$/.test(f), test: (l) => /^\s*(drop\s+(table|schema|column)|truncate|delete\s+from|alter\s+table\s+\S+\s+drop\s+column)\b/i.test(l), texte: "Instruction destructive hors bloc « Annuler » commenté (règle : aucune migration destructive). Un « drop policy/trigger if exists » suivi de sa recréation n'en est pas une" },
  { id: "texte-brut-traduit", quand: (f) => INTERFACE.test(f), test: (l) => /(?<![\w$.])t\(\s*`/.test(l), texte: "t() sur un gabarit : la traduction (en.ts) se fait par le texte français exact, un gabarit n'y est jamais" },
];

const indices = [];
let fichier = null;
let ligne = 0;
let fonction = null;
const premiereDe = new Set();
for (const brut of texte.split("\n")) {
  if (brut.startsWith("+++ ")) {
    fichier = brut.slice(4).replace(/^b\//, "");
    fonction = null;
    continue;
  }
  const h = brut.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@\s*(.*)$/);
  if (h) {
    ligne = Number(h[1]);
    const f = h[2].match(/function\s+(\w+)/);
    fonction = f ? f[1] : null;
    continue;
  }
  if (!fichier || fichier === "/dev/null" || !brut.startsWith("+") || brut.startsWith("+++")) continue;
  const l = brut.slice(1);
  const m = l.match(/function\s+(\w+)/);
  if (m) fonction = m[1];
  const premiere = !premiereDe.has(fichier);
  premiereDe.add(fichier);
  for (const r of regles) {
    if (r.quand(fichier) && r.test(l, { fonction, premiere })) indices.push(`${fichier}:${ligne} · ${r.id} · ${r.texte}\n    ${l.trim().slice(0, 160)}`);
  }
  ligne++;
}

const vus = new Set();
const uniques = indices.filter((i) => (vus.has(i) ? false : (vus.add(i), true)));
console.log(uniques.length ? uniques.join("\n") : "Aucun indice mécanique.");
