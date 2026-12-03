import { describe, expect, it } from "vitest";
import { avecReponse, MAX_REPONSES_ACHAT } from "../reponsesAchat";

// 03/12/2026 : « As-tu acheté cette pièce ? » (QuestionAchat.tsx).

describe("réponses à « As-tu acheté cette pièce ? »", () => {
  it("garde la dernière réponse par pièce", () => {
    const r = avecReponse(avecReponse({}, 12, "non", "2026-12-01T10:00:00Z"), 12, "oui", "2026-12-03T10:00:00Z");
    expect(r).toEqual({ "12": { reponse: "oui", le: "2026-12-03T10:00:00Z" } });
  });

  it("au plus MAX_REPONSES_ACHAT pièces, les plus récentes", () => {
    let r = {};
    for (let i = 0; i < MAX_REPONSES_ACHAT + 5; i++) r = avecReponse(r, i, "non", new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString());
    expect(Object.keys(r)).toHaveLength(MAX_REPONSES_ACHAT);
    expect(r).not.toHaveProperty("0");
    expect(r).toHaveProperty(String(MAX_REPONSES_ACHAT + 4));
  });
});
