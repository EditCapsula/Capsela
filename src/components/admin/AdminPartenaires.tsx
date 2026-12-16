"use client";

import { useEffect, useMemo, useState } from "react";
import Card from "@/components/Card";
import { etatPiece, expliquerPiece, lirePiecesPartenaires, parMarque, phraseRaison, presenceEnCapsules, resumerPresence, type PiecePartenaire, type Presence } from "@/lib/adminPartenaires";
import { VESTIAIRE_ID_OFFSET } from "@/lib/vestiaire";
import { useCapsela } from "@/lib/store";

/*
 * LE MODULE « PIÈCES PARTENAIRES » (11/12/2026, demandé : « dans l'administration j'aimerais voir les pièces des partenaires et où elles
 * s'affichent »). Par marque : chaque pièce, son état (en stock, épuisée, gelée) et les capsules de référence où elle entre
 * (adminPartenaires.ts). En tête, les écrans de l'app qui montrent un lien partenaire — tous vérifiés dans le code le 11/12/2026, tous
 * seulement tant que la pièce est en stock (vestiaire.ts retire le lien d'une pièce épuisée).
 */

const ECRANS = [
  "Tenue du jour : la pièce suggérée par Capsela, avec «\u00a0Découvrir la pièce\u00a0»",
  "Capsule : la fiche d'une suggestion",
  "Remplacer une pièce d'une tenue : la fenêtre «\u00a0Suggestion Capsela\u00a0»",
  "La fiche d'une pièce du catalogue, et «\u00a0Des tenues avec cette pièce\u00a0»",
  "Édition des fêtes : les pièces de la tenue proposée",
];

const ETATS = {
  en_stock: { libelle: "En stock", classe: "bg-chip-soft-bg text-ink" },
  epuisee: { libelle: "Épuisée : sans lien", classe: "bg-warm-bg text-warm-text" },
  gelee: { libelle: "Gelée : invisible", classe: "bg-card text-muted-3 border border-border" },
} as const;

export function Partenaires({ onOuvrir }: { onOuvrir: (id: number) => void }) {
  const { vestiairePool, catalogueDisponible } = useCapsela();
  const [pieces, setPieces] = useState<PiecePartenaire[] | null>(null);
  const [presences, setPresences] = useState<Map<number, Presence[]> | null>(null);

  useEffect(() => {
    let annule = false;
    void lirePiecesPartenaires().then((p) => {
      if (!annule) setPieces(p);
    });
    return () => {
      annule = true;
    };
  }, []);

  // Les capsules de référence : une soixantaine de calculs du moteur, lancés après l'affichage de la liste pour ne pas la retarder.
  // Seulement sur le vrai catalogue : le catalogue de secours n'a pas les ids des pièces partenaires.
  useEffect(() => {
    if (!pieces?.length || !catalogueDisponible) return;
    const minuteur = setTimeout(() => setPresences(presenceEnCapsules(pieces.filter((p) => !p.frozen), vestiairePool)), 50);
    return () => clearTimeout(minuteur);
  }, [pieces, vestiairePool, catalogueDisponible]);

  const groupes = useMemo(() => (pieces ? parMarque(pieces) : []), [pieces]);

  if (!pieces) return <p className="text-[13px] text-muted-3 mt-[16px]">Chargement…</p>;
  if (!pieces.length) return <p className="text-[13px] text-muted-3 mt-[16px]">Aucune pièce n&apos;a de lien partenaire.</p>;

  return (
    <div className="mt-[16px] flex flex-col gap-[16px]">
      <Card className="px-4 py-[14px]">
        <div className="t-titre-carte text-ink">Où un lien partenaire s&apos;affiche</div>
        <ul className="mt-[8px] flex flex-col gap-[6px]">
          {ECRANS.map((e) => (
            <li key={e} className="text-[13px] text-ink-soft leading-[1.45]">
              {e}
            </li>
          ))}
        </ul>
        <p className="text-[12px] text-muted-3 leading-[1.45] mt-[10px]">
          Toujours avec la mention « Lien partenaire », et seulement tant que la pièce est en stock. Une pièce partenaire n&apos;est pas proposée
          plus souvent qu&apos;une autre.
        </p>
      </Card>

      {groupes.map(({ marque, pieces: ps }) => {
        const enStock = ps.filter((p) => etatPiece(p) === "en_stock").length;
        return (
          <section key={marque}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="t-titre-carte text-ink">{marque}</h3>
              <span className="text-[12px] text-muted-3">
                {ps.length} pièce{ps.length > 1 ? "s" : ""} · {enStock} en stock
              </span>
            </div>
            <Card className="mt-[8px] divide-y divide-border">
              {ps.map((p) => {
                const etat = ETATS[etatPiece(p)];
                const lignes = presences?.get(p.id);
                return (
                  <div key={p.id}>
                  <button type="button" onClick={() => onOuvrir(p.id)} className="w-full text-left flex gap-3 px-3 py-[12px] cursor-pointer">
                    <span className="w-[56px] h-[70px] flex-shrink-0 rounded-[10px] bg-warm-bg flex items-center justify-center overflow-hidden">
                      {(p.affiliate_image_url || p.url_image) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={(p.affiliate_image_url || p.url_image)!} alt="" className="max-w-full max-h-full object-contain" loading="lazy" />
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] text-ink font-semibold leading-[1.3]">{p.name}</span>
                      <span className="block text-[11.5px] text-muted-3 mt-[2px]">
                        n° {p.id} · {p.genre ?? "—"}
                      </span>
                      <span className={`inline-block mt-[6px] rounded-full px-[8px] py-[2px] text-[11px] ${etat.classe}`}>{etat.libelle}</span>
                      <span className="block text-[12px] text-ink-soft leading-[1.45] mt-[6px]">
                        {p.frozen
                          ? "Dans aucune capsule tant qu'elle est gelée."
                          : !lignes
                            ? catalogueDisponible
                              ? "Capsules : calcul en cours…"
                              : "Capsules : en attente du catalogue."
                            : lignes.length
                              ? resumerPresence(lignes).map((l) => <span key={l} className="block">{l}</span>)
                              : "Dans aucune capsule de référence."}
                      </span>
                    </span>
                  </button>
                  {!p.frozen && catalogueDisponible && <Pourquoi id={p.id} />}
                  </div>
                );
              })}
            </Card>
          </section>
        );
      })}

      <p className="text-[12px] text-muted-3 leading-[1.5]">
        Capsules de référence : celles que l&apos;app compose pour un profil d&apos;un seul style, sans couleurs, colorimétrie ni silhouette, à
        la météo type de chaque saison. La capsule d&apos;une utilisatrice dépend aussi de ses préférences : une pièce peut y entrer ou en
        sortir. Aucun chiffre d&apos;affichage ni de clic n&apos;est enregistré par l&apos;app.
      </p>
    </div>
  );
}

/**
 * « POURQUOI ? » (12/12/2026, demandé : « pourquoi j'ai des pièces qui ne sont dans aucune capsule ? et pourquoi pour certains styles les
 * saisons d'une pièce sont différentes ») : pour chaque style que la pièce déclare et chaque saison, ce qui l'écarte de la capsule de
 * référence — le même calcul que la capsule (raisonHorsCapsule). Calculé à la demande : une trentaine de capsules par pièce.
 */
function Pourquoi({ id }: { id: number }) {
  const { vestiairePool } = useCapsela();
  const [ouvert, setOuvert] = useState(false);
  const piece = vestiairePool.find((it) => it.id === VESTIAIRE_ID_OFFSET + id);
  const explication = useMemo(() => (ouvert && piece ? expliquerPiece(piece, vestiairePool) : null), [ouvert, piece, vestiairePool]);
  if (!piece) return null;
  return (
    <div className="px-3 pb-[12px] pl-[80px]">
      <button type="button" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)} className="text-[12px] font-semibold text-terracotta underline underline-offset-2 cursor-pointer">
        {ouvert ? "Masquer le détail" : "Pourquoi ?"}
      </button>
      {explication && (
        <div className="mt-[6px] flex flex-col gap-[6px]">
          {explication.lignes.map((l) => (
            <p key={`${l.style}-${l.saison}`} className="text-[12px] leading-[1.45] text-ink-soft">
              <span className="font-semibold text-ink">
                {l.libelle} · {l.saison}
              </span>{" "}
              — {phraseRaison(l.raison)}
            </p>
          ))}
          {!explication.lignes.length && <p className="text-[12px] text-ink-soft">Aucun style exposé déclaré : la pièce ne concourt à aucune capsule.</p>}
          {explication.stylesNonDeclares.length > 0 && (
            <p className="text-[12px] leading-[1.45] text-muted-3">Styles non déclarés, où elle ne concourt pas : {explication.stylesNonDeclares.join(", ")}.</p>
          )}
        </div>
      )}
    </div>
  );
}

