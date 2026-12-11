import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog";
import { computeDefaultCapsule, representativeWeatherFor } from "../capsule";
import { EMPTY_PROFILE } from "../profile";
import { etatPiece, marqueDePiece, parMarque, presenceEnCapsules, resumerPresence, type PiecePartenaire } from "../adminPartenaires";

// Les pièces partenaires dans l'administration (11/12/2026).
const piece = (id: number, name: string, lien: string, o: Partial<PiecePartenaire> = {}): PiecePartenaire => ({
  id, name, genre: "femme", category: null, url_image: null, affiliate_image_url: null, lien_affiliation: lien, affiliation_disponible: true, frozen: false, ...o,
});
const MAC = "https://www.awin1.com/cread.php?awinmid=116483&awinaffid=1&ued=x";
const STREET = "https://www.awin1.com/pclick.php?p=1&a=1&m=13254";

describe("pièces partenaires dans l'administration", () => {
  it("reconnaît la marque du lien, sinon « Autre lien »", () => {
    expect(marqueDePiece(MAC)).toBe("Mac Alyster");
    expect(marqueDePiece(STREET)).toBe("Street One");
    expect(marqueDePiece("https://exemple.com/produit")).toBe("Autre lien");
  });

  it("dit l'état : gelée d'abord, puis épuisée, sinon en stock", () => {
    expect(etatPiece({ frozen: true, affiliation_disponible: false })).toBe("gelee");
    expect(etatPiece({ frozen: false, affiliation_disponible: false })).toBe("epuisee");
    expect(etatPiece({ frozen: false, affiliation_disponible: null })).toBe("en_stock");
  });

  it("regroupe par marque, marques et pièces dans l'ordre alphabétique", () => {
    const g = parMarque([piece(1, "Sac", STREET), piece(2, "Bottines", MAC), piece(3, "Pull", STREET), piece(4, "Anorak", STREET)]);
    expect(g.map((x) => x.marque)).toEqual(["Mac Alyster", "Street One"]);
    expect(g[1].pieces.map((p) => p.name)).toEqual(["Anorak", "Pull", "Sac"]);
  });

  it("retrouve une pièce dans la capsule de référence qui la contient, et nulle part ailleurs à tort", () => {
    const capsule = computeDefaultCapsule({ ...EMPTY_PROFILE, gender: "femme", styles: ["minimaliste"] }, representativeWeatherFor("Hiver"), [], "Hiver", CATALOG);
    const dedans = capsule[0];
    expect(dedans).toBeDefined();
    const presences = presenceEnCapsules([{ id: dedans!.id, genre: "femme" }], CATALOG).get(dedans!.id)!;
    expect(presences).toContainEqual({ genre: "femme", style: "minimaliste", saison: "Hiver" });
    expect(presences.every((p) => p.genre === "femme")).toBe(true);
  });

  it("résume la présence par style, saisons dans l'ordre de l'année", () => {
    expect(resumerPresence([
      { genre: "femme", style: "minimaliste", saison: "Hiver" },
      { genre: "femme", style: "minimaliste", saison: "Automne" },
      { genre: "femme", style: "boheme", saison: "Été" },
    ])).toEqual(["Minimaliste : Automne, Hiver", "Bohème : Été"]);
  });
});
