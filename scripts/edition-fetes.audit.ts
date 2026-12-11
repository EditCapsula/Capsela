import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { computeDefaultCapsule, representativeWeatherFor } from "../src/lib/capsule";
import { CATS } from "../src/lib/data";
import { poolDePlanification } from "../src/lib/selectors";
import {
  OCCASIONS_FETES,
  ambiancesDeLaPiece,
  composerTenuesDeFete,
  estMotifDiscret,
  estPieceDeFete,
  estPieceForte,
  estPullDeNoelAFond,
  piecesDeFete,
  poolDeFete,
  type ChoixPullNoel,
  type CleAmbiance,
  type CleOccasionFete,
  type ReglagesFete,
} from "../src/lib/editionFetes";
import type { CatalogItem } from "../src/lib/catalog";
import type { CategoryKey, Item } from "../src/lib/types";
import { STYLES_FEMME, STYLES_HOMME, assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — L'ÉDITION FÊTES PAR STYLE (10/12/2026, editionFetes.ts). LECTURE SEULE. Catalogue réel (pièces non gelées, dont les 61 de
 * l'édition), utilisatrice au dressing vide (capsule d'hiver seule), météo d'hiver type. Gelé : catalogue, capsule, météo, 16 tirages
 * par composition (TIRAGES_FETE), graine du hasard fixée pour chaque composition. Pour chaque genre et chaque style :
 *   · les pièces de fête du style au catalogue (par ambiance, et vrais pulls de Noël) ;
 *   · chaque occasion sans ambiance ni pull (l'ouverture de la page) ;
 *   · les leviers du brief : l'ambiance (élégance au repas, festive au réveillon, Noël au brunch) et le pull de Noël (discret, à fond).
 * Pour chaque composition : looks obtenus (sur 3) / looks avec une pièce de l'édition / avec une pièce de l'ambiance ou du pull
 * demandé / looks à plus d'une pièce forte. Dressing vide : un vrai dressing change ces chiffres.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];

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

interface Cas {
  nom: string;
  occasion: CleOccasionFete;
  ambiance: CleAmbiance | null;
  pull: ChoixPullNoel | null;
}
const CAS: Cas[] = [
  ...OCCASIONS_FETES.map((o) => ({ nom: o.cle, occasion: o.cle, ambiance: null, pull: null })),
  { nom: "repas+elegance", occasion: "repas_noel", ambiance: "elegance", pull: null },
  { nom: "nouvel_an+festive", occasion: "nouvel_an", ambiance: "festive", pull: null },
  { nom: "brunch+noel", occasion: "brunch", ambiance: "noel", pull: null },
  { nom: "brunch+discret", occasion: "brunch", ambiance: null, pull: "discret" },
  { nom: "brunch+a_fond", occasion: "brunch", ambiance: null, pull: "a_fond" },
  { nom: "repas+a_fond", occasion: "repas_noel", ambiance: null, pull: "a_fond" },
];

describe("édition fêtes par style", () => {
  it("mesure", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    // LES LEVIERS DU COMPOSITEUR (11/12/2026), dans la même exécution, sur le même catalogue (pièces non gelées) : la composition
    // d'origine (sans réglage), puis chaque levier seul et leur combinaison (règle d'audit, point 3). Seul le compositeur varie.
    const catalogue = rows
      .filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true)
      .map(rowToCatalogItem)
      .filter((it): it is CatalogItem => Boolean(it));
    const variantes: [string, ReglagesFete | undefined][] = [
      // Le bonus d'édition est en service depuis le 11/12/2026 : « SANS BONUS » reproduit la composition d'avant.
      ["SANS BONUS (avant le 11/12/2026)", { bonusEdition: 0 }],
      ["EN SERVICE (bonus d'édition 12)", undefined],
      ["PÉNALITÉ 60 par pièce forte en plus", { penalitePieceForte: 60 }],
      ["UNE PIÈCE FORTE (filtre)", { unePieceForte: true }],
    ];
    for (const [nomVariante, reglages] of variantes) {
    console.log(`\n################ ${nomVariante} · ${catalogue.length} pièces`);
    assertCatalogueStyles(catalogue, STYLES_FEMME);
    const meteo = representativeWeatherFor("Hiver");
    const aleaOrigine = Math.random;
    const edition = (it: Item) => it.id >= 100000 + 1383 && it.id <= 100000 + 1456;
    const totaux = new Map<string, { n: number; looks: number; avecEdition: number; demande: number; fortes: number }>();

    for (const [genre, styles] of [["femme", STYLES_FEMME], ["homme", STYLES_HOMME]] as const) {
      console.log(`\n══════ ${genre.toUpperCase()}`);
      for (const style of styles) {
        const profil = profilAudit({ gender: genre, styles: [style] });
        const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", catalogue);
        const fete = piecesDeFete(catalogue, genre, [style], null);
        const parAmbiance = (a: CleAmbiance) => fete.filter((p) => ambiancesDeLaPiece(p).includes(a)).length;
        const pullsAFond = piecesDeFete(catalogue, genre, [style], "a_fond").filter(estPullDeNoelAFond).length;
        const ligne: string[] = [];
        CAS.forEach((c, ci) => {
          const o = OCCASIONS_FETES.find((x) => x.cle === c.occasion)!;
          const base = poolDePlanification({ items: [], capsule, occasion: o.occasion, dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel" });
          const pool = poolDeFete(base, piecesDeFete(catalogue, genre, [style], c.pull), c.pull);
          Math.random = graine(1000 + ci);
          const tenues = composerTenuesDeFete({ pool, meteo, occasion: o, ambiance: c.ambiance, pull: c.pull, preferredHexes: [], gender: genre, morphology: null, reglages });
          Math.random = aleaOrigine;
          const pieces = tenues.map((t) => t.ids.map((id) => pool.find((x) => x.id === id)!).filter(Boolean));
          const avecEdition = pieces.filter((ps) => ps.some(edition)).length;
          const demande = pieces.filter((ps) =>
            c.pull === "a_fond" ? ps.some(estPullDeNoelAFond) : c.pull === "discret" ? ps.some(estMotifDiscret) : c.ambiance ? ps.some((p) => ambiancesDeLaPiece(p).includes(c.ambiance!)) : ps.some(estPieceDeFete)
          ).length;
          const fortes = pieces.filter((ps) => ps.filter(estPieceForte).length > 1).length;
          ligne.push(`${c.nom} ${tenues.length}/${avecEdition}/${demande}${fortes ? `/!${fortes}` : ""}`);
          const t = totaux.get(c.nom) ?? { n: 0, looks: 0, avecEdition: 0, demande: 0, fortes: 0 };
          t.n += 3;
          t.looks += tenues.length;
          t.avecEdition += avecEdition;
          t.demande += demande;
          t.fortes += fortes;
          totaux.set(c.nom, t);
        });
        console.log(`${style} · fête du style : élégance ${parAmbiance("elegance")}, festive ${parAmbiance("festive")}, Noël ${parAmbiance("noel")}, pulls « à fond » dispo ${pullsAFond}\n   ${ligne.join(" · ")}`);
      }
    }
    console.log("\n══════ TOTAL (looks / avec une pièce de l'édition / avec ce qui est demandé / à plus d'une pièce forte), sur le maximum possible");
    for (const [nom, t] of totaux) console.log(`${nom.padEnd(20)} ${t.looks}/${t.n} · édition ${t.avecEdition} · demandé ${t.demande} · fortes>1 ${t.fortes}`);
    }
  }, 3600000);
});
