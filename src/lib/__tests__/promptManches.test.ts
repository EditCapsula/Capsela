import { describe, expect, it } from "vitest";
import { buildImagePrompt, type VestiaireRow } from "../../../supabase/functions/_shared/imagePrompt";

// Les manches et la longueur saisies l'emportent dans le prompt (16/12/2026, signalé : une robe régénérée restait à manches longues).

const robe = (over: Partial<VestiaireRow> = {}): VestiaireRow => ({
  id: 1, name: "Robe midi à manches longues", category: "robes", sous_type: "Robe", couleur_dominante: "Noir", matiere: "Crêpe", genre: "femme", coupe: null, ...over,
});

describe("prompt : manches et longueur saisies", () => {
  it("sans saisie, le nom décide comme avant", () => {
    expect(buildImagePrompt(robe()).prompt).toMatch(/long-sleeved/);
  });
  it("une saisie « sans manches » remplace les manches longues du nom", () => {
    const p = buildImagePrompt(robe({ manches: "sans" })).prompt;
    expect(p).toMatch(/sleeveless/);
    expect(p).not.toMatch(/long-sleeved/);
  });
  it("la longueur saisie remplace celle du nom, seulement pour une robe, une jupe, un manteau ou une veste", () => {
    const p = buildImagePrompt(robe({ longueur: "longue" })).prompt;
    expect(p).toMatch(/maxi-length/);
    expect(p).not.toMatch(/midi-length/);
    expect(buildImagePrompt(robe({ category: "hauts", sous_type: "T-shirt", name: "T-shirt", longueur: "longue" })).prompt).not.toMatch(/maxi-length/);
  });
});
