"use client";

import { useEffect, useSyncExternalStore } from "react";
import BottomSheet from "@/components/BottomSheet";
import Button from "@/components/Button";
import { afficherToast } from "@/components/ToastCapsela";
import { noterReponseAchat } from "@/lib/reponsesAchat";
import { useCapsela } from "@/lib/store";
import type { Item } from "@/lib/types";

/*
 * « AS-TU ACHETÉ CETTE PIÈCE ? » (03/12/2026, demandé : « lorsque l'application détecte un clic sur le bouton Acheter pour un produit
 * spécifique, l'application demande confirmation à l'utilisateur : as-tu acheté cette pièce ? Si oui, redirection vers le dressing avec
 * les infos pré-remplies ; si non, validation de la prise en compte de la réponse »).
 *
 * Le lien « Acheter » s'ouvre normalement (onglet ou navigateur du téléphone) ; la question attend le RETOUR dans l'app : l'app est
 * redevenue visible après avoir été quittée, ou, si elle ne l'a jamais été (lien ouvert dans la même vue), au bout d'un court délai.
 *   · Oui : le formulaire d'ajout s'ouvre, prérempli avec la pièce (startReplace, comme « Je possède déjà cette pièce ») ; enregistrée,
 *     la pièce rejoint le dressing et l'app revient au Dressing.
 *   · Pas encore : la réponse est notée (reponsesAchat.ts) et l'app le confirme.
 * Fermer la feuille sans répondre ne note rien. Un petit magasin externe, comme FeuillePieceGlobale : une seule feuille, montée par App.
 */

let enAttente: Item | null = null;
let ouverte: Item | null = null;
const abonnes = new Set<() => void>();
const publier = (it: Item | null) => {
  ouverte = it;
  abonnes.forEach((f) => f());
};
const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
};

/** Délai après lequel la question s'affiche si l'app n'a pas été quittée (lien ouvert dans la même vue, navigateur bloqué). */
const DELAI_SANS_DEPART_MS = 1500;
let minuteur: ReturnType<typeof setTimeout> | null = null;
let quittee = false;

function surVisibilite() {
  if (!enAttente) return;
  if (document.visibilityState === "hidden") {
    quittee = true;
    if (minuteur) clearTimeout(minuteur);
    minuteur = null;
    return;
  }
  if (quittee) poser();
}

function poser() {
  const piece = enAttente;
  enAttente = null;
  quittee = false;
  if (minuteur) clearTimeout(minuteur);
  minuteur = null;
  if (piece) publier(piece);
}

/** À appeler au clic sur « Acheter » (sans empêcher l'ouverture du lien). */
export function signalerAchat(piece: Item): void {
  enAttente = piece;
  quittee = false;
  if (minuteur) clearTimeout(minuteur);
  minuteur = setTimeout(() => {
    if (!quittee) poser();
  }, DELAI_SANS_DEPART_MS);
}

export default function QuestionAchat() {
  const { actions } = useCapsela();
  const piece = useSyncExternalStore(abonner, () => ouverte, () => null);

  useEffect(() => {
    document.addEventListener("visibilitychange", surVisibilite);
    return () => document.removeEventListener("visibilitychange", surVisibilite);
  }, []);

  const fermer = () => publier(null);

  return (
    <BottomSheet title="As-tu acheté cette pièce ?" open={Boolean(piece)} onClose={fermer}>
      {piece && (
        <>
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
