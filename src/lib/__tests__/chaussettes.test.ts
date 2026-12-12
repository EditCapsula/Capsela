import { describe, expect, it } from "vitest";
import { estChaussettes } from "../attributes";
import { chaussettesAssociees } from "../logic";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-S41 — des chaussettes qui apportent quelque chose au style (11/12/2026). Les associations, une par une ; l'aléa fixé à 0 (toujours).

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, ...over }) as Item;
const chaussette = (id: number, name: string) => p(id, "accessoire", name, { accessoireType: "Chaussettes hautes" });
const POOL = [
  chaussette(1, "Chaussettes fines noires"),
  chaussette(2, "Chaussettes fines en lurex"),
  chaussette(3, "Chaussettes blanches côtelées"),
  chaussette(4, "Chaussettes à paillettes argentées"),
  chaussette(5, "Chaussettes en laine côtelée écru"),
  chaussette(6, "Chaussettes à rayures multicolores"),
  chaussette(7, "Chaussettes à motif jacquard d'hiver"),
];
const soulier = (type: ShoeType, name = String(type)) => p(50, "chaussures", name, { shoeType: type });
const PANTALON = p(20, "pantalon", "Pantalon droit noir");
const CIGARETTE = p(21, "pantalon", "Pantalon cigarette");
const LARGE = p(22, "pantalon", "Pantalon large");
const JUPE_LONGUE = p(23, "jupe", "Jupe longue", { longueur: "longue" });
const JUPE = p(24, "jupe", "Jupe midi");

const asso = (chaussure: Item, tenue: Item[], o: { gender?: "femme" | "homme"; temp?: number; occasion?: OccasionKey; festif?: boolean; pool?: Item[] } = {}) =>
  chaussettesAssociees({ chaussure, tenue, pool: o.pool ?? POOL, gender: o.gender ?? "femme", temp: o.temp ?? 6, occasion: o.occasion ?? "quotidien", interieurFestif: o.festif, alea: () => 0 })?.name ?? null;

describe("R-S41 — les associations de chaussettes", () => {
  it("reconnaît des chaussettes", () => {
    expect(estChaussettes(chaussette(1, "Chaussettes fines noires"))).toBe(true);
    expect(estChaussettes(p(2, "accessoire", "Mi-bas noirs"))).toBe(true);
    expect(estChaussettes(p(3, "accessoire", "Collants opaques", { accessoireType: "Collants" }))).toBe(false);
  });

  it("jamais avec des collants (12/12/2026) : ni en soirée de fêtes, ni avec des bottines et une jupe", () => {
    const collants = p(30, "accessoire", "Collants opaques noirs", { accessoireType: "Collants" });
    expect(asso(soulier("Mocassins"), [JUPE, collants], { festif: true, occasion: "soiree" })).toBeNull();
    expect(asso(soulier("Bottines"), [JUPE, collants])).toBeNull();
    expect(asso(soulier("Bottines"), [JUPE])).not.toBeNull();
  });

  it("1. sandales à talons l'hiver avec un pantalon : des chaussettes fines, en lurex le soir ; jamais avec une jupe ni à 18°", () => {
    expect(asso(soulier("Sandales à talons"), [PANTALON])).toBe("Chaussettes fines noires");
    expect(asso(soulier("Sandales à talons"), [PANTALON], { occasion: "soiree" })).toBe("Chaussettes fines en lurex");
    expect(asso(soulier("Sandales à talons"), [JUPE])).toBeNull();
    expect(asso(soulier("Sandales à talons"), [PANTALON], { temp: 18 })).toBeNull();
  });

  it("2. soirée de fêtes, mocassins : paillettes pour une femme, jacquard pour un homme", () => {
    expect(asso(soulier("Mocassins"), [PANTALON], { festif: true, occasion: "soiree" })).toMatch(/paillettes|lurex/);
    expect(asso(soulier("Derbies"), [PANTALON], { festif: true, occasion: "soiree", gender: "homme" })).toBe("Chaussettes à motif jacquard d'hiver");
  });

  it("3. mocassins et pantalon cigarette : chaussettes blanches ; pas avec un pantalon droit long", () => {
    expect(asso(soulier("Mocassins"), [CIGARETTE])).toBe("Chaussettes blanches côtelées");
    expect(asso(soulier("Mocassins"), [PANTALON], { pool: POOL.filter((c) => !/rayure/.test(c.name)) })).toBeNull();
  });

  it("4. mules et pantalon large ou jupe longue : la laine côtelée", () => {
    expect(asso(soulier("Mules"), [LARGE], { temp: 18 })).toBe("Chaussettes en laine côtelée écru");
    expect(asso(soulier("Mules"), [JUPE_LONGUE], { temp: 18 })).toBe("Chaussettes en laine côtelée écru");
  });

  it("5. des chaussettes originales (créatif) avec des baskets ou des ballerines", () => {
    expect(asso(soulier("Baskets"), [PANTALON])).toBe("Chaussettes à rayures multicolores");
    expect(asso(soulier("Ballerines"), [JUPE])).toBe("Chaussettes à rayures multicolores");
  });

  const SANS_ORIGINALES = POOL.filter((c) => !/rayure/.test(c.name));
  it("6. ballerines ou escarpins avec un pantalon (femme) : des chaussettes fines, en lurex le soir ; pas avec une jupe ni pour un homme", () => {
    expect(asso(soulier("Ballerines"), [PANTALON], { pool: SANS_ORIGINALES })).toBe("Chaussettes fines noires");
    expect(asso(soulier("Escarpins"), [CIGARETTE], { occasion: "soiree", pool: SANS_ORIGINALES })).toBe("Chaussettes fines en lurex");
    expect(asso(soulier("Escarpins"), [JUPE], { pool: SANS_ORIGINALES })).toBeNull();
    expect(asso(soulier("Escarpins"), [PANTALON], { gender: "homme", pool: SANS_ORIGINALES })).toBeNull();
  });

  it("7 et 8. bottines avec une jupe : laine côtelée ou chaussettes originales ; rien avec un pantalon", () => {
    expect(asso(soulier("Bottines"), [JUPE], { pool: SANS_ORIGINALES })).toBe("Chaussettes en laine côtelée écru");
    expect(asso(soulier("Bottines"), [JUPE], { pool: POOL.filter((c) => !/laine/.test(c.name)) })).toBe("Chaussettes à rayures multicolores");
    expect(asso(soulier("Bottines"), [JUPE])).toMatch(/laine|rayures/);
  });

  it("une association désactivée pour la mesure ne s'applique plus", () => {
    const r = chaussettesAssociees({ chaussure: soulier("Bottines"), tenue: [JUPE], pool: POOL, gender: "femme", temp: 6, occasion: "quotidien", alea: () => 0, sauf: [7, 8] });
    expect(r).toBeNull();
  });

  it("hors de ces cas, aucune chaussette", () => {
    expect(asso(soulier("Bottines"), [PANTALON])).toBeNull();
    expect(asso(soulier("Escarpins"), [JUPE], { occasion: "soiree" })).toBeNull();
    // Sans chaussettes du style dans le pool, rien.
    expect(asso(soulier("Baskets"), [PANTALON], { pool: [] })).toBeNull();
  });
});
