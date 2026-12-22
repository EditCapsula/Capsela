import { describe, expect, it } from "vitest";
import { buildHeroImagePrompt } from "../../../supabase/functions/_shared/heroPrompt";
import { buildImagePrompt, type VestiaireRow } from "../../../supabase/functions/_shared/imagePrompt";

// La photo de catalogue des collants : entière, et d'une opacité qui suit les deniers (22/12/2026, signalé : pieds coupés sur l'accueil,
// puis un 15–20 DEN régénéré presque opaque).

const piece = (over: Partial<VestiaireRow> = {}): VestiaireRow => ({
  id: 496, name: "Collants fins transparents 15–20 DEN", category: "accessoires", sous_type: "Collants", couleur_dominante: "Noir", matiere: "Nylon", genre: "femme", coupe: null, ...over,
});
const MARGE = /visually tall\/long garment/;
const PIEDS = /both complete feet/;

describe("prompt : les collants", () => {
  it("demande la marge des pièces longues et les pieds entiers", () => {
    const p = buildImagePrompt(piece()).prompt;
    expect(p).toMatch(MARGE);
    expect(p).toMatch(PIEDS);
  });
  it.each([
    ["Collants fins transparents 15–20 DEN", /^Sheer, transparent/m],
    ["Collants semi-opaques 30–40 DEN", /^Semi-opaque/m],
    ["Collants opaques 60–80 DEN", /^Opaque/m],
    ["Collants thermiques 100+ DEN", /^Very opaque/m],
    ["Collants", /^Keep the exact opacity/m],
  ])("%s : l'opacité suit les deniers, comme dans le visuel posé", (name, attendu) => {
    expect(buildImagePrompt(piece({ name })).prompt).toMatch(attendu);
    expect(buildHeroImagePrompt(piece({ name })).prompt).toMatch(attendu);
  });
  it("ne change rien aux autres accessoires, chaussettes hautes comprises", () => {
    for (const sous_type of ["Ceinture", "Chaussettes hautes", "Bonnet"]) {
      const p = buildImagePrompt(piece({ name: sous_type, sous_type })).prompt;
      expect(p).not.toMatch(MARGE);
      expect(p).not.toMatch(PIEDS);
      expect(p).not.toMatch(/opaque|opacity/i);
    }
  });
});
