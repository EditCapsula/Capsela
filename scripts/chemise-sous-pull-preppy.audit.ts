import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { computeDefaultCapsule, representativeWeatherFor, CAPSULE_SEASONS } from "../src/lib/capsule";
import { generateOutfitWithFallback } from "../src/lib/logic";
import { OCCASIONS } from "../src/lib/data";
import type { CatalogItem } from "../src/lib/catalog";
import type { OccasionKey } from "../src/lib/types";
import { estPullEpais, type LeviersMesure } from "../src/lib/logic";
import { assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — LA CHEMISE SOUS UN PULL EN PREPPY (09/12/2026, signalé par la propriétaire : « dans le style Preppy je n'ai quasiment jamais
 * eu de chemise sous un pull »). LECTURE SEULE. Mesure, par genre, saison et occasion, sur la capsule Preppy seule : la part des tenues
 * qui portent une chemise ET un pull, et ce que la capsule contient (chemises, pulls). Tirages semés : chaque cellule est reproductible.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const N = 60;

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function graine(cle: string): number {
  let h = 2166136261;
  for (let i = 0; i < cle.length; i++) { h ^= cle.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const estChemise = (p: CatalogItem) => p.cat === "haut" && (p.subtype === "Chemise" || p.subtype === "Chemisier");

describe("chemise sous un pull, Preppy", () => {
  it("mesure", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    const pool = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    assertCatalogueStyles(pool, ["preppy"]);
    const occs: OccasionKey[] = OCCASIONS.map(([k]) => k);
    // LEVIER MESURÉ, EN MÉMOIRE (aucune écriture) : les chemises Preppy femme à manches longues #526 et #587 portent un minimum de 20°,
    // leurs équivalentes homme (#528, #609) aucun. Le bras « sans minimum » le leur retire ; tout le reste est identique.
    const SANS_MIN = new Set([100526, 100587]);
    const poolSansMin = pool.map((p) => (SANS_MIN.has(p.id) ? { ...p, meteoMinTemp: undefined } : p));
    // Levier de données (09/12/2026), en mémoire : le Pull torsadé homme Preppy #803, seul pull épais du style, n'est déclaré que pour
    // l'automne ; ce bras l'ouvre aussi à l'hiver (saison de capsule), le reste identique.
    const poolTorsadeHiver = rows
      .filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true)
      .map((r) => rowToCatalogItem(r.id === 803 ? { ...r, saison_capsule: "Automne, Hiver" } : r))
      .filter((it): it is CatalogItem => Boolean(it));
        // Second levier (R-S38, logic.ts) : `sansPullSurChemise` rend le comportement d'avant ; les quatre bras partagent leurs tirages.
    const AVANT: LeviersMesure = { sansPullSurChemise: true };
    // Troisième levier (09/12/2026, trois couches) : `sansTroisCouches` rend R-S38 tel qu'il était avant la veste par-dessus le pull.
    const SANS_TROIS: LeviersMesure = { sansTroisCouches: true };
    const APRES: LeviersMesure = {};
    const bras_: [string, "femme" | "homme", CatalogItem[], LeviersMesure][] = [
      ["avant · données actuelles", "femme", pool, AVANT],
      ["avant · sans minimum #526 #587", "femme", poolSansMin, AVANT],
      ["R-S38 sans trois couches · sans minimum #526 #587", "femme", poolSansMin, SANS_TROIS],
      ["R-S38 + trois couches, pull fin seul · sans minimum #526 #587", "femme", poolSansMin, { sansPullEpaisSousVeste: true }],
      ["R-S38 + trois couches · sans minimum #526 #587", "femme", poolSansMin, APRES],
      ["avant", "homme", pool, AVANT],
      ["R-S38 sans trois couches", "homme", pool, SANS_TROIS],
      ["R-S38 + trois couches, pull fin seul", "homme", pool, { sansPullEpaisSousVeste: true }],
      ["R-S38 + trois couches", "homme", pool, APRES],
      ["R-S38 + trois couches · torsadé #803 ouvert à l'hiver", "homme", poolTorsadeHiver, APRES],
    ];
    for (const [bras, gender, source, leviers] of bras_) {
      console.log(`\n══════ ${gender.toUpperCase()} PREPPY · ${bras}`);
      for (const saison of CAPSULE_SEASONS) {
        const meteo = representativeWeatherFor(saison);
        const capsule = computeDefaultCapsule(profilAudit({ gender, styles: ["preppy"] }), meteo, [], saison, source);
        const chemises = capsule.filter(estChemise);
        const pulls = capsule.filter((p) => p.cat === "pull");
        console.log(`\n── ${saison} (${meteo.temp}°) · capsule ${capsule.length} · chemises ${chemises.map((c) => `#${c.id} ${c.name}`).join(" | ") || "aucune"}`);
        console.log(`   pulls ${pulls.map((c) => `#${c.id} ${c.name} [${c.rolePiece ?? "?"}]`).join(" | ") || "aucun"}`);
        let tot = 0, avecChemise = 0, avecPull = 0, lesDeux = 0, trio = 0, trioManteau = 0, trioEpais = 0;
        const parOcc: string[] = [];
        for (const occ of occs) {
          let o2 = 0, c2 = 0, v2 = 0;
          for (let k = 0; k < N; k++) {
            const vrai = Math.random;
            Math.random = mulberry32(graine(`${gender}|${saison}|${occ}|${k}`));
            let ids: number[] = [];
            try { ids = generateOutfitWithFallback(capsule, meteo, occ, "Présentiel", "Verre", [], gender, saison, leviers).ids; } finally { Math.random = vrai; }
            const pieces = ids.map((id) => capsule.find((p) => p.id === id)).filter((p): p is CatalogItem => Boolean(p));
            const ch = pieces.some(estChemise), pu = pieces.some((p) => p.cat === "pull");
            tot++; if (ch) { avecChemise++; c2++; } if (pu) avecPull++; if (ch && pu) { lesDeux++; o2++; }
            if (ch && pu && pieces.some((p) => p.cat === "veste")) { trio++; if (pieces.some(estPullEpais)) trioEpais++; if (pieces.some((p) => p.cat === "manteau")) trioManteau++; }
            if (ch && pieces.some((p) => p.cat === "veste")) v2++;
          }
          parOcc.push(`${occ} ${o2}/${c2}${v2 ? ` (veste ${v2})` : ""}`);
        }
        const pc = (n: number) => `${Math.round((100 * n) / tot)} %`;
        console.log(`   tenues ${tot} · avec chemise ${pc(avecChemise)} · avec pull ${pc(avecPull)} · chemise + pull ${pc(lesDeux)} · chemise + pull + veste ${pc(trio)} (dont avec manteau : ${trioManteau}, dont pull épais : ${trioEpais})`);
        console.log(`   par occasion (chemise+pull / avec chemise, sur ${N} ; veste : tenues à chemise qui ont une veste) : ${parOcc.join(" · ")}`);
      }
    }
  }, 600000);
});
