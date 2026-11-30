import { describe, expect, it } from "vitest";
import { lookContreLaMeteo, piecesContreLaMeteo } from "../meteoDuLook";
import { selonLaMeteo, type ValiseDuJourConsulte } from "../valiseDuJour";
import type { Item } from "../types";

/**
 * UN LOOK DÉJÀ COMPOSÉ CONTREDIT-IL LA MÉTÉO DU JOUR ? (30/11/2026, signalé : jupe, débardeur et sandales de la valise « Italie » par 4°.)
 * Les règles dures du moteur, relues à l'identique : rien de plus.
 */
const piece = (id: number, cat: Item["cat"], extra: Partial<Item> = {}): Item => ({ id, cat, name: `Pièce ${id}`, ...extra }) as Item;
const debardeur = piece(1, "haut", { meteoMinTemp: 20 });
const jupe = piece(2, "jupe", { meteoMinTemp: 18 });
const sandales = piece(3, "chaussures", { shoeType: "Sandales" });
const sac = piece(4, "sac");
const pull = piece(5, "pull");
const jean = piece(6, "jean");
const bottines = piece(7, "chaussures", { shoeType: "Bottines" });
const short = piece(8, "short");
const manteauHiver = piece(9, "manteau", { meteoMaxTemp: 12 });
const FROID = { temp: 4, label: "Nuageux" };
const DOUX = { temp: 24, label: "Ensoleillé" };

describe("piecesContreLaMeteo", () => {
  it("par 4° : les sandales (chaussures d'été) ; le débardeur et la jupe restent, le moteur les compense", () => {
    expect(piecesContreLaMeteo([debardeur, jupe, sandales, sac], FROID).map((i) => i.id)).toEqual([3]);
  });
  it("un look d'hiver par 4° : rien à redire", () => {
    expect(lookContreLaMeteo([pull, jean, bottines, sac], FROID)).toBe(false);
  });
  it("le short à 22° ou moins, la borne maximale dépassée, les chaussures ouvertes sous la pluie", () => {
    expect(lookContreLaMeteo([short], { temp: 22, label: "Ensoleillé" })).toBe(true);
    expect(lookContreLaMeteo([short], DOUX)).toBe(false);
    expect(lookContreLaMeteo([manteauHiver], { temp: 15, label: "Nuageux" })).toBe(true);
    expect(lookContreLaMeteo([sandales], { temp: 26, label: "Pluie" })).toBe(true);
    expect(lookContreLaMeteo([sandales], DOUX)).toBe(false);
  });
});

describe("selonLaMeteo (A)", () => {
  const pool = [debardeur, jupe, sandales, sac, pull, jean, bottines];
  const plan = (ids: number[], moment: "Toute la journée" | "Soirée") => ({ id: `valise:v:2026-11-30:${moment}`, jour: "2026-11-30", moment, occasion: "quotidien", sousChoix: null, lieu: "Rome", typeLieu: null, dressingSeul: false, pieceIds: ids, temp: null, weatherLabel: null }) as ValiseDuJourConsulte["journee"];
  const c = {
    valise: {} as ValiseDuJourConsulte["valise"],
    numero: 8,
    journee: plan([1, 2, 3, 4], "Toute la journée"),
    soir: plan([5, 6, 7, 4], "Soirée"),
    libelleJournee: "Plage",
    libelleSoir: "Restaurant",
    looks: [
      { ids: [1, 2, 3, 4], occasion: "quotidien", occasions: ["quotidien"], libelle: "Plage" },
      { ids: [5, 6, 7, 4], occasion: "quotidien", occasions: ["quotidien"], libelle: "Balade" },
    ],
  } as unknown as ValiseDuJourConsulte;
  it("par 4° : le look d'été n'est plus la tenue du jour ni une proposition ; le look d'hiver reste", () => {
    const r = selonLaMeteo(c, pool, FROID);
    expect(r.journee).toBeNull();
    expect(r.libelleJournee).toBeNull();
    expect(r.soir?.pieceIds).toEqual([5, 6, 7, 4]);
    expect(r.looks.map((l) => l.libelle)).toEqual(["Balade"]);
  });
  it("par 24° : rien ne change", () => {
    const r = selonLaMeteo(c, pool, DOUX);
    expect(r.journee?.pieceIds).toEqual([1, 2, 3, 4]);
    expect(r.looks).toHaveLength(2);
  });
});
