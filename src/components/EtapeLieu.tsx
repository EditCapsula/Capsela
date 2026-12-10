"use client";

import { useEffect, useRef, useState } from "react";
import { IconeTuile, type IconePlanifier } from "@/components/PlanifierUI";
import { chargerRecentes, garderRecentes, ajouterRecente, libelleDestination, presenterResultats, villesDuPaysDabord, type VilleRecente } from "@/lib/lieux";
import { fetchVilleParPosition, fetchVilles, lirePosition, type RaisonPosition, type VilleSuggeree } from "@/lib/weather";
import { degres } from "@/lib/unites";

/*
 * L'ÉTAPE « OÙ » (08/10/2026) : fonctionnelle, sans aucune image de destination — un lieu se dit par son nom, son pays, sa météo.
 * Les visuels éditoriaux sont réservés aux occasions.
 *
 * Le lieu choisi (`lieu` + `ville` avec ses coordonnées) vit dans PlanifierScreen : il sert aux autres étapes et à l'enregistrement.
 * Ici, seulement la recherche, ses résultats, les villes récentes (gardées sur l'appareil), la position — demandée UNIQUEMENT au tap —,
 * la carte de la destination et le type de lieu. « Modifier » rouvre la recherche sans effacer le lieu : il ne change qu'à la
 * sélection d'une nouvelle ville.
 */

export type MeteoEtapeLieu =
  | { kind: "sansLieu" }
  | { kind: "sansDate" }
  | { kind: "encours" }
  | { kind: "ok"; temp: number; tempMin: number; tempMax: number; label: string }
  /** Au-delà de la prévision : les températures HABITUELLES du lieu à cette date — jamais présentées comme une prévision. */
  | { kind: "habituelle"; tempMin: number; tempMax: number }
  | { kind: "loin" }
  | { kind: "indispo" };

const ICONE_LIEU: Record<string, IconePlanifier> = {
  Restaurant: "restaurant",
  "Bar / Rooftop": "bar",
  "Lieu culturel": "culture",
  Extérieur: "exterieur",
  "Chez quelqu'un": "maison",
  Autre: "aucune",
};

const trait = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Loupe = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4 4" />
  </svg>
);
const Epingle = ({ taille = 16 }: { taille?: number }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </svg>
);
const Cible = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </svg>
);
const Coche = ({ taille = 12 }: { taille?: number }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.2}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const Surtitre = ({ children }: { children: React.ReactNode }) => <div className="t-surtitre text-muted">{children}</div>;

/**
 * LE CHOIX D'UNE VILLE, partagé par « Planifier une tenue » et « Préparer ma valise » (08/10/2026, demandé : « pour valise il faut le même
 * moteur de ville que tenue planifiée ») : recherche à résultats lisibles, villes récentes communes aux deux parcours, position à la demande,
 * carte de la destination avec « Modifier ». `lieu` est le lieu choisi (texte) ; `ville` en porte les coordonnées côté appelant.
 */
export function ChoixVille({
  lieu,
  onChoisir,
  avecPosition = true,
  avecRecentes = true,
  paysPrefere,
  titre = "Destination sélectionnée",
  surtitre,
  titreDansLaCarte = false,
  dansLaCarte,
}: {
  /**
   * La carte de la destination en une seule pièce (10/12/2026, « Mon agenda », étape Où et quand) : le surtitre de la destination passe
   * DANS la carte, au-dessus du nom, au lieu de prendre sa propre ligne. Faux par défaut : la valise garde sa présentation.
   */
  titreDansLaCarte?: boolean;
  /** Ce qui suit la destination dans la même carte, sous un filet (la météo de la date choisie, dans « Mon agenda »). */
  dansLaCarte?: React.ReactNode;
  /**
   * Le surtitre de la question (« Où ? · Facultatif »), posé par ChoixVille pour porter « Utiliser ma position actuelle » sur sa
   * ligne, à droite (14/11/2026, demandé : « mets-la sur la même ligne que Où »).
   */
  surtitre?: React.ReactNode;
  lieu: string;
  /** Le surtitre de la destination choisie ; null : aucun (la valise numérote ses destinations, 30/10/2026). */
  titre?: string | null;
  /** Un code pays (ISO) : ses villes sont proposées d'abord (villesDuPaysDabord) — les étapes d'un road trip dans un pays. */
  paysPrefere?: string;
  /**
   * « Villes récentes » : utile pour planifier une tenue là où l'on va souvent ; retirée de la valise le 30/10/2026 (demandé : « elle
   * n'est pas pertinente » — on prépare un voyage vers un lieu nouveau). Vrai par défaut. Les villes choisies restent gardées.
   */
  avecRecentes?: boolean;
  /**
   * « Utiliser ma position actuelle » : utile pour une tenue planifiée là où l'on se trouve, pas pour une valise (11/10/2026, demandé :
   * on prépare un voyage ailleurs, jamais là où l'on est). Vrai par défaut.
   */
  avecPosition?: boolean;
  /** Choisir une destination : `ville` porte les coordonnées (null pour une saisie libre), `libelle` est ce qui s'affiche et s'enregistre. */
  onChoisir: (ville: VilleSuggeree | null, libelle: string) => void;
}) {
  const [requete, setRequete] = useState("");
  const [edition, setEdition] = useState(false);
  /** La réponse de l'autocomplétion, avec la saisie à laquelle elle répond : `liste === null` = pas d'autocomplétion ici (démo, réseau). */
  const [reponse, setReponse] = useState<{ q: string; liste: VilleSuggeree[] | null } | null>(null);
  const [recentes, setRecentes] = useState<VilleRecente[]>(() => chargerRecentes());
  const [position, setPosition] = useState<"repos" | "encours">("repos");
  const [echecPosition, setEchecPosition] = useState<RaisonPosition | "introuvable" | null>(null);
  const champ = useRef<HTMLInputElement>(null);

  const q = requete.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let annule = false;
    // 280 ms après la dernière frappe ; la réponse d'une recherche périmée est jetée (« Par » après « Paris »).
    const t = setTimeout(() => {
      (paysPrefere
        ? Promise.all([fetchVilles(q, paysPrefere).catch(() => null), fetchVilles(q).catch(() => null)]).then(([duPays, libres]) =>
            villesDuPaysDabord(duPays, libres, paysPrefere)
          )
        : fetchVilles(q)
      )
        .then((liste) => {
          if (!annule) setReponse({ q, liste });
        })
        .catch(() => {
          if (!annule) setReponse({ q, liste: null });
        });
    }, 280);
    return () => {
      annule = true;
      clearTimeout(t);
    };
  }, [q, paysPrefere]);

  const choisir = (v: VilleSuggeree, libelle: string) => {
    const r = ajouterRecente(recentes, { ...v, libelle });
    setRecentes(r);
    garderRecentes(r);
    onChoisir(v, libelle);
    setEdition(false);
    setRequete("");
    setReponse(null);
  };

  const utiliserPosition = async () => {
    setPosition("encours");
    setEchecPosition(null);
    try {
      // La permission du système n'est demandée qu'ici, après le tap — jamais à l'ouverture de l'écran. Un échec se dit désormais
      // (13/11/2026, signalé : « cela n'est pas pris en compte ») ; la recherche reste là.
      const r = await lirePosition();
      if (!("pos" in r)) return setEchecPosition(r.raison);
      const v = await fetchVilleParPosition(r.pos.coords.latitude, r.pos.coords.longitude);
      if (v) choisir(v, libelleDestination(v));
      else setEchecPosition("introuvable");
    } finally {
      setPosition("repos");
    }
  };

  const carte = lieu.trim() !== "" && !edition;
  const enAttente = q.length >= 2 && reponse?.q !== q;
  const resultats = reponse && reponse.q === q && reponse.liste ? presenterResultats(reponse.liste) : null;
  const nomsRecents = recentes.map((r) => r.name);

  // « Utiliser ma position actuelle » sur la ligne du surtitre quand il y en a un, tant qu'aucune ville n'est choisie ni cherchée.
  const positionEnTete = !!surtitre && avecPosition && !carte && q.length < 2;
  const boutonPosition = (
    <button
      onClick={utiliserPosition}
      disabled={position === "encours"}
      className={(surtitre ? "-my-[12px] " : "mt-3 ") + "inline-flex items-center gap-[8px] text-[13px] text-terracotta cursor-pointer flex-shrink-0 whitespace-nowrap"}
      style={{ minHeight: 44 }}
      aria-label={position === "encours" ? "Je cherche ta position" : "Utiliser ma position actuelle"}
    >
      <Cible />
      {position === "encours" ? (
        "Je cherche…"
      ) : surtitre ? (
        // Sur la ligne du surtitre, les écrans étroits (moins de 375 px) n'ont la place que pour « Ma position » : mesuré à 320.
        <>
          <span className="max-[374px]:hidden">Utiliser ma position actuelle</span>
          <span className="min-[375px]:hidden">Ma position</span>
        </>
      ) : (
        "Utiliser ma position actuelle"
      )}
    </button>
  );

  return (
    <>
      {surtitre && (
        <div className="flex items-center justify-between gap-3 whitespace-nowrap">
          <Surtitre>{surtitre}</Surtitre>
          {positionEnTete && boutonPosition}
        </div>
      )}
      {carte && titreDansLaCarte ? (
        <div className="mt-[10px] rounded-bloc border border-border bg-card overflow-hidden">
          <div className="flex items-center gap-[12px] pl-[14px] pr-[4px] py-[8px]" style={{ minHeight: 60 }}>
            <span className="flex-shrink-0 w-[32px] h-[32px] rounded-full bg-warm-bg text-terracotta flex items-center justify-center">
              <Epingle />
            </span>
            <span className="flex-1 min-w-0">
              {titre && <span className="block t-pastille text-muted">{titre}</span>}
              <span className="block t-titre-carte text-ink truncate mt-[1px]">{lieu}</span>
            </span>
            <button
              onClick={() => {
                setEdition(true);
                setTimeout(() => champ.current?.focus(), 0);
              }}
              className="t-lien text-terracotta cursor-pointer flex-shrink-0 px-[10px]"
              style={{ minHeight: 44, minWidth: 44 }}
              aria-label={`Modifier la destination : ${lieu}`}
            >
              Modifier
            </button>
          </div>
          {dansLaCarte && <div className="border-t border-divider px-[14px] py-[10px]">{dansLaCarte}</div>}
        </div>
      ) : carte ? (
        <div className={titre ? "mt-5" : "mt-[10px]"}>
          {titre && <Surtitre>{titre}</Surtitre>}
          <div className={(titre ? "mt-[10px] " : "") + "flex items-center gap-[10px] rounded-bloc border border-border bg-card px-[14px]"} style={{ minHeight: 56 }}>
            <span className="flex-shrink-0 text-terracotta"><Epingle /></span>
            <span className="flex-1 min-w-0 t-titre-carte text-ink truncate">{lieu}</span>
            <button
              onClick={() => {
                setEdition(true);
                setTimeout(() => champ.current?.focus(), 0);
              }}
              className="t-lien text-terracotta cursor-pointer flex-shrink-0"
              style={{ minHeight: 44, minWidth: 44 }}
              aria-label={`Modifier la destination : ${lieu}`}
            >
              Modifier
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={(titre ? "mt-5" : "mt-[10px]") + " flex items-center gap-[10px] rounded-bloc border border-border bg-card px-[14px] focus-within:border-terracotta"} style={{ minHeight: 52 }}>
            <span aria-hidden="true" className="flex-shrink-0 text-placeholder"><Loupe /></span>
            <input
              ref={champ}
              className="capin capin-integre flex-1 min-w-0 bg-transparent border-none text-[14px] font-medium text-ink"
              value={requete}
              onChange={(e) => setRequete(e.target.value)}
              // Le clavier virtuel s'ouvre : le champ remonte, la liste garde sa place dessous.
              onFocus={(e) => {
                try {
                  e.currentTarget.scrollIntoView({ block: "start", behavior: "smooth" });
                } catch {
                  // sans effet : la page reste où elle est
                }
              }}
              placeholder="Rechercher une ville ou un pays"
              aria-label="Rechercher une ville ou un pays"
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="search"
            />
            {requete && (
              <button
                onClick={() => {
                  setRequete("");
                  setReponse(null);
                  champ.current?.focus();
                }}
                aria-label="Effacer la recherche"
                className="flex-shrink-0 flex items-center justify-center text-muted cursor-pointer"
                style={{ width: 44, height: 44, marginRight: -10 }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            )}
          </div>

          {q.length >= 2 ? (
            // La liste : un état léger pendant la recherche (jamais l'écran bloqué), puis les villes, ou « Aucune ville trouvée ».
            <div className="mt-2" aria-live="polite">
              {enAttente ? (
                <div className="px-[4px] py-[14px] text-[13px] text-muted">Recherche…</div>
              ) : reponse?.liste === null ? (
                // Pas d'autocomplétion (mode démo, réseau) : la saisie libre reste valable, comme avant.
                <button
                  onClick={() => {
                    onChoisir(null, q);
                    setEdition(false);
                    setRequete("");
                    setReponse(null);
                  }}
                  className="w-full flex items-center gap-[12px] text-left rounded-bloc border border-border bg-card px-[14px] cursor-pointer"
                  style={{ minHeight: 56 }}
                >
                  <span className="flex-shrink-0 text-muted"><Epingle /></span>
                  <span className="flex-1 min-w-0 text-[14px] text-ink truncate">Utiliser « {q} »</span>
                </button>
              ) : resultats && resultats.length === 0 ? (
                <div className="px-[4px] py-[14px]">
                  <div className="text-[14px] text-ink">Aucune ville trouvée</div>
                  <div className="text-[12px] text-muted mt-[2px]">Vérifie l&apos;orthographe ou essaie une autre ville.</div>
                </div>
              ) : (
                <ul className="flex flex-col rounded-bloc border border-border bg-card overflow-hidden" aria-label="Villes proposées">
                  {(resultats ?? []).map((r) => (
                    <li key={`${r.ville.lat},${r.ville.lon}`} className="border-b border-divider last:border-b-0">
                      <button
                        onClick={() => choisir(r.ville, r.libelle)}
                        className="w-full flex items-center gap-[12px] text-left px-[14px] cursor-pointer"
                        style={{ minHeight: 56 }}
                        aria-label={r.libelle}
                      >
                        <span aria-hidden="true" className="flex-shrink-0 text-muted"><Epingle /></span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15px] text-ink font-medium truncate">{r.principal}</span>
                          {r.secondaire && <span className="block text-[12px] text-muted truncate">{r.secondaire}</span>}
                        </span>
                        <span aria-hidden="true" className="text-muted text-[15px] flex-shrink-0">›</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <>
              {avecPosition && !surtitre && boutonPosition}
              {avecPosition && echecPosition && (
                <p className={"text-[12px] text-muted-3 leading-[1.45] " + (surtitre ? "mt-3" : "mt-[2px]")} role="status">
                  {MESSAGE_POSITION[echecPosition]}
                </p>
              )}
              {/* Première utilisation : aucune section vide. */}
              {avecRecentes && recentes.length > 0 && (
                <div className="mt-4">
                  <Surtitre>Villes récentes</Surtitre>
                  <div className="flex flex-wrap gap-[8px] mt-[10px]">
                    {recentes.map((r, i) => (
                      <button
                        key={`${r.lat},${r.lon}`}
                        onClick={() => choisir(r, r.libelle)}
                        aria-label={r.libelle}
                        className="rounded-full border border-border bg-card px-[14px] text-[13px] text-ink cursor-pointer active:opacity-80"
                        style={{ minHeight: 44 }}
                      >
                        {nomsRecents.filter((n) => n === r.name).length > 1 ? r.libelle : r.name}
                        <span className="sr-only">{i === 0 ? " (la plus récente)" : ""}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

export default function EtapeLieu({
  lieu,
  onChoisir,
  types,
  typeLieu,
  onType,
  meteo,
  surtitre,
  effetType,
}: {
  /** Ce que le type de lieu change à la tenue, dit sous la question (14/11/2026 : une phrase vraie, jamais générique). */
  effetType?: string;
  /** Le surtitre de la question, porté par ChoixVille avec « Utiliser ma position actuelle » sur sa ligne. */
  surtitre?: React.ReactNode;
  lieu: string;
  /** Choisir une destination : `ville` porte les coordonnées (null pour une saisie libre), `libelle` est ce qui s'affiche et s'enregistre. */
  onChoisir: (ville: VilleSuggeree | null, libelle: string) => void;
  /** Les types de lieu proposés, « Autre » compris — vide quand la question ne se pose pas pour cette occasion. */
  types: string[];
  typeLieu: string | null;
  onType: (t: string | null) => void;
  meteo: MeteoEtapeLieu;
}) {
  return (
    <>
      {/* LA DESTINATION ET SA MÉTÉO DANS UNE MÊME CARTE (10/12/2026, brief « Optimisation UX/UI – Mon agenda ») : l'épingle, le lieu,
          « Modifier » et la prévision de la date choisie se lisent d'un bloc, sans seconde carte. La météo est la même (MeteoDuLieu,
          récupération inchangée) ; sans lieu choisi, elle ne s'affiche pas, comme avant. */}
      <ChoixVille lieu={lieu} onChoisir={onChoisir} surtitre={surtitre} titreDansLaCarte dansLaCarte={<MeteoDuLieu meteo={meteo} compacte />} />

      {types.length > 0 && (
        <div className="mt-6">
          <Surtitre>Le type de lieu · Facultatif</Surtitre>
          {/* UNE PASTILLE À BASCULER (10/12/2026, même brief) au lieu d'une grande tuile : le choix est optionnel et se lit comme tel —
              touchée, elle se coche ; touchée encore, elle se décoche. Les types proposés restent ceux de l'occasion (`types`). */}
          <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[8px] mt-[8px]" role="group" aria-label="Type de lieu">
            {types.map((t) => {
              const actif = typeLieu === t;
              return (
                <button
                  key={t}
                  onClick={() => onType(actif ? null : t)}
                  aria-pressed={actif}
                  className={
                    "inline-flex items-center gap-[8px] rounded-full pl-[12px] pr-[14px] text-[13px] cursor-pointer border transition-colors " +
                    (actif ? "bg-selected-bg border-terracotta text-ink font-semibold" : "bg-card border-border text-ink")
                  }
                  style={{ minHeight: 44, borderWidth: 1.5 }}
                >
                  <span className={actif ? "text-terracotta" : "text-muted-3"}>
                    {actif ? <Coche taille={14} /> : <IconeTuile nom={ICONE_LIEU[t] ?? "maison"} taille={18} />}
                  </span>
                  {t}
                </button>
              );
            })}
          </div>
          {effetType && <div className="text-[12px] text-muted leading-[1.45] mt-[8px]">{effetType}</div>}
        </div>
      )}
    </>
  );
}

/** La météo du lieu à la date choisie : la prévision réelle, ou ce qui manque, dit simplement. Jamais une température estimée. */
function MeteoDuLieu({ meteo, compacte = false }: { meteo: MeteoEtapeLieu; compacte?: boolean }) {
  if (meteo.kind === "sansLieu") return null;
  // Dans la carte de la destination (10/12/2026) : une ligne — icône, températures, ce qu'elles sont. Mêmes données, mêmes textes.
  if (compacte) {
    const plage = (a: number, b: number) => (a === b ? degres(a) : `${degres(a)} — ${degres(b)}`);
    return (
      <div className="flex items-center gap-[10px] min-h-[28px]" aria-live="polite">
        {(meteo.kind === "ok" || meteo.kind === "habituelle") && (
          <span className="text-terracotta flex-shrink-0">
            <IconeTuile nom={meteo.kind === "ok" && /soleil|dégagé|ensoleill/i.test(meteo.label) ? "apresmidi" : "nuage"} taille={20} />
          </span>
        )}
        {meteo.kind === "ok" ? (
          <span className="min-w-0 text-[12px] text-muted-3 leading-[1.35]">
            <span className="text-[15px] font-semibold text-ink mr-[6px]" style={{ fontFamily: "var(--font-chiffres)" }}>{plage(meteo.tempMin, meteo.tempMax)}</span>
            Prévisions pour le jour sélectionné · {meteo.label}
          </span>
        ) : meteo.kind === "habituelle" ? (
          <span className="min-w-0 text-[12px] text-muted-3 leading-[1.35]">
            <span className="text-[15px] font-semibold text-ink mr-[6px]" style={{ fontFamily: "var(--font-chiffres)" }}>{plage(meteo.tempMin, meteo.tempMax)}</span>
            Températures habituelles à cette date · la prévision sera disponible plus près du jour.
          </span>
        ) : (
          <span className="text-[12px] text-muted-3 leading-[1.35]">{TEXTE_METEO[meteo.kind]}</span>
        )}
      </div>
    );
  }
  if (meteo.kind === "ok") {
    return (
      <div className="mt-4" aria-live="polite">
        <div className="rounded-bloc border border-border bg-card px-[14px] py-[12px] flex items-center gap-[12px]">
          <span className="text-terracotta flex-shrink-0">
            <IconeTuile nom={/soleil|dégagé|ensoleill/i.test(meteo.label) ? "apresmidi" : "nuage"} taille={26} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block t-titre-section text-ink">
              {meteo.tempMin === meteo.tempMax ? `${degres(meteo.temp)}` : `${degres(meteo.tempMin)} — ${degres(meteo.tempMax)}`}
            </span>
            <span className="block text-[12px] text-muted-3 mt-[1px]">Prévisions pour le jour sélectionné · {meteo.label}</span>
          </span>
        </div>
      </div>
    );
  }
  if (meteo.kind === "habituelle") {
    return (
      <div className="mt-4" aria-live="polite">
        <div className="rounded-bloc border border-border bg-card px-[14px] py-[12px]">
          <div className="t-titre-section text-ink">
            {meteo.tempMin === meteo.tempMax ? `${degres(meteo.tempMin)}` : `${degres(meteo.tempMin)} — ${degres(meteo.tempMax)}`}
          </div>
          <div className="text-[12px] text-muted-3 mt-[1px]">Températures habituelles à cette date · la prévision sera disponible plus près du jour.</div>
        </div>
      </div>
    );
  }
  const texte = TEXTE_METEO[meteo.kind];
  return (
    <div className="mt-4 text-[13px] text-muted-3 leading-[1.45]" aria-live="polite">
      {texte}
    </div>
  );
}

/** Ce que la météo dit quand elle n'a pas de température à donner. */
const TEXTE_METEO: Record<"encours" | "loin" | "indispo" | "sansDate", string> = {
  encours: "Je regarde la météo…",
  loin: "La météo sera disponible plus près de la date.",
  indispo: "Les prévisions ne sont pas disponibles pour le moment.",
  sansDate: "La météo s'ajoutera quand tu auras choisi la date.",
};

/** Ce que l'écran dit quand la position n'est pas prise en compte (13/11/2026) : la cause, et ce qui reste possible. */
const MESSAGE_POSITION: Record<RaisonPosition | "introuvable", string> = {
  refusee: "Capsela n'a pas accès à ta position. Autorise-la dans les réglages du téléphone (Applications, Capsela, Autorisations), ou cherche ta ville.",
  desactivee: "La localisation de ton téléphone est désactivée. Active-la, puis réessaie, ou cherche ta ville.",
  delai: "Ta position n'a pas pu être trouvée à temps. Réessaie, ou cherche ta ville.",
  indisponible: "Ta position n'a pas pu être lue. Cherche ta ville.",
  introuvable: "Ta position est trouvée, mais pas la ville qui lui correspond. Cherche-la dans la recherche.",
};
