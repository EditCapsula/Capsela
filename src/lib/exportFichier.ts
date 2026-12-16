import { estNatif } from "./authNatif";
import { estAnnulation } from "./partageNatif";

/**
 * ENREGISTRER UN FICHIER TEXTE (16/12/2026, export CSV du catalogue, adminCatalogueFiltres.ts). Dans un navigateur, un téléchargement
 * ordinaire. Dans l'app iOS et Android, la vue web ne traite pas un lien de téléchargement sur une adresse blob : le fichier est déposé
 * dans le cache de l'app (@capacitor/filesystem), puis la feuille de partage du téléphone s'ouvre (@capacitor/share) pour l'envoyer
 * ou l'enregistrer dans Fichiers ou Drive — le même chemin que le partage d'une tenue (partageNatif.ts).
 *
 * Ne lève jamais : « annule » quand la feuille est refermée sans choix, « echec » sinon.
 */
export async function enregistrerFichierTexte(nom: string, contenu: string, type: string): Promise<"ok" | "annule" | "echec"> {
  if (estNatif()) {
    try {
      const { Filesystem, Directory, Encoding } = await import("@capacitor/filesystem");
      const { Share } = await import("@capacitor/share");
      const ecrit = await Filesystem.writeFile({ path: nom, data: contenu, directory: Directory.Cache, encoding: Encoding.UTF8 });
      await Share.share({ files: [ecrit.uri], dialogTitle: nom });
      return "ok";
    } catch (e) {
      return estAnnulation(e) ? "annule" : "echec";
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([contenu], { type }));
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = nom;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    // Libération différée : Safari annule le téléchargement si l'adresse est révoquée dans la foulée du clic.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return "ok";
  } catch {
    return "echec";
  }
}
