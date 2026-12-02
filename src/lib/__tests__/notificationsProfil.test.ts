import { describe, expect, it } from "vitest";
import { notificationsDuProfilAPurger, notifProfilACompleter, type NotificationCapsela } from "../centreNotifications";

// LES NOTIFICATIONS DU PROFIL, PERSONNALISÉES (02/12/2026, arbitré : un titre par sujet, une seule à la fois, et ce qu'elle change).
describe("les notifications du profil", () => {
  it("un titre par sujet ; une clé inconnue garde le titre d'origine", () => {
    expect(notifProfilACompleter("palette", "m").titre).toBe("Tes couleurs préférées");
    expect(notifProfilACompleter("tailles", "m").titre).toBe("Tes tailles");
    expect(notifProfilACompleter("inconnue", "m").titre).toBe("Ton profil à compléter");
  });
  it("le nombre réel de pièces de la capsule, seulement pour ce qui l'oriente", () => {
    expect(notifProfilACompleter("palette", "m", 23).message).toBe("Choisis tes couleurs préférées : elles orientent le choix des 23 pièces de ta capsule, et tes tenues.");
    expect(notifProfilACompleter("coupes", "m", 23).message).toContain("23 pièces de ta capsule");
    expect(notifProfilACompleter("tailles", "Ajoute ta taille de haut.", 23).message).toBe("Ajoute ta taille de haut.");
  });
  it("sans capsule connue, aucun chiffre : le message d'origine", () => {
    expect(notifProfilACompleter("palette", "Choisis tes couleurs.", 0).message).toBe("Choisis tes couleurs.");
    expect(notifProfilACompleter("palette", "Choisis tes couleurs.").message).toBe("Choisis tes couleurs.");
  });
  it("une seule à la fois : les autres notifications du profil sont à retirer, pas les autres catégories", () => {
    const n = (cle: string, type: NotificationCapsela["type"]) =>
      ({ id: cle, cle, type, categorie: "conseils", titre: "", message: "", cible: null, lue: false, creeeLe: "" }) as NotificationCapsela;
    const liste = [n("profil:palette", "profil_a_completer"), n("profil:coupes", "profil_a_completer"), n("alerte_meteo:1", "alerte_meteo")];
    expect(notificationsDuProfilAPurger(liste, "coupes")).toEqual(["profil:palette"]);
    expect(notificationsDuProfilAPurger(liste, null)).toEqual(["profil:palette", "profil:coupes"]);
  });
});
