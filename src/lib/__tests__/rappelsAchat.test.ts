import { describe, expect, it } from "vitest";
import { DELAI_RAPPEL_ACHAT_MS, avecRappel, rappelEchu, sansRappel, type RappelAchat } from "../rappelsAchat";

const r = (id: number, le: string): RappelAchat => ({ id, nom: `Pièce ${id}`, image: null, le });

describe("rappel « As-tu acheté cette pièce ? »", () => {
  const clic = "2026-12-06T10:00:00.000Z";
  it("rien avant deux jours, le rappel ensuite", () => {
    const l = [r(1, clic)];
    expect(rappelEchu(l, new Date(Date.parse(clic) + DELAI_RAPPEL_ACHAT_MS - 1000), {})).toBeNull();
    expect(rappelEchu(l, new Date(Date.parse(clic) + DELAI_RAPPEL_ACHAT_MS), {})?.id).toBe(1);
  });
  it("une réponse donnée après le clic l'éteint ; une réponse plus ancienne non", () => {
    const apres = new Date(Date.parse(clic) + DELAI_RAPPEL_ACHAT_MS * 2);
    expect(rappelEchu([r(1, clic)], apres, { "1": { reponse: "non", le: "2026-12-07T00:00:00.000Z" } })).toBeNull();
    expect(rappelEchu([r(1, clic)], apres, { "1": { reponse: "non", le: "2026-12-01T00:00:00.000Z" } })?.id).toBe(1);
  });
  it("une pièce, un rappel : le dernier clic compte ; le plus ancien échu passe d'abord", () => {
    const l = avecRappel(avecRappel([r(1, clic)], r(2, "2026-12-05T10:00:00.000Z")), r(1, "2026-12-06T12:00:00.000Z"));
    expect(l.filter((x) => x.id === 1)).toHaveLength(1);
    expect(rappelEchu(l, new Date("2026-12-10T00:00:00.000Z"), {})?.id).toBe(2);
    expect(sansRappel(l, 2).map((x) => x.id)).toEqual([1]);
  });
});
