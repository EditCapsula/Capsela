import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { MATIERES } from "../attributes";
import { MATIERES_CONTRAINTE_0021, matiereEnBase } from "../dressing";

// 11/12/2026 — une jupe en velours ne s'enregistrait pas : la contrainte de dressing_items (0021) ignorait les matières élargies.
describe("matières du dressing", () => {
  it("itemToRow n'écrit qu'une matière que la contrainte d'origine accepte", () => {
    expect(matiereEnBase("Laine")).toBe("Laine");
    expect(matiereEnBase("Velours")).toBeNull();
    expect(matiereEnBase("Daim")).toBeNull();
    expect(matiereEnBase(undefined)).toBeNull();
  });

  it("la contrainte d'origine est une partie de la liste de l'app", () => {
    for (const m of MATIERES_CONTRAINTE_0021) expect(MATIERES).toContain(m);
  });

  it("la migration 0073 accepte toutes les matières que l'app propose", () => {
    const sql = readFileSync("supabase/migrations/0073_matieres_dressing.sql", "utf8");
    for (const m of MATIERES) expect(sql).toContain(`'${m}'`);
  });
});
