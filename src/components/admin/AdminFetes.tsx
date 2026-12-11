"use client";

import { useEffect, useMemo, useState } from "react";
import Card from "@/components/Card";
import {
  LIBELLES_AMBIANCES,
  aFondProposeParLeCatalogue,
  couverture,
  etatEdition,
  lireCatalogueComplet,
  piecesDeFeteAdmin,
  type PieceDeFeteAdmin,
} from "@/lib/adminFetes";
import type { CleAmbiance } from "@/lib/editionFetes";
import type { Gender } from "@/lib/profile";

/*
 * LE MODULE « ÉDITION FÊTES » (11/12/2026, demandé : « tu fais l'administration aussi »). L'état de l'édition, puis, pour le genre choisi :
 * la couverture par style (les pièces que l'édition peut proposer, par ambiance, et les pulls de Noël), si « Oui, à fond ! » est proposé,
 * et la liste des pièces de fête — gelées comprises, chacune ouvrable dans « Pièces » pour la valider ou la modifier (adminFetes.ts).
 */

const AMBIANCES: CleAmbiance[] = ["elegance", "festive", "noel"];
type Filtre = "pulls" | CleAmbiance | "gelees";
const FILTRES: { id: Filtre; libelle: string }[] = [
  { id: "pulls", libelle: "Pulls de Noël" },
  { id: "elegance", libelle: LIBELLES_AMBIANCES.elegance },
  { id: "festive", libelle: LIBELLES_AMBIANCES.festive },
  { id: "noel", libelle: LIBELLES_AMBIANCES.noel },
  { id: "gelees", libelle: "Gelées" },
];

const COURTS: Record<CleAmbiance, string> = { elegance: "Élégance", festive: "Festive", noel: "Noël" };

const garder = (p: PieceDeFeteAdmin, f: Filtre) => (f === "pulls" ? p.motif !== null : f === "gelees" ? p.gelee : p.ambiances.includes(f));

export function EditionFetes({ onOuvrir }: { onOuvrir: (id: number) => void }) {
  const [lues, setLues] = useState<Awaited<ReturnType<typeof lireCatalogueComplet>> | null>(null);
  const [genre, setGenre] = useState<Gender>("femme");
  const [filtre, setFiltre] = useState<Filtre>("pulls");

  useEffect(() => {
    let annule = false;
    void lireCatalogueComplet().then((l) => {
      if (!annule) setLues(l);
    });
    return () => {
      annule = true;
    };
  }, []);

  const pieces = useMemo(() => (lues ? piecesDeFeteAdmin(lues) : []), [lues]);
  const lignes = useMemo(() => couverture(pieces, genre), [pieces, genre]);
  const duGenre = useMemo(() => pieces.filter((p) => p.item.genre !== (genre === "femme" ? "homme" : "femme")), [pieces, genre]);
  const liste = duGenre.filter((p) => garder(p, filtre)).sort((a, b) => a.item.name.localeCompare(b.item.name, "fr"));
  const etat = etatEdition(new Date());

  return (
    <div className="mt-[16px] flex flex-col gap-[16px]">
      <Card className="px-4 py-[14px]">
        <div className="t-titre-carte text-ink">État de l&apos;édition</div>
        <p className="text-[13px] text-ink-soft leading-[1.45] mt-[6px]">
          {!etat.active
            ? "Désactivée dans le code (EDITION_FETES_ACTIVE) : ni carte ni page."
            : etat.ouverte
              ? "Ouverte aujourd'hui : la carte de l'accueil et la page sont visibles."
              : "Fermée aujourd'hui : elle s'ouvre du 1er décembre au 2 janvier."}
        </p>
        <p className="text-[12px] text-muted-3 leading-[1.45] mt-[6px]">
          Parcours : l&apos;occasion, l&apos;ambiance (obligatoire), puis, pour le repas de Noël et le brunch, la réponse au pull de Noël. « Oui, à
          fond ! » n&apos;apparaît que s&apos;il existe un pull de Noël à motifs, au catalogue ou dans le dressing.
        </p>
      </Card>

      <div role="radiogroup" aria-label="Genre" className="flex gap-2">
        {(["femme", "homme"] as Gender[]).map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={genre === g}
            onClick={() => setGenre(g)}
            className={"h-[36px] px-4 rounded-full border text-[13px] cursor-pointer " + (genre === g ? "bg-terracotta-deep border-terracotta-deep text-on-terracotta" : "bg-card border-border text-ink")}
          >
            {g === "femme" ? "Femme" : "Homme"}
          </button>
        ))}
      </div>

      {!lues ? (
        <p className="text-[13px] text-muted-3">Chargement…</p>
      ) : !pieces.length ? (
        <p className="text-[13px] text-muted-3">Catalogue illisible, ou aucune pièce de fête.</p>
      ) : (
        <>
          <Card className="px-4 py-[14px]">
            <div className="t-titre-carte text-ink">« Oui, à fond ! »</div>
            <p className="text-[13px] text-ink-soft leading-[1.45] mt-[6px]">
              {aFondProposeParLeCatalogue(pieces, genre)
                ? "Proposé : le catalogue a au moins un pull de Noël à motifs visible pour ce genre."
                : "Non proposé par le catalogue : aucun pull de Noël à motifs visible pour ce genre. Il l'est quand même à une utilisatrice qui en a un dans son dressing."}
            </p>
          </Card>

          <section>
            <h3 className="t-titre-carte text-ink">Couverture par style</h3>
            <p className="text-[12px] text-muted-3 leading-[1.45] mt-[4px]">Pièces visibles que l&apos;édition peut proposer à ce style, par ambiance (Élégance des fêtes, Touche festive, Esprit de Noël), puis
              les pulls de Noël discrets et à fond ; les gelées sont comptées à part.</p>
            <Card className="mt-[8px] overflow-x-auto">
              <table className="w-full text-[11px] text-ink">
                <thead>
                  <tr className="text-muted-3 text-left">
                    <th className="pl-[8px] pr-[2px] py-[8px] font-medium">Style</th>
                    {AMBIANCES.map((a) => (
                      <th key={a} className="px-[4px] py-[8px] font-medium text-right">{COURTS[a]}</th>
                    ))}
                    <th className="px-[4px] py-[8px] font-medium text-right">Discrets</th>
                    <th className="px-[4px] py-[8px] font-medium text-right">À fond</th>
                    <th className="pl-[4px] pr-[8px] py-[8px] font-medium text-right">Gelées</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((l) => (
                    <tr key={l.style} className="border-t border-border">
                      <td className="pl-[8px] pr-[2px] py-[8px]">{l.libelle}</td>
                      {AMBIANCES.map((a) => (
                        <td key={a} className={"px-[4px] py-[8px] text-right " + (l.parAmbiance[a] ? "" : "text-warm-text")}>{l.parAmbiance[a]}</td>
                      ))}
                      <td className="px-[4px] py-[8px] text-right">{l.pullsDiscrets}</td>
                      <td className="px-[4px] py-[8px] text-right">{l.pullsAFond}</td>
                      <td className="pl-[4px] pr-[8px] py-[8px] text-right text-muted-3">{l.gelees}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </section>

          <section>
            <h3 className="t-titre-carte text-ink">Les pièces de fête</h3>
            <div role="radiogroup" aria-label="Filtre" className="flex flex-wrap gap-2 mt-[8px]">
              {FILTRES.map((f) => {
                const n = duGenre.filter((p) => garder(p, f.id)).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={filtre === f.id}
                    onClick={() => setFiltre(f.id)}
                    className={"h-[32px] px-3 rounded-full border text-[12px] cursor-pointer " + (filtre === f.id ? "bg-terracotta-deep border-terracotta-deep text-on-terracotta" : "bg-card border-border text-ink")}
                  >
                    {f.libelle} · {n}
                  </button>
                );
              })}
            </div>
            {!liste.length ? (
              <p className="text-[13px] text-muted-3 mt-[10px]">Aucune pièce.</p>
            ) : (
              <Card className="mt-[10px] divide-y divide-border">
                {liste.map((p) => (
                  <button key={p.id} type="button" onClick={() => onOuvrir(p.id)} className="w-full text-left flex gap-3 px-3 py-[12px] cursor-pointer">
                    <span className="w-[56px] h-[70px] flex-shrink-0 rounded-[10px] bg-warm-bg flex items-center justify-center overflow-hidden">
                      {(p.item.affiliateImageUrl || p.item.imageUrl) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={(p.item.affiliateImageUrl || p.item.imageUrl)!} alt="" className="max-w-full max-h-full object-contain" loading="lazy" />
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] text-ink font-semibold leading-[1.3]">{p.item.name}</span>
                      <span className="block text-[11.5px] text-muted-3 mt-[2px]">
                        n° {p.id} · {p.item.genre} · {(p.item.styleTags ?? []).join(", ") || "sans style"}
                      </span>
                      <span className="flex flex-wrap gap-[6px] mt-[6px]">
                        {p.gelee && <span className="rounded-full px-[8px] py-[2px] text-[11px] bg-card text-muted-3 border border-border">Gelée : invisible</span>}
                        {p.motif && <span className="rounded-full px-[8px] py-[2px] text-[11px] bg-warm-bg text-warm-text">{p.motif === "a_fond" ? "Pull de Noël à fond" : "Pull de Noël discret"}</span>}
                        {p.ambiances.map((a) => (
                          <span key={a} className="rounded-full px-[8px] py-[2px] text-[11px] bg-chip-soft-bg text-ink">{LIBELLES_AMBIANCES[a]}</span>
                        ))}
                      </span>
                    </span>
                  </button>
                ))}
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
