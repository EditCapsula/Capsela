import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { styleFit } from "../src/lib/capsule";
import { formalityOf } from "../src/lib/attributes";
import { STYLE_ID_TO_CATALOG_LABEL } from "../src/lib/profile";
import type { CatalogItem } from "../src/lib/catalog";

/*
 * AUDIT — UNE CHEMISE ET UN PANTALON HABILLÉS PAR STYLE (06/12/2026, demandé : « chaque style doit avoir une chemise et un pantalon
 * habillé »). LECTURE SEULE. Pour chaque style et chaque genre : les chemises (haut) et pantalons de formalité 4 et plus que le
 * catalogue a, avec leur saison — et, quand il n'y en a pas, les candidates des autres styles (formalité 4, même genre).
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

describe("chemises et pantalons habillés par style", () => {
  it("couverture par style et par genre", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const pool = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    const estChemise = (p: CatalogItem) => p.cat === "haut" && /chemise|blouse/i.test(`${p.subtype ?? ""} ${p.name}`);
    const estPantalon = (p: CatalogItem) => p.cat === "pantalon";
    const habille = (p: CatalogItem) => formalityOf(p) >= 4;
    const pourGenre = (p: CatalogItem, g: string) => !p.genre || p.genre === g || p.genre === "unisexe";
    const desc = (p: CatalogItem) => `#${p.id} ${p.name} (${p.season}, ${(p.styleTags ?? []).join("/")})`;
    for (const g of ["homme", "femme"]) {
      console.log(`\n══════ ${g.toUpperCase()}`);
      for (const label of Object.values(STYLE_ID_TO_CATALOG_LABEL)) {
        if (!label) continue;
        const duStyle = pool.filter((p) => pourGenre(p, g) && habille(p) && styleFit(p, label));
        const ch = duStyle.filter(estChemise);
        const pa = duStyle.filter(estPantalon);
        console.log(`  ${label.padEnd(16)} chemises ${ch.length} · pantalons ${pa.length}${ch.length ? ` | ${ch.map(desc).join(" ; ")}` : ""}${pa.length ? ` | ${pa.map(desc).join(" ; ")}` : ""}`);
      }
      const toutes = pool.filter((p) => pourGenre(p, g) && habille(p));
      console.log(`  — candidates ${g} (toutes styles) : chemises ${toutes.filter(estChemise).map(desc).join(" ; ") || "aucune"}`);
      console.log(`  — candidates ${g} (toutes styles) : pantalons ${toutes.filter(estPantalon).map(desc).join(" ; ") || "aucun"}`);
    }
  });
});
