import { describe, expect, it } from "vitest";
import { candidatsDeRemplacement, generateOutfit } from "../logic";
import { basCourt, cuissardesPossibles, estCuissarde } from "../forme";
import { at, item } from "./fixtures";
import type { Item } from "../types";

/**
 * R-S32 (01/12/2026, signalé en capture : des cuissardes avec un pantalon noir — « Les cuissardes ne sont pas compatibles avec des
 * pantalons ! Que des shorts ou jupes ou robes courtes »). Mesuré avant / après dans la même exécution (levier cuissardesAvecToutBas),
 * sur le même pool.
 */
const T = "Automne, Hiver";
const haut = item({ id: 1, category: "hauts", name: "T-shirt blanc", sous_type: "T-shirt", couleur_dominante: "Blanc", saison_capsule: T });
const pantalon = item({ id: 2, category: "pantalon", name: "Pantalon à pinces noir", sous_type: "Pantalon", couleur_dominante: "Noir", saison_capsule: T });
const jupeMini = item({ id: 3, category: "jupe", name: "Jupe noire", sous_type: "Mini", couleur_dominante: "Noir", saison_capsule: T });
const cuissardes = item({ id: 4, category: "chaussures", name: "Cuissardes noires", sous_type: "Bottes", couleur_dominante: "Noir", saison_capsule: T });
const bottines = item({ id: 5, category: "chaussures", name: "Bottines noires", sous_type: "Bottines", couleur_dominante: "Noir", saison_capsule: T });
const pool = [haut, pantalon, jupeMini, cuissardes, bottines];

const tirages = (leviers?: { cuissardesAvecToutBas?: boolean }) => {
  const sorties: number[][] = [];
  for (let i = 0; i < 300; i++) sorties.push(generateOutfit(pool, at(12), "all", "Présentiel", "Verre", [], "femme", undefined, undefined, undefined, leviers as never).ids);
  return sorties;
};

describe("reconnaître les cuissardes et un bas court", () => {
  it("par le nom ou le type", () => {
    expect(estCuissarde({ cat: "chaussures", name: "Cuissardes en daim", subtype: undefined })).toBe(true);
    expect(estCuissarde({ cat: "chaussures", name: "Bottes", subtype: "Over the knee" })).toBe(true);
    expect(estCuissarde({ cat: "chaussures", name: "Bottes hautes", subtype: undefined })).toBe(false);
    expect(estCuissarde({ cat: "jupe", name: "Jupe cuissardes", subtype: undefined })).toBe(false);
  });
  it("short, jupe ou robe courte, combishort ; jamais un pantalon ni une longueur inconnue", () => {
    expect(basCourt({ cat: "short", name: "Short en laine", subtype: undefined, longueur: undefined })).toBe(true);
    expect(basCourt({ cat: "jupe", name: "Jupe plissée", subtype: undefined, longueur: "courte" })).toBe(true);
    expect(basCourt({ cat: "robe", name: "Robe", subtype: "Courte", longueur: undefined })).toBe(true);
    expect(basCourt({ cat: "combinaison", name: "Combishort", subtype: "Combishort", longueur: undefined })).toBe(true);
    expect(basCourt({ cat: "jupe", name: "Jupe plissée", subtype: undefined, longueur: undefined })).toBe(false);
    expect(basCourt({ cat: "robe", name: "Robe midi", subtype: undefined, longueur: undefined })).toBe(false);
    expect(basCourt({ cat: "pantalon", name: "Pantalon court", subtype: undefined, longueur: undefined })).toBe(false);
  });
  it("toutes les pièces qui couvrent les jambes doivent être courtes, et il en faut une", () => {
    expect(cuissardesPossibles([jupeMini])).toBe(true);
    expect(cuissardesPossibles([jupeMini, pantalon])).toBe(false);
    expect(cuissardesPossibles([haut])).toBe(false);
  });
});

describe("le moteur : des cuissardes avec un bas court seulement", () => {
  it("avant / après, même pool, 300 tirages", () => {
    const avec = (ids: number[], bas: number) => ids.includes(cuissardes.id) && ids.includes(bas);
    const avant = tirages({ cuissardesAvecToutBas: true }).filter((ids) => avec(ids, pantalon.id)).length;
    const apres = tirages().filter((ids) => avec(ids, pantalon.id)).length;
    expect(avant).toBeGreaterThan(0);
    expect(apres).toBe(0);
  });
  it("les cuissardes restent proposées avec la jupe courte, et le pantalon garde des chaussures", () => {
    const sorties = tirages();
    expect(sorties.some((ids) => ids.includes(cuissardes.id) && ids.includes(jupeMini.id))).toBe(true);
    expect(sorties.filter((ids) => ids.includes(pantalon.id)).every((ids) => ids.includes(bottines.id))).toBe(true);
  });
});

describe("Remplacer : symétrique du tirage", () => {
  it("les chaussures d'une tenue avec un pantalon : jamais les cuissardes", () => {
    const c = candidatsDeRemplacement([haut, pantalon, bottines] as Item[], pool as Item[], bottines.id, "chaussures", "quotidien");
    expect(c.map((i) => i.id)).not.toContain(cuissardes.id);
  });
  it("les chaussures d'une tenue avec une jupe courte : les cuissardes sont proposées", () => {
    const c = candidatsDeRemplacement([haut, jupeMini, bottines] as Item[], pool as Item[], bottines.id, "chaussures", "quotidien");
    expect(c.map((i) => i.id)).toContain(cuissardes.id);
  });
  it("le bas d'une tenue qui garde des cuissardes : jamais le pantalon", () => {
    const c = candidatsDeRemplacement([haut, jupeMini, cuissardes] as Item[], pool as Item[], jupeMini.id, "jupe", "quotidien");
    expect(c.map((i) => i.id)).not.toContain(pantalon.id);
  });
});
