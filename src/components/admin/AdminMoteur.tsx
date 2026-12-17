"use client";

import { useEffect, useMemo, useState } from "react";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Input, { Select } from "@/components/Input";
import PlancheLook from "@/components/PlancheLook";
import { libellePalier, phraseEchec, pourquoiPas, relachements, simuler, type Scenario, type Simulation } from "@/lib/adminBacASable";
import { lireCatalogueComplet } from "@/lib/adminFetes";
import { phraseRaison } from "@/lib/adminPartenaires";
import type { CatalogItem } from "@/lib/catalog";
import { OCCASIONS } from "@/lib/data";
import { exposedStyleIds, styleLabel, type Gender, type StyleId } from "@/lib/profile";
import type { CapsuleSeason, OccasionKey } from "@/lib/types";
import { VESTIAIRE_ID_OFFSET } from "@/lib/vestiaire";

/*
 * LE MODULE « MOTEUR » : LE BAC À SABLE DES RÈGLES (17/12/2026, lot 2 ; adminBacASable.ts). Un scénario, puis ce que le moteur en fait
 * sur le vrai catalogue : la capsule, des tenues, ce qu'il a dû relâcher ; et pour une pièce, pourquoi elle n'est pas dans la capsule.
 * Le parcours d'une personne sans dressing. Lecture seule : rien n'est écrit, aucune règle n'est modifiée d'ici.
 */

const SAISONS: CapsuleSeason[] = ["Printemps", "Été", "Automne", "Hiver"];
const numero = (p: CatalogItem) => p.id - VESTIAIRE_ID_OFFSET;

function Champ({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="block text-[11.5px] text-muted-3 mb-[4px]">{titre}</span>
      {children}
    </label>
  );
}

export function BacASable() {
  const [catalogue, setCatalogue] = useState<CatalogItem[] | null | "chargement">("chargement");
  const [s, setS] = useState<Scenario>({ genre: "femme", style: "minimaliste", occasion: "quotidien", temperature: 12, pluie: false, saison: null });
  const [graine, setGraine] = useState(0);
  const [resultat, setResultat] = useState<Simulation | null>(null);
  const [recherche, setRecherche] = useState("");
  const [choisie, setChoisie] = useState<CatalogItem | null>(null);

  useEffect(() => {
    let annule = false;
    void lireCatalogueComplet().then((l) => !annule && setCatalogue(l.length ? l.filter((e) => !e.gelee).map((e) => e.item) : null));
    return () => {
      annule = true;
    };
  }, []);

  const styles = exposedStyleIds(s.genre);
  const changer = (p: Partial<Scenario>) => {
    setS((x) => ({ ...x, ...p }));
    setResultat(null);
    setChoisie(null);
  };
  const lancer = (g: number) => {
    if (!Array.isArray(catalogue)) return;
    setGraine(g);
    setResultat(simuler(s, catalogue, { graine: g }));
  };

  const trouvees = useMemo(() => {
    const t = recherche.trim().toLowerCase();
    if (!t || !Array.isArray(catalogue)) return [];
    const parNumero = /^\d+$/.test(t);
    return catalogue.filter((p) => (parNumero ? String(numero(p)) === t : p.name.toLowerCase().includes(t))).slice(0, 8);
  }, [recherche, catalogue]);

  if (catalogue === "chargement") return <p className="text-[13px] text-muted mt-[16px]" role="status">Lecture du catalogue…</p>;
  if (catalogue === null) return <p className="text-[13px] text-muted-3 mt-[16px]">Le catalogue n&apos;a pas pu être lu. Réessaie plus tard.</p>;

  return (
    <div className="pb-[40px]">
      <p className="text-[12px] text-muted-3 leading-[1.5] mt-[14px]">
        Le moteur de l&apos;app, sur le vrai catalogue (pièces gelées exclues), pour une personne sans dressing. Rien n&apos;est enregistré.
      </p>

      <div className="grid grid-cols-2 gap-x-3 gap-y-[10px] mt-[14px]">
        <Champ titre="Genre">
          <Select
            value={s.genre}
            onChange={(e) => {
              const genre = e.target.value as Gender;
              const liste = exposedStyleIds(genre);
              changer({ genre, style: liste.includes(s.style) ? s.style : liste[0] });
            }}
            aria-label="Genre"
          >
            <option value="femme">Femme</option>
            <option value="homme">Homme</option>
          </Select>
        </Champ>
        <Champ titre="Style">
          <Select value={s.style} onChange={(e) => changer({ style: e.target.value as StyleId })} aria-label="Style">
            {styles.map((id) => (
              <option key={id} value={id}>
                {styleLabel(id, s.genre)}
              </option>
            ))}
          </Select>
        </Champ>
        <Champ titre="Occasion">
          <Select value={s.occasion} onChange={(e) => changer({ occasion: e.target.value as OccasionKey })} aria-label="Occasion">
            {OCCASIONS.map(([cle, libelle]) => (
              <option key={cle} value={cle}>
                {libelle}
              </option>
            ))}
          </Select>
        </Champ>
        <Champ titre="Saison de la capsule">
          <Select value={s.saison ?? ""} onChange={(e) => changer({ saison: (e.target.value || null) as CapsuleSeason | null })} aria-label="Saison de la capsule">
            <option value="">Selon la température</option>
            {SAISONS.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </Select>
        </Champ>
        <Champ titre="Température (°C)">
          <Input
            type="number"
            inputMode="numeric"
            value={String(s.temperature)}
            onChange={(e) => changer({ temperature: Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0 })}
            aria-label="Température"
          />
        </Champ>
        <Champ titre="Pluie">
          <Select value={s.pluie ? "oui" : "non"} onChange={(e) => changer({ pluie: e.target.value === "oui" })} aria-label="Pluie">
            <option value="non">Pas de pluie</option>
            <option value="oui">Pluie</option>
          </Select>
        </Champ>
      </div>

      <div className="mt-[14px]">
        <Button variante="principal" onClick={() => lancer(0)}>
          Simuler
        </Button>
      </div>

      {resultat && (
        <>
          <div className="text-[12px] text-muted-3 mt-[16px]">
            Capsule {resultat.saison.toLowerCase()} · <span className="t-chiffre">{resultat.capsule.length}</span> pièces · {s.temperature}°
            {s.pluie ? ", pluie" : ""}
          </div>
          <div className="-mx-6 px-6 mt-[8px] flex gap-[8px] overflow-x-auto [scrollbar-width:none]">
            {resultat.capsule.map((p) => (
              <div key={p.id} className="flex-none w-[56px]" title={`n° ${numero(p)} · ${p.name}`}>
                <div className="w-[56px] h-[64px] rounded-[10px] bg-warm-bg overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {(p.affiliateImageUrl || p.imageUrl) && <img src={(p.affiliateImageUrl || p.imageUrl)!} alt="" loading="lazy" className="w-full h-full object-contain" />}
                </div>
              </div>
            ))}
          </div>

          {resultat.echec && <p className="text-[13px] text-terracotta mt-[16px]">{phraseEchec(resultat.echec)}</p>}
          <div className="flex flex-col gap-[12px] mt-[16px]">
            {resultat.tenues.map((t, i) => {
              const relache = relachements(t);
              return (
                <Card key={i} className="p-[14px]">
                  <div className="h-[220px]">
                    <PlancheLook pieces={t.pieces} label={`Tenue ${i + 1}`} />
                  </div>
                  <div className="text-[12px] text-ink-soft leading-[1.5] mt-[8px]">{t.pieces.map((p) => `${p.name} (n° ${numero(p)})`).join(" · ")}</div>
                  <div className="text-[11.5px] text-muted-3 mt-[6px]">Formalité : {libellePalier(t.formaliteObtenue)}</div>
                  {relache.map((r) => (
                    <div key={r} className="text-[11.5px] text-terracotta mt-[4px]">
                      {r}
                    </div>
                  ))}
                </Card>
              );
            })}
          </div>
          {resultat.tenues.length > 0 && (
            <div className="mt-[12px]">
              <Button variante="secondaire" onClick={() => lancer(graine + 1)}>
                Autres tirages
              </Button>
            </div>
          )}
        </>
      )}

      <section className="mt-[28px]">
        <h3 className="t-surtitre text-muted">Pourquoi pas cette pièce ?</h3>
        <p className="text-[12px] text-muted-3 leading-[1.5] mt-[6px]">Pour le genre, le style et la saison choisis ci-dessus.</p>
        <div className="mt-[10px]">
          <Input
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value);
              setChoisie(null);
            }}
            placeholder="Nom ou numéro de la pièce"
            aria-label="Chercher une pièce"
          />
        </div>
        {trouvees.length > 0 && !choisie && (
          <Card className="mt-[10px] overflow-hidden">
            {trouvees.map((p) => (
              <button key={p.id} type="button" onClick={() => setChoisie(p)} className="w-full text-left px-4 py-[10px] border-b border-border last:border-b-0 cursor-pointer min-h-[44px]">
                <span className="text-[13px] text-ink">{p.name}</span>
                <span className="text-[11.5px] text-muted-3"> · n° {numero(p)}</span>
              </button>
            ))}
          </Card>
        )}
        {choisie && (
          <Card className="mt-[10px] p-[14px]">
            <div className="text-[13px] text-ink">
              {choisie.name} <span className="text-[11.5px] text-muted-3">· n° {numero(choisie)}</span>
            </div>
            <div className="text-[12.5px] text-ink-soft leading-[1.5] mt-[6px]">{phraseRaison(pourquoiPas(choisie, s, catalogue))}</div>
          </Card>
        )}
      </section>
    </div>
  );
}
