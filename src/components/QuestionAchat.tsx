"use client";

import { useEffect, useSyncExternalStore } from "react";
import BottomSheet from "@/components/BottomSheet";
import Button from "@/components/Button";
import { afficherToast } from "@/components/ToastCapsela";
import { lireReponsesAchat, noterReponseAchat } from "@/lib/reponsesAchat";
import { avecRappel, ecrireRappelsAchat, lireRappelsAchat, rappelEchu, sansRappel } from "@/lib/rappelsAchat";
import { useCapsela } from "@/lib/store";
import type { Item } from "@/lib/types";

/*
 * « AS-TU ACHETÉ CETTE PIÈCE ? » (03/12/2026, demandé : « lorsque l'application détecte un clic sur le bouton Acheter pour un produit
 * spécifique, l'application demande confirmation à l'utilisateur : as-tu acheté cette pièce ? Si oui, redirection vers le dressing avec
 * les infos pré-remplies ; si non, validation de la prise en compte de la réponse »).
 *
 * DEUX JOURS PLUS TARD, AVEC LA PHOTO (06/12/2026, demandé : « il faut temporiser à 2 jours cette alerte, et afficher la photo sur
 * laquelle l'utilisateur a cliqué pour le lui rappeler ») : le clic note un rappel sur l'appareil (rappelsAchat.ts) ; la question
 * revient à l'ouverture de l'app, ou quand elle redevient visible, une fois le délai passé.
 *   · Oui : le formulaire d'ajout s'ouvre, prérempli avec la pièce (startReplace, comme « Je possède déjà cette pièce ») ; enregistrée,
 *     la pièce rejoint le dressing et l'app revient au Dressing.
 *   · Pas encore : la réponse est notée (reponsesAchat.ts) et l'app le confirme.
 * Fermer la feuille sans répondre ne note aucune réponse, mais retire le rappel : il ne revient pas à chaque ouverture.
 * Un petit magasin externe, comme FeuillePieceGlobale : une seule feuille, montée par App.
 */

interface Question {
  piece: Item;
  image: string | null;
}
let ouverte: Question | null = null;
const abonnes = new Set<() => void>();
const publier = (q: Question | null) => {
  ouverte = q;
  abonnes.forEach((f) => f());
};
const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
};

/** À appeler au clic sur « Acheter » (sans empêcher l'ouverture du lien) : la question reviendra dans deux jours. */
export function signalerAchat(piece: Item): void {
  const image = piece.photoUrl || piece.affiliateImageUrl || piece.imageUrl || null;
  ecrireRappelsAchat(avecRappel(lireRappelsAchat(), { id: piece.id, nom: piece.name, image, le: new Date().toISOString() }));
}

export default function QuestionAchat() {
  const { state, vestiairePool, actions } = useCapsela();
  const question = useSyncExternalStore(abonner, () => ouverte, () => null);
  const piece = question?.piece ?? null;

  // Le rappel échu, s'il y en a un : à l'ouverture, au retour dans l'app, et quand le catalogue ou le dressing arrive. La pièce est
  // retrouvée parmi le dressing et le catalogue (CLAUDE.md : jamais wardrobePool) ; disparue, son rappel s'efface.
  const nbPieces = state.items.length + vestiairePool.length;
  useEffect(() => {
    const verifier = () => {
      if (ouverte || document.visibilityState === "hidden" || nbPieces === 0) return;
      const rappels = lireRappelsAchat();
      const r = rappelEchu(rappels, new Date(), lireReponsesAchat());
      if (!r) return;
      const trouvee = [...state.items, ...vestiairePool].find((i) => i.id === r.id);
      if (!trouvee) {
        ecrireRappelsAchat(sansRappel(rappels, r.id));
        return;
      }
      publier({ piece: trouvee, image: r.image ?? trouvee.photoUrl ?? trouvee.imageUrl ?? null });
    };
    verifier();
    document.addEventListener("visibilitychange", verifier);
    return () => document.removeEventListener("visibilitychange", verifier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nbPieces]);

  const fermer = () => {
    if (piece) ecrireRappelsAchat(sansRappel(lireRappelsAchat(), piece.id));
    publier(null);
  };

  return (
    <BottomSheet title="As-tu acheté cette pièce ?" open={Boolean(piece)} onClose={fermer}>
      {piece && (
        <>
          {question?.image && (
            <div className="mx-auto w-[132px] h-[160px] rounded-tuile bg-photo-bg flex items-center justify-center overflow-hidden mb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={question.image} alt={piece.name} className="max-w-full max-h-full object-contain" />
            </div>
          )}
          <p className="text-[13px] text-ink-soft leading-[1.5]">
            {piece.name} : si tu l&apos;as achetée, ajoute-la à ton dressing pour que Capsela l&apos;utilise dans tes tenues.
          </p>
          <Button
            variante="principal"
            className="mt-5"
            onClick={() => {
              noterReponseAchat(piece.id, "oui");
              fermer();
              actions.startReplace(piece, "wardrobe");
            }}
          >
            Oui, l&apos;ajouter à mon dressing
          </Button>
          <Button
            variante="contour"
            className="mt-[10px]"
            onClick={() => {
              noterReponseAchat(piece.id, "non");
              fermer();
              afficherToast("C'est noté, merci.");
            }}
          >
            Non, pas encore
          </Button>
        </>
      )}
    </BottomSheet>
  );
}
