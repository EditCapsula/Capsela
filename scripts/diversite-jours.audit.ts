import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { computeDefaultCapsule, representativeWeatherFor } from "../src/lib/capsule";
import { CATS } from "../src/lib/data";
import { poolDePlanification } from "../src/lib/selectors";
import { genererTenueDiversifiee, piecesPrincipales, type LookRecent } from "../src/lib/diversite";
import { isCompleteOutfit, tenueAUnSocle } from "../src/lib/logic";
import type { CatalogItem } from "../src/lib/catalog";
import type { CategoryKey, Item, OccasionKey } from "../src/lib/types";
import { STYLES_FEMME, STYLES_HOMME, assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — LA DIVERSITÉ D'UN JOUR À L'AUTRE ET ENTRE LES TENUES PROPOSÉES (10/12/2026, signalé : « il faut plus de diversité dans les
 * tenues proposées par jour » ; précisé : d'un jour à l'autre, et dans les tenues proposées). LECTURE SEULE.
 *
 * Utilisatrice au dressing vide (capsule d'hiver seule), un jour travaillé, même météo sept jours de suite (le cas le plus exigeant :
 * aucune différence de météo n'excuse une redite). Chaque jour : la tenue du jour (travail), puis les deux slides suivantes du
 * carrousel (quotidien, soirée), tirées comme store.tsx (proposerPourOccasion : 16 tirages, tenue complète, jamais la clé d'une tenue
 * déjà à l'écran, la plus garnie). Gelé : catalogue, capsule, météo, occasions, graines du hasard (3, les mêmes pour chaque bras).
 *
 * Leviers, mesurés dans la même exécution, sur les mêmes pools :
 *   tenue du jour : marge de pertinence 12 → 20 ; candidats 16 → 24 ; les deux ;
 *   carrousel     : MÉMOIRE (les slides des jours précédents entrent dans l'historique de leur slide) ; ÉCART (les tenues déjà à
 *                   l'écran ce jour-là entrent à l'écart 0) ; les deux.
 * Mesures : part des jours qui reprennent au moins une pièce principale de la veille (même slide), pièces principales distinctes
 * sur la semaine, pièces principales partagées entre les tenues d'un même jour.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];
const JOURS = 7;
const GRAINES = [11, 23, 47];
const SLIDES: OccasionKey[] = ["travail_formel", "quotidien", "soiree"];

function graine(n: number): () => number {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Bras {
  nom: string;
  reglages?: { candidats?: number; marge?: number };
  memoire: boolean;
  ecart: boolean;
}
const BRAS: Bras[] = [
  { nom: "production", memoire: false, ecart: false },
  { nom: "marge 20", reglages: { marge: 20 }, memoire: false, ecart: false },
  { nom: "candidats 24", reglages: { candidats: 24 }, memoire: false, ecart: false },
  { nom: "marge 20 + candidats 24", reglages: { marge: 20, candidats: 24 }, memoire: false, ecart: false },
  { nom: "carrousel : mémoire", memoire: true, ecart: false },
  { nom: "carrousel : écart", memoire: false, ecart: true },
  { nom: "carrousel : mémoire + écart", memoire: true, ecart: true },
];

interface Mesure {
  repriseVeille: number[]; // par slide : jours (sur JOURS-1) qui reprennent une pièce principale de la veille
  distinctes: number[]; // par slide : pièces principales distinctes sur la semaine
  partageesJour: number; // pièces principales partagées entre deux tenues du même jour, cumulées sur la semaine
  vides: number;
}

describe("diversité jour à jour et carrousel", () => {
  it("mesure", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    const catalogue = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    assertCatalogueStyles(catalogue, STYLES_FEMME);
    const meteo = representativeWeatherFor("Hiver");
    const aleaOrigine = Math.random;
    const totaux = new Map<string, { reprise: number[]; distinctes: number[]; partagees: number; vides: number; n: number }>();

    for (const [genre, styles] of [["femme", STYLES_FEMME], ["homme", STYLES_HOMME]] as const) {
      for (const style of styles) {
        const profil = profilAudit({ gender: genre, styles: [style] });
        const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", catalogue);
        const pools = Object.fromEntries(
          SLIDES.map((o) => [o, poolDePlanification({ items: [], capsule, occasion: o, dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel" })])
        ) as Record<OccasionKey, Item[]>;
        const ligne: string[] = [];
        for (const bras of BRAS) {
          const m: Mesure = { repriseVeille: SLIDES.map(() => 0), distinctes: SLIDES.map(() => 0), partageesJour: 0, vides: 0 };
          for (const g of GRAINES) {
            Math.random = graine(g);
            const histo: number[][][] = SLIDES.map(() => []); // [slide][jour] = ids
            for (let jour = 0; jour < JOURS; jour++) {
              const recentsDe = (slide: number, extra: number[][]): LookRecent[] => {
                const out: LookRecent[] = extra.map((ids) => ({ ecart: 0, ids, temp: meteo.temp, label: meteo.label }));
                for (let e = 1; e <= 5 && jour - e >= 0; e++) {
                  // Production : seule la tenue du jour est gardée (recommandationsRecentes) ; MÉMOIRE : la slide aussi.
                  const tj = histo[0][jour - e];
                  if (tj?.length) out.push({ ecart: e, ids: tj, temp: meteo.temp, label: meteo.label });
                  if (slide > 0 && bras.memoire) {
                    const s = histo[slide][jour - e];
                    if (s?.length) out.push({ ecart: e, ids: s, temp: meteo.temp, label: meteo.label });
                  }
                }
                return out;
              };
              const tirer = (slide: number, extra: number[][]) =>
                genererTenueDiversifiee({
                  pool: pools[SLIDES[slide]], weather: meteo, occasion: SLIDES[slide], workMode: "Présentiel", dateContext: "Restaurant / date romantique",
                  preferredHexes: [], gender: genre, morphology: null, recents: recentsDe(slide, extra), reglages: bras.reglages,
                });
              const duJour: number[][] = [];
              // La tenue du jour.
              const tj = tirer(0, []);
              histo[0][jour] = tj.noCompleteOutfit ? [] : tj.ids;
              if (histo[0][jour].length) duJour.push(histo[0][jour]);
              // Les slides, comme proposerPourOccasion.
              for (let slide = 1; slide < SLIDES.length; slide++) {
                const pool = pools[SLIDES[slide]];
                const montrees = new Set(duJour.map((ids) => piecesPrincipales(ids, pool).join(",")));
                let meilleure: number[] | null = null;
                for (let i = 0; i < 16; i++) {
                  const r = tirer(slide, bras.ecart ? duJour : []);
                  if (r.noCompleteOutfit || !r.ids.length) continue;
                  const pieces = r.ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
                  if (pieces.length !== r.ids.length || !isCompleteOutfit(pieces) || !tenueAUnSocle(pieces)) continue;
                  if (montrees.has(piecesPrincipales(r.ids, pool).join(","))) continue;
                  if (!meilleure || r.ids.length > meilleure.length) meilleure = r.ids;
                }
                histo[slide][jour] = meilleure ?? [];
                if (meilleure) duJour.push(meilleure);
                else m.vides++;
              }
              // Pièces principales partagées entre les tenues du jour.
              const toutes = [...pools.travail_formel, ...pools.quotidien, ...pools.soiree];
              for (let a = 0; a < duJour.length; a++)
                for (let b = a + 1; b < duJour.length; b++) {
                  const pa = piecesPrincipales(duJour[a], toutes);
                  m.partageesJour += piecesPrincipales(duJour[b], toutes).filter((id) => pa.includes(id)).length;
                }
            }
            SLIDES.forEach((_, slide) => {
              const pool = pools[SLIDES[slide]];
              const jours = histo[slide].map((ids) => piecesPrincipales(ids ?? [], pool));
              for (let j = 1; j < JOURS; j++) if (jours[j].some((id) => jours[j - 1].includes(id))) m.repriseVeille[slide]++;
              m.distinctes[slide] += new Set(jours.flat()).size;
            });
          }
          Math.random = aleaOrigine;
          const n = GRAINES.length;
          const t = totaux.get(bras.nom) ?? { reprise: SLIDES.map(() => 0), distinctes: SLIDES.map(() => 0), partagees: 0, vides: 0, n: 0 };
          SLIDES.forEach((_, i) => {
            t.reprise[i] += m.repriseVeille[i];
            t.distinctes[i] += m.distinctes[i];
          });
          t.partagees += m.partageesJour;
          t.vides += m.vides;
          t.n += n;
          totaux.set(bras.nom, t);
          ligne.push(
            `${bras.nom}: reprise ${m.repriseVeille.map((x) => `${x}/${(JOURS - 1) * n}`).join(" ")} · distinctes ${m.distinctes.map((x) => (x / n).toFixed(1)).join(" ")} · partagées/jour ${(m.partageesJour / (JOURS * n)).toFixed(2)}${m.vides ? ` · vides ${m.vides}` : ""}`
          );
        }
        console.log(`\n── ${genre} ${style}\n  ${ligne.join("\n  ")}`);
      }
    }
    console.log("\n══════ TOTAL (slides : travail = tenue du jour, quotidien, soirée)");
    for (const [nom, t] of totaux) {
      const jours = (JOURS - 1) * t.n;
      console.log(
        `${nom.padEnd(28)} reprise de la veille ${t.reprise.map((x) => ((x / jours) * 100).toFixed(0) + " %").join(" / ")} · distinctes ${t.distinctes.map((x) => (x / t.n).toFixed(1)).join(" / ")} · partagées/jour ${(t.partagees / (JOURS * t.n)).toFixed(2)} · vides ${t.vides}`
      );
    }
  }, 3600000);
});
