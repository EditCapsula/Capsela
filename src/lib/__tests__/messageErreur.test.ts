import { describe, expect, it } from "vitest";
import { estErreurReseau, messageErreurDressing } from "../messageErreur";

describe("messages d'erreur du dressing", () => {
  it("dit l'action en clair, jamais l'erreur technique", () => {
    const m = messageErreurDressing("insertDressingItem", { code: "23514", message: "new row for relation violates check constraint" });
    expect(m).toBe("Ta pièce n'a pas pu être ajoutée. Réessaie dans un instant.");
    expect(m).not.toMatch(/23514|constraint|insertDressingItem/);
  });

  it("distingue le port d'une pièce des autres modifications", () => {
    expect(messageErreurDressing("updateDressingItemWorn", new Error("x"))).toMatch(/^Ce que tu as porté/);
    expect(messageErreurDressing("updateDressingItemSaisons", new Error("x"))).toMatch(/^Ta modification/);
  });

  it("une coupure réseau invite à vérifier la connexion", () => {
    expect(estErreurReseau(new TypeError("Load failed"))).toBe(true);
    expect(estErreurReseau(new TypeError("Failed to fetch"))).toBe(true);
    expect(estErreurReseau({ code: "23514" })).toBe(false);
    expect(messageErreurDressing("insertSavedLook", new TypeError("Failed to fetch"))).toBe("Ton look n'a pas pu être enregistré. Vérifie ta connexion, puis réessaie.");
  });

  it("un appel inconnu reçoit un message général", () => {
    expect(messageErreurDressing("autreChose", null)).toBe("Une action n'a pas pu aboutir. Réessaie dans un instant.");
  });
});
