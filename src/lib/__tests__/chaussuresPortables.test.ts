import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { estSandaleNoireAtalons } from "../logic";
import { composeWardrobePool } from "../selectors";
import type { CategoryKey, Item, ShoeType } from "../types";

// Des chaussures PORTABLES (11/12/2026, signalé : un compte dont la tenue du jour partait sans chaussures). Les chaussures du dressing
// remplacent celles de la capsule ; quand aucune paire du dressing n'est portable ce jour-là, la capsule reprend la catégorie.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, ...over }) as Item;
const CATS: CategoryKey[] = ["robe", "jean", "chaussures"];
const hiver = weatherForDay(6, "Nuageux", "Hiver");
const CAPSULE: Item[] = [p(5001, "chaussures", "Ballerines", { shoeType: "Ballerines" as ShoeType }), p(5002, "jean", "Jean droit")];
const CUISSARDES = p(1, "chaussures", "Cuissarde", { shoeType: "Bottes" as ShoeType, saisons: ["Automne", "Hiver"] });
const SANDALES_ETE = p(2, "chaussures", "Sandales rouges à talons", { shoeType: "Sandales à talons" as ShoeType, color: "Rouge", season: "Printemps / Été", saisons: ["Printemps", "Été"] });
const ROBE_COURTE_ETE = p(3, "robe", "Robe courte fleurie", { longueur: "courte", season: "Printemps / Été", saisons: ["Printemps", "Été"] } as Partial<Item>);

const chaussures = (items: Item[], portables: boolean, festives = false) =>
  composeWardrobePool(items, CAPSULE, CATS, { completerPourOccasion: "quotidien", saison: hiver, temperature: hiver.temp, chaussuresPortables: portables, sandalesNoiresFestives: festives })
    .filter((i) => i.cat === "chaussures")
    .map((i) => i.id);

describe("des chaussures portables", () => {
  it("le cas signalé : cuissardes sans bas court de saison et sandales d'été → les chaussures de la capsule", () => {
    const dressing = [CUISSARDES, SANDALES_ETE, ROBE_COURTE_ETE];
    expect(chaussures(dressing, false)).toEqual([1, 2]);
    expect(chaussures(dressing, true)).toEqual([5001]);
  });

  it("une paire portable du dressing garde la catégorie", () => {
    const bottines = p(4, "chaussures", "Bottines noires", { shoeType: "Bottines" as ShoeType });
    expect(chaussures([bottines, SANDALES_ETE], true)).toEqual([4, 2]);
  });

  it("des cuissardes avec une jupe courte de saison restent portables", () => {
    const jupe = p(5, "robe", "Robe courte en maille", { longueur: "courte", saisons: ["Automne", "Hiver"] } as Partial<Item>);
    expect(chaussures([CUISSARDES, jupe], true)).toEqual([1]);
  });

  it("des sandales à talons noires : portables pour une fête en intérieur seulement", () => {
    const noires = p(6, "chaussures", "Sandales noires à talons", { shoeType: "Sandales à talons" as ShoeType, season: "Printemps / Été", saisons: ["Printemps", "Été"] });
    expect(estSandaleNoireAtalons(noires)).toBe(true);
    expect(estSandaleNoireAtalons(SANDALES_ETE)).toBe(false);
    expect(chaussures([noires], true)).toEqual([5001]);
    // Gardées pour une fête (la capsule peut les compléter, le moteur choisit) ; écartées sinon.
    expect(chaussures([noires], true, true)).toContain(6);
  });

  it("en soirée, des sandales à talons NOIRES du dressing restent portables l'hiver pour une femme (R-B22 bis) ; les rouges, non", () => {
    const noires = p(6, "chaussures", "Sandales noires à talons", { shoeType: "Sandales à talons" as ShoeType, season: "Printemps / Été", saisons: ["Printemps", "Été"] });
    const soiree = (items: Item[]) =>
      composeWardrobePool(items, CAPSULE, CATS, { completerPourOccasion: "soiree", saison: hiver, temperature: hiver.temp, chaussuresPortables: true, genre: "femme" })
        .filter((i) => i.cat === "chaussures")
        .map((i) => i.id);
    expect(soiree([CUISSARDES, noires])).toContain(6);
    expect(soiree([CUISSARDES, SANDALES_ETE])).toEqual([5001]);
  });
});
