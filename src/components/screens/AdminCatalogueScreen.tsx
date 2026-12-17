"use client";

import { useEffect, useState } from "react";
import AdminTextes from "@/components/AdminTextes";
import { SuiviTechnique, Utilisateurs, VueEnsemble } from "@/components/admin/AdminPilotage";
import { Partenaires } from "@/components/admin/AdminPartenaires";
import { EditionFetes } from "@/components/admin/AdminFetes";
import { BacASable } from "@/components/admin/AdminMoteur";
import { identifiantAbrege, lireComptes, type CompteResume } from "@/lib/adminPilotage";
import AppHeader from "@/components/AppHeader";
import BottomSheet from "@/components/BottomSheet";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Input, { Select } from "@/components/Input";
import { I_DOC, Surtitre } from "@/components/ProfilUI";
import { useCapsela } from "@/lib/store";
import {
  chercherArticles,
  enregistrerVersion,
  estAdministrateur,
  lireArticle,
  lireCatalogueAdmin,
  lireJournal,
  lireVersions,
  modifierArticle,
  regenererImage,
  restaurerImage,
  type ArticleAdmin,
  type EntreeJournal,
  type VersionPubliee,
} from "@/lib/adminCatalogue";
import {
  COULEURS_CATALOGUE,
  FORMALITES_CATALOGUE,
  GENRES_CATALOGUE,
  LONGUEURS_CATALOGUE,
  MANCHES_CATALOGUE,
  OCCASIONS_CATALOGUE,
  SAISONS_CATALOGUE,
  STYLES_CATALOGUE,
  basculer,
  changements,
  colonneDepuisListe,
  lienAffiliationSaisi,
  lignesDuJournal,
  listeDepuisColonne,
  saisonsDepuisColonne,
  valeursInconnues,
  type ValeursArticle,
} from "@/lib/adminCatalogueValeurs";
import {
  FILTRES_VIDES,
  categoriesPresentes,
  csvDuCatalogue,
  filtrerCatalogue,
  nombreDeFiltres,
  nomDuCsv,
  type ArticleCatalogue,
  type FiltresCatalogue,
} from "@/lib/adminCatalogueFiltres";
import { enregistrerFichierTexte } from "@/lib/exportFichier";

/*
 * L'ADMINISTRATION DU CATALOGUE (01/12/2026, demandé : « pour ne plus être dépendante de toi sur le développement » — « commence par
 * la page d'administration du catalogue »). Ouverte depuis le Profil, pour un compte inscrit dans `administrateurs` (migration 0070)
 * et lui seul : l'écran revérifie à l'ouverture, et la base refuse toute écriture d'un autre compte.
 *
 *   Pièces    chercher une pièce (nom ou numéro), modifier ses attributs dans les valeurs que le moteur connaît
 *             (adminCatalogueValeurs.ts), régénérer son image, revenir à une image précédente, lire ses modifications.
 *   Versions  annoncer la version publiée dans un store (versions_app) : la notification « mise à jour disponible » en dépend.
 *   Textes    les astuces de l'écran de chargement et le centre d'aide (textes_app, migration 0071, AdminTextes.tsx).
 *
 * Ce qui n'est pas ouvert, volontairement : créer ou supprimer une pièce, changer sa catégorie ou son type (son image et ses règles
 * en dépendent), toucher aux capsules des styles. Une modification vaut pour les sessions suivantes : l'app relit le catalogue à
 * son lancement.
 */

/*
 * LES MODULES (10/12/2026, brief « Refonte et évolution de l'administration », docs/administration-refonte.md) : les trois onglets
 * deviennent des modules rangés par domaine, chacun avec son titre et ce qu'il fait. Sur téléphone, la liste des modules puis le module
 * ouvert, sur téléphone comme sur ordinateur (l'app garde sa largeur de téléphone : une seconde colonne n'y tient pas, vérifié en rendu).
 * Seuls les modules réellement branchés sur des données sont listés : les autres
 * (intelligence mode, affiliation, fonctionnalités) viendront avec leurs données, jamais en coquille vide.
 */
type Module = "ensemble" | "pieces" | "partenaires" | "moteur" | "fetes" | "utilisateurs" | "textes" | "versions" | "suivi";
const MODULES: { id: Module; groupe: string; titre: string; description: string }[] = [
  { id: "ensemble", groupe: "Pilotage", titre: "Vue d'ensemble", description: "Comptes, activité, Premium, usage et catalogue, en chiffres réels." },
  { id: "pieces", groupe: "Catalogue", titre: "Pièces", description: "Chercher et filtrer les pièces, exporter la liste en CSV, modifier leurs attributs, leur image et leur lien partenaire." },
  // 11/12/2026, demandé : « j'aimerais voir les pièces des partenaires et où elles s'affichent » (AdminPartenaires.tsx).
  { id: "partenaires", groupe: "Catalogue", titre: "Pièces partenaires", description: "Les pièces des marques partenaires, leur stock, et les capsules et écrans où elles apparaissent." },
  // 17/12/2026, lot 2 (AdminMoteur.tsx, adminBacASable.ts) : le bac à sable des règles.
  { id: "moteur", groupe: "Catalogue", titre: "Moteur", description: "Le bac à sable des règles : une capsule et des tenues pour un profil, une occasion et une météo, et pourquoi une pièce n'est pas proposée." },
  { id: "utilisateurs", groupe: "Utilisateurs", titre: "Comptes", description: "Les comptes, leur abonnement et leur usage — sans donnée personnelle." },
  // 11/12/2026, demandé : « tu fais l'administration aussi » (AdminFetes.tsx).
  { id: "fetes", groupe: "Contenus", titre: "Édition fêtes", description: "L'état de l'édition, ce que le catalogue lui donne par style et par ambiance, et les pulls de Noël." },
  { id: "textes", groupe: "Contenus", titre: "Textes et aide", description: "Astuces de chargement et questions du centre d'aide, en français et en anglais." },
  { id: "versions", groupe: "Application", titre: "Versions", description: "La version publiée sur chaque store : elle déclenche l'avis de mise à jour." },
  { id: "suivi", groupe: "Monitoring", titre: "Suivi technique", description: "Générations d'images, erreurs, appels aux fonctions IA et accès." },
];

const CATEGORIES_A_LONGUEUR = /robe|jupe|manteau|veste/;
const CATEGORIES_A_MANCHES = /haut|pull|maille|robe|veste|manteau|combinaison/;

function valeursDe(a: ArticleAdmin): ValeursArticle {
  return {
    name: a.name,
    genre: a.genre,
    styles: a.styles,
    saison_capsule: a.saison_capsule,
    occasions: a.occasions,
    niveau_formalite: a.niveau_formalite,
    manches: a.manches,
    longueur: a.longueur,
    couleur_dominante: a.couleur_dominante,
    hex: a.hex,
    lien_affiliation: a.lien_affiliation,
  };
}

function Pastilles({ valeurs, choisies, onBasculer, libelle }: { valeurs: readonly { valeur: string; libelle: string }[]; choisies: string[]; onBasculer: (v: string) => void; libelle: string }) {
  const cle = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return (
    <div className="flex flex-wrap gap-2 mt-[8px]" role="group" aria-label={libelle}>
      {valeurs.map((v) => {
        const on = choisies.some((c) => cle(c) === cle(v.valeur));
        return (
          <button
            key={v.valeur}
            type="button"
            aria-pressed={on}
            onClick={() => onBasculer(v.valeur)}
            className={
              "inline-flex items-center rounded-full px-[12px] text-[12.5px] cursor-pointer border transition-colors " +
              (on ? "bg-terracotta border-terracotta text-cream font-semibold" : "bg-card border-sand-border text-ink")
            }
            style={{ minHeight: 40 }}
          >
            {v.libelle}
          </button>
        );
      })}
    </div>
  );
}

function Conservees({ valeurs }: { valeurs: string[] }) {
  if (!valeurs.length) return null;
  return <p className="text-[11.5px] text-muted mt-[6px]">Conservées telles quelles : {valeurs.join(", ")}</p>;
}

function Champ({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="mt-[18px]">
      <div className="t-surtitre text-muted">{titre}</div>
      <div className="mt-[8px]">{children}</div>
    </div>
  );
}

function Editeur({ depart, onFermer }: { depart: ArticleAdmin; onFermer: () => void }) {
  const [article, setArticle] = useState(depart);
  const [v, setV] = useState<ValeursArticle>(() => valeursDe(depart));
  const [lien, setLien] = useState(depart.lien_affiliation ?? "");
  const [message, setMessage] = useState<{ ton: "ok" | "erreur"; texte: string } | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [confirmerImage, setConfirmerImage] = useState(false);
  const [journal, setJournal] = useState<EntreeJournal[]>([]);

  useEffect(() => {
    let annule = false;
    void lireJournal(article.id).then((j) => {
      if (!annule) setJournal(j);
    });
    return () => {
      annule = true;
    };
  }, [article]);

  const lienLu = lienAffiliationSaisi(lien);
  const apres: ValeursArticle = { ...v, lien_affiliation: lienLu.ok ? lienLu.valeur : v.lien_affiliation };
  const diff = changements(valeursDe(article), apres);
  const aEnregistrer = Object.keys(diff).length > 0 && lienLu.ok;
  const categorie = (article.category ?? "").toLowerCase();

  const styles = listeDepuisColonne(v.styles);
  const saisons = saisonsDepuisColonne(v.saison_capsule);
  const occasions = listeDepuisColonne(v.occasions);
  const couleurConnue = COULEURS_CATALOGUE.some((c) => c.nom === v.couleur_dominante);
  const formaliteConnue = FORMALITES_CATALOGUE.some((f) => f.valeur === v.niveau_formalite);

  const enregistrer = async () => {
    setOccupe(true);
    setMessage(null);
    const r = await modifierArticle(article.id, diff);
    setOccupe(false);
    if (!r.ok) return setMessage({ ton: "erreur", texte: r.erreur });
    setArticle(r.article);
    setV(valeursDe(r.article));
    setLien(r.article.lien_affiliation ?? "");
    setMessage({ ton: "ok", texte: "Enregistré. Le changement s'appliquera au prochain lancement de l'app." });
  };

  const regenerer = async () => {
    setConfirmerImage(false);
    setOccupe(true);
    setMessage(null);
    const r = await regenererImage(article);
    setOccupe(false);
    if (!r.ok) return setMessage({ ton: "erreur", texte: r.erreur });
    const relu = await lireArticle(article.id);
    setArticle(relu ?? { ...article, url_image: r.url });
    setMessage({ ton: "ok", texte: "Nouvelle image générée. L'ancienne reste disponible dans les modifications, plus bas." });
  };

  const restaurer = async (url: string) => {
    setOccupe(true);
    setMessage(null);
    const r = await restaurerImage(article.id, url);
    setOccupe(false);
    if (!r.ok) return setMessage({ ton: "erreur", texte: r.erreur });
    const relu = await lireArticle(article.id);
    if (relu) setArticle(relu);
    setMessage({ ton: "ok", texte: "L'image précédente est rétablie." });
  };

  const image = article.affiliate_image_url || article.url_image;

  return (
    <div className="pb-[40px]">
      <button type="button" onClick={onFermer} className="mt-[14px] text-[13px] text-terracotta underline underline-offset-4 cursor-pointer min-h-[44px]">
        Revenir à la recherche
      </button>
      <Card className="p-4 mt-[6px]">
        <div className="flex gap-4 items-start">
          <div className="w-[96px] h-[120px] rounded-bloc bg-warm-bg flex-none overflow-hidden flex items-center justify-center">
            {/* Site statique (output: "export") : <img>, jamais next/image avec son chargeur par défaut (CLAUDE.md). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {image ? <img src={image} alt="" className="w-full h-full object-contain" /> : <span className="text-[11px] text-muted">Sans image</span>}
          </div>
          <div className="min-w-0">
            <div className="t-titre-carte text-ink">{article.name}</div>
            <div className="text-[12px] text-muted-3 mt-[4px]">
              n° {article.id} · {article.category ?? "catégorie ?"}
              {article.sous_type ? ` · ${article.sous_type}` : ""}
            </div>
            {article.affiliate_image_url && <div className="text-[11.5px] text-muted mt-[6px]">Image de la marque affichée (prioritaire sur l&apos;image générée).</div>}
            <Button variante="contour" className="mt-[10px]" disabled={occupe} onClick={() => setConfirmerImage(true)}>
              Régénérer l&apos;image
            </Button>
          </div>
        </div>
      </Card>

      <Champ titre="Nom">
        <Input value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value || null })} aria-label="Nom de la pièce" />
      </Champ>

      <Champ titre="Genre">
        <Select value={v.genre ?? ""} onChange={(e) => setV({ ...v, genre: e.target.value || null })} aria-label="Genre">
          <option value="">Non renseigné</option>
          {GENRES_CATALOGUE.map((g) => (
            <option key={g.valeur} value={g.valeur}>
              {g.libelle}
            </option>
          ))}
        </Select>
      </Champ>

      <Champ titre="Couleur">
        <Select
          value={v.couleur_dominante ?? ""}
          onChange={(e) => {
            const c = COULEURS_CATALOGUE.find((x) => x.nom === e.target.value);
            setV({ ...v, couleur_dominante: e.target.value || null, hex: c ? c.hex : v.hex });
          }}
          aria-label="Couleur"
        >
          <option value="">Non renseignée</option>
          {!couleurConnue && v.couleur_dominante && <option value={v.couleur_dominante}>{v.couleur_dominante} (valeur actuelle)</option>}
          {COULEURS_CATALOGUE.map((c) => (
            <option key={c.nom} value={c.nom}>
              {c.nom}
            </option>
          ))}
        </Select>
      </Champ>

      <Champ titre="Formalité">
        <Select value={v.niveau_formalite ?? ""} onChange={(e) => setV({ ...v, niveau_formalite: e.target.value || null })} aria-label="Formalité">
          <option value="">Non renseignée</option>
          {!formaliteConnue && v.niveau_formalite && <option value={v.niveau_formalite}>{v.niveau_formalite} (valeur actuelle)</option>}
          {FORMALITES_CATALOGUE.map((f) => (
            <option key={f.valeur} value={f.valeur}>
              {f.libelle}
            </option>
          ))}
        </Select>
      </Champ>

      {CATEGORIES_A_MANCHES.test(categorie) && (
        <Champ titre="Manches">
          <Select value={v.manches ?? ""} onChange={(e) => setV({ ...v, manches: e.target.value || null })} aria-label="Manches">
            <option value="">Non renseignées</option>
            {MANCHES_CATALOGUE.map((m) => (
              <option key={m.valeur} value={m.valeur}>
                {m.libelle}
              </option>
            ))}
          </Select>
        </Champ>
      )}

      {CATEGORIES_A_LONGUEUR.test(categorie) && (
        <Champ titre="Longueur">
          <Select value={v.longueur ?? ""} onChange={(e) => setV({ ...v, longueur: e.target.value || null })} aria-label="Longueur">
            <option value="">Non renseignée</option>
            {LONGUEURS_CATALOGUE.map((l) => (
              <option key={l.valeur} value={l.valeur}>
                {l.libelle}
              </option>
            ))}
          </Select>
        </Champ>
      )}

      <Champ titre="Styles">
        <Pastilles
          libelle="Styles"
          valeurs={STYLES_CATALOGUE.map((s) => ({ valeur: s, libelle: s }))}
          choisies={styles}
          onBasculer={(s) => setV({ ...v, styles: colonneDepuisListe(basculer(styles, s), STYLES_CATALOGUE) })}
        />
        <Conservees valeurs={valeursInconnues(v.styles, STYLES_CATALOGUE)} />
      </Champ>

      <Champ titre="Saisons">
        <Pastilles
          libelle="Saisons"
          valeurs={SAISONS_CATALOGUE.map((s) => ({ valeur: s, libelle: s }))}
          choisies={saisons}
          onBasculer={(s) => setV({ ...v, saison_capsule: colonneDepuisListe(basculer(saisons, s), SAISONS_CATALOGUE) })}
        />
      </Champ>

      <Champ titre="Occasions">
        <Pastilles
          libelle="Occasions"
          valeurs={OCCASIONS_CATALOGUE}
          choisies={occasions}
          onBasculer={(o) => setV({ ...v, occasions: colonneDepuisListe(basculer(occasions, o), OCCASIONS_CATALOGUE.map((x) => x.valeur)) })}
        />
        <Conservees valeurs={valeursInconnues(v.occasions, OCCASIONS_CATALOGUE.map((x) => x.valeur))} />
      </Champ>

      <Champ titre="Lien d'affiliation">
        <Input value={lien} onChange={(e) => setLien(e.target.value)} placeholder="https://…" inputMode="url" aria-label="Lien d'affiliation" />
        {!lienLu.ok && <p className="text-[12px] text-terracotta mt-[6px]">{lienLu.erreur}</p>}
        <p className="text-[11.5px] text-muted mt-[6px]">Vide : pas de bouton « Acheter ». Rempli : le bouton s&apos;affiche, avec la mention « Lien partenaire ».</p>
      </Champ>

      {message && (
        <p role="status" className={"text-[13px] mt-[18px] " + (message.ton === "ok" ? "text-ink" : "text-terracotta")}>
          {message.texte}
        </p>
      )}
      <Button variante="principal" className="mt-[18px]" disabled={!aEnregistrer || occupe} onClick={enregistrer}>
        {occupe ? "Un instant…" : aEnregistrer ? "Enregistrer les modifications" : "Aucune modification"}
      </Button>

      {journal.length > 0 && (
        <>
          <Surtitre icone={I_DOC}>Modifications</Surtitre>
          <Card className="p-4">
            {journal.map((e) => {
              const lignes = lignesDuJournal(e.avant, e.apres);
              const ancienneImage = typeof e.avant.url_image === "string" && e.avant.url_image !== e.apres.url_image ? e.avant.url_image : null;
              if (!lignes.length) return null;
              return (
                <div key={e.id} className="py-[10px] border-b border-border last:border-b-0">
                  <div className="text-[11.5px] text-muted-3">{new Date(e.modifie_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</div>
                  {lignes.map((l) => (
                    <div key={l} className="text-[12.5px] text-ink mt-[3px] break-words">
                      {l}
                    </div>
                  ))}
                  {ancienneImage && ancienneImage !== article.url_image && (
                    <button type="button" disabled={occupe} onClick={() => restaurer(ancienneImage)} className="mt-[6px] text-[12.5px] text-terracotta underline underline-offset-4 cursor-pointer min-h-[44px] disabled:opacity-50">
                      Revenir à l&apos;image d&apos;avant
                    </button>
                  )}
                </div>
              );
            })}
          </Card>
        </>
      )}

      <BottomSheet title="Régénérer l'image ?" open={confirmerImage} onClose={() => setConfirmerImage(false)}>
        <p className="text-[13px] text-ink leading-[1.5]">
          Une nouvelle image est générée à partir du nom, du type, de la couleur et des détails de la pièce. La génération est payante ;
          l&apos;image actuelle reste disponible pour y revenir.
        </p>
        <Button variante="principal" className="mt-5" onClick={regenerer}>
          Générer une nouvelle image
        </Button>
        <Button variante="contour" className="mt-[10px]" onClick={() => setConfirmerImage(false)}>
          Annuler
        </Button>
      </BottomSheet>
    </div>
  );
}

/*
 * LES FILTRES ET L'EXPORT (16/12/2026, lot 2, adminCatalogueFiltres.ts). Le module lit tout le catalogue à l'ouverture et le filtre
 * sur l'appareil : le champ du haut cherche par nom ou numéro à chaque lettre, « Filtres » ouvre les critères, « Exporter en CSV »
 * enregistre la liste affichée. 50 pièces à la fois, « Afficher plus » pour la suite. Si la lecture complète échoue, l'ancienne
 * recherche (30 résultats, par la base) reste disponible.
 */
const PAR_PAGE = 50;

function ListePieces({ pieces, onOuvrir }: { pieces: readonly ArticleAdmin[]; onOuvrir: (a: ArticleAdmin) => void }) {
  return (
    <Card className="mt-[14px] overflow-hidden">
      {pieces.map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => onOuvrir(a)}
          className="w-full flex items-center gap-3 px-4 py-[10px] border-b border-border last:border-b-0 text-left cursor-pointer min-h-[64px]"
        >
          <div className="w-[44px] h-[52px] rounded-[10px] bg-warm-bg flex-none overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(a.affiliate_image_url || a.url_image) && <img src={(a.affiliate_image_url || a.url_image)!} alt="" loading="lazy" className="w-full h-full object-contain" />}
          </div>
          <div className="min-w-0">
            <div className="text-[14px] text-ink truncate">{a.name}</div>
            <div className="text-[11.5px] text-muted-3">
              n° {a.id} · {a.category ?? "?"} · {a.genre ?? "?"}
              {a.lien_affiliation ? " · lien partenaire" : ""}
              {(a as Partial<ArticleCatalogue>).frozen === true ? " · gelée" : ""}
            </div>
          </div>
        </button>
      ))}
    </Card>
  );
}

function RechercheSimple({ onOuvrir }: { onOuvrir: (a: ArticleAdmin) => void }) {
  const [texte, setTexte] = useState("");
  const [resultats, setResultats] = useState<ArticleAdmin[] | null>(null);
  const [cherche, setCherche] = useState(false);
  return (
    <>
      <form
        className="flex gap-2 mt-[16px]"
        onSubmit={async (e) => {
          e.preventDefault();
          setCherche(true);
          setResultats(await chercherArticles(texte));
          setCherche(false);
        }}
      >
        <Input value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Nom ou numéro de la pièce" aria-label="Chercher une pièce" enterKeyHint="search" />
        <Button variante="principal" pleine={false} className="flex-none px-5" type="submit" disabled={!texte.trim() || cherche}>
          Chercher
        </Button>
      </form>
      {resultats && !resultats.length && <p className="text-[13px] text-muted-3 mt-[16px]">Aucune pièce trouvée.</p>}
      {resultats && resultats.length > 0 && <ListePieces pieces={resultats} onOuvrir={onOuvrir} />}
    </>
  );
}

function ChoixFiltre({ titre, valeur, onChange, options }: { titre: string; valeur: string; onChange: (v: string) => void; options: readonly { valeur: string; libelle: string }[] }) {
  return (
    <label className="block">
      <span className="block text-[11.5px] text-muted-3 mb-[4px]">{titre}</span>
      <Select value={valeur} onChange={(e) => onChange(e.target.value)} aria-label={titre}>
        <option value="">Toutes</option>
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </Select>
    </label>
  );
}

const enOptions = (valeurs: readonly string[]) => valeurs.map((v) => ({ valeur: v, libelle: v }));

function Pieces({ initiale = null }: { initiale?: ArticleAdmin | null }) {
  const [ouvert, setOuvert] = useState<ArticleAdmin | null>(initiale);
  const [catalogue, setCatalogue] = useState<ArticleCatalogue[] | null | "chargement">("chargement");
  const [filtres, setFiltres] = useState<FiltresCatalogue>(FILTRES_VIDES);
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [affichees, setAffichees] = useState(PAR_PAGE);
  const [export_, setExport] = useState<"" | "en_cours" | "echec">("");

  useEffect(() => {
    let annule = false;
    void lireCatalogueAdmin().then((c) => !annule && setCatalogue(c));
    return () => {
      annule = true;
    };
  }, []);

  const fermer = async () => {
    const id = ouvert?.id;
    setOuvert(null);
    if (id === undefined || !Array.isArray(catalogue)) return;
    // La pièce a pu changer dans l'éditeur : relue seule, elle remplace son ancienne version (son état gelé ne change pas ici).
    const relue = await lireArticle(id);
    if (relue) setCatalogue((c) => (Array.isArray(c) ? c.map((a) => (a.id === id ? { ...relue, frozen: a.frozen } : a)) : c));
  };

  if (ouvert) return <Editeur key={ouvert.id} depart={ouvert} onFermer={() => void fermer()} />;

  if (catalogue === "chargement") return <p className="text-[13px] text-muted mt-[16px]" role="status">Lecture du catalogue…</p>;
  if (catalogue === null) {
    return (
      <div className="pb-[40px]">
        <p className="text-[12px] text-muted-3 mt-[16px] leading-[1.5]">Le catalogue complet n&apos;a pas pu être lu : les filtres et l&apos;export sont indisponibles. La recherche par nom ou par numéro reste possible.</p>
        <RechercheSimple onOuvrir={setOuvert} />
      </div>
    );
  }

  const changer = (k: keyof FiltresCatalogue, v: string) => {
    setFiltres((f) => ({ ...f, [k]: v }));
    setAffichees(PAR_PAGE);
  };
  const liste = filtrerCatalogue(catalogue, filtres);
  const nbFiltres = nombreDeFiltres({ ...filtres, texte: "" });

  const exporter = async () => {
    setExport("en_cours");
    const r = await enregistrerFichierTexte(nomDuCsv(), csvDuCatalogue(liste), "text/csv;charset=utf-8");
    setExport(r === "echec" ? "echec" : "");
  };

  return (
    <div className="pb-[40px]">
      <div className="mt-[16px]">
        <Input
          value={filtres.texte}
          onChange={(e) => changer("texte", e.target.value)}
          placeholder="Nom ou numéro de la pièce"
          aria-label="Chercher une pièce"
          enterKeyHint="search"
        />
      </div>
      <div className="flex items-center justify-between gap-3 mt-[12px]">
        <button
          type="button"
          onClick={() => setFiltresOuverts((o) => !o)}
          aria-expanded={filtresOuverts}
          className="text-[13px] text-terracotta underline cursor-pointer min-h-[44px]"
        >
          {filtresOuverts ? "Masquer les filtres" : nbFiltres ? `Filtres (${nbFiltres})` : "Filtres"}
        </button>
        {nombreDeFiltres(filtres) > 0 && (
          <button
            type="button"
            onClick={() => {
              setFiltres(FILTRES_VIDES);
              setAffichees(PAR_PAGE);
            }}
            className="text-[12px] text-muted cursor-pointer min-h-[44px]"
          >
            Tout effacer
          </button>
        )}
      </div>
      {filtresOuverts && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-[10px] mt-[4px]">
          <ChoixFiltre titre="Catégorie" valeur={filtres.categorie} onChange={(v) => changer("categorie", v)} options={enOptions(categoriesPresentes(catalogue))} />
          <ChoixFiltre titre="Genre" valeur={filtres.genre} onChange={(v) => changer("genre", v)} options={GENRES_CATALOGUE} />
          <ChoixFiltre titre="Style" valeur={filtres.style} onChange={(v) => changer("style", v)} options={enOptions(STYLES_CATALOGUE)} />
          <ChoixFiltre titre="Saison" valeur={filtres.saison} onChange={(v) => changer("saison", v)} options={enOptions(SAISONS_CATALOGUE)} />
          <ChoixFiltre titre="Occasion" valeur={filtres.occasion} onChange={(v) => changer("occasion", v)} options={OCCASIONS_CATALOGUE} />
          <ChoixFiltre titre="Formalité" valeur={filtres.formalite} onChange={(v) => changer("formalite", v)} options={FORMALITES_CATALOGUE} />
          <ChoixFiltre
            titre="Image"
            valeur={filtres.image}
            onChange={(v) => changer("image", v)}
            options={[
              { valeur: "avec", libelle: "Avec image" },
              { valeur: "sans", libelle: "Sans image" },
            ]}
          />
          <ChoixFiltre
            titre="Lien partenaire"
            valeur={filtres.lien}
            onChange={(v) => changer("lien", v)}
            options={[
              { valeur: "avec", libelle: "Avec lien" },
              { valeur: "sans", libelle: "Sans lien" },
            ]}
          />
          <ChoixFiltre
            titre="État"
            valeur={filtres.etat}
            onChange={(v) => changer("etat", v)}
            options={[
              { valeur: "actives", libelle: "Proposées" },
              { valeur: "gelees", libelle: "Gelées" },
            ]}
          />
        </div>
      )}
      <div className="flex items-center justify-between gap-3 mt-[14px]">
        <span className="text-[12px] text-muted-3">
          <span className="t-chiffre">{liste.length}</span> pièce{liste.length > 1 ? "s" : ""} sur <span className="t-chiffre">{catalogue.length}</span>
        </span>
        <Button variante="secondaire" pleine={false} className="flex-none px-4" onClick={() => void exporter()} disabled={!liste.length || export_ === "en_cours"}>
          {export_ === "en_cours" ? "Export…" : "Exporter en CSV"}
        </Button>
      </div>
      {export_ === "echec" && <p className="text-[12px] text-terracotta mt-[8px]">Le fichier n&apos;a pas pu être enregistré. Réessaie.</p>}
      {!liste.length && <p className="text-[13px] text-muted-3 mt-[16px]">Aucune pièce ne correspond à ces filtres.</p>}
      {liste.length > 0 && <ListePieces pieces={liste.slice(0, affichees)} onOuvrir={setOuvert} />}
      {liste.length > affichees && (
        <div className="mt-[12px]">
          <Button variante="secondaire" onClick={() => setAffichees((n) => n + PAR_PAGE)}>
            Afficher {Math.min(PAR_PAGE, liste.length - affichees)} de plus
          </Button>
        </div>
      )}
    </div>
  );
}

function CarteVersion({ plateforme, actuelle, onEnregistree }: { plateforme: "android" | "ios"; actuelle: VersionPubliee | undefined; onEnregistree: () => void }) {
  const [version, setVersion] = useState(actuelle?.version ?? "");
  const [numero, setNumero] = useState(actuelle ? String(actuelle.numero) : "");
  const [confirmer, setConfirmer] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const nom = plateforme === "android" ? "Android (Google Play)" : "iPhone (App Store)";
  const n = Number(numero);
  const valide = version.trim() !== "" && Number.isInteger(n) && n > 0;
  const change = !actuelle || actuelle.version !== version.trim() || actuelle.numero !== n;

  const enregistrer = async () => {
    setConfirmer(false);
    const r = await enregistrerVersion(plateforme, version, n, null);
    setMessage(r.ok ? "Version annoncée." : r.erreur);
    if (r.ok) onEnregistree();
  };

  return (
    <Card className="p-4 mt-[14px]">
      <div className="t-titre-carte text-ink">{nom}</div>
      <div className="text-[12px] text-muted-3 mt-[4px]">
        {actuelle ? `Annoncée : ${actuelle.version} (${actuelle.numero})` : "Aucune version annoncée"}
      </div>
      <div className="grid grid-cols-2 gap-2 mt-[12px]">
        <Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="2.8" aria-label={`Nom de version ${nom}`} />
        <Input value={numero} onChange={(e) => setNumero(e.target.value.replace(/\D/g, ""))} placeholder="108" inputMode="numeric" aria-label={`Numéro de build ${nom}`} />
      </div>
      {message && (
        <p role="status" className="text-[12.5px] text-ink mt-[10px]">
          {message}
        </p>
      )}
      <Button variante="contour" className="mt-[12px]" disabled={!valide || !change} onClick={() => setConfirmer(true)}>
        Annoncer cette version
      </Button>
      <BottomSheet title="Annoncer cette version ?" open={confirmer} onClose={() => setConfirmer(false)}>
        <p className="text-[13px] text-ink leading-[1.5]">
          Les personnes qui ont un build plus ancien sur {nom} recevront la notification « mise à jour disponible ». À faire seulement une
          fois la version {version.trim()} ({n}) publiée dans le store.
        </p>
        <Button variante="principal" className="mt-5" onClick={enregistrer}>
          Annoncer {version.trim()} ({n})
        </Button>
        <Button variante="contour" className="mt-[10px]" onClick={() => setConfirmer(false)}>
          Annuler
        </Button>
      </BottomSheet>
    </Card>
  );
}

function Versions() {
  const [versions, setVersions] = useState<VersionPubliee[] | null>(null);
  const [tour, setTour] = useState(0);
  useEffect(() => {
    let annule = false;
    void lireVersions().then((l) => {
      if (!annule) setVersions(l);
    });
    return () => {
      annule = true;
    };
  }, [tour]);
  if (!versions) return <p className="text-[13px] text-muted-3 mt-[16px]">Chargement…</p>;
  return (
    <div className="pb-[40px]">
      {(["android", "ios"] as const).map((p) => (
        <CarteVersion key={`${p}-${tour}`} plateforme={p} actuelle={versions.find((v) => v.plateforme === p)} onEnregistree={() => setTour((t) => t + 1)} />
      ))}
    </div>
  );
}

/** La recherche globale : une pièce (nom ou numéro) ou un compte (début d'identifiant). */
function RechercheGlobale({ onPiece, onCompte }: { onPiece: (a: ArticleAdmin) => void; onCompte: (id: string) => void }) {
  const [texte, setTexte] = useState("");
  const [pieces, setPieces] = useState<ArticleAdmin[] | null>(null);
  const [comptes, setComptes] = useState<CompteResume[]>([]);
  const [cherche, setCherche] = useState(false);
  const chercher = async () => {
    const t = texte.trim();
    if (!t) return;
    setCherche(true);
    const [p, c] = await Promise.all([
      chercherArticles(t),
      /^[0-9a-f]{4,}[0-9a-f-]*$/i.test(t) && !/^\d+$/.test(t) ? lireComptes(0, t) : Promise.resolve(null),
    ]);
    setPieces(p);
    setComptes(c?.etat === "ok" ? c.donnees.slice(0, 5) : []);
    setCherche(false);
  };
  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void chercher();
        }}
      >
        <Input value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Pièce, n° ou identifiant" aria-label="Chercher dans l'administration" enterKeyHint="search" />
        <Button variante="principal" pleine={false} className="flex-none px-5" type="submit" disabled={!texte.trim() || cherche}>
          Chercher
        </Button>
      </form>
      {pieces && !pieces.length && !comptes.length && <p className="text-[13px] text-muted-3 mt-[12px]">Rien trouvé.</p>}
      {(comptes.length > 0 || (pieces && pieces.length > 0)) && (
        <Card className="mt-[10px] overflow-hidden">
          {comptes.map((c) => (
            <button key={c.id} type="button" onClick={() => onCompte(c.id)} className="w-full flex items-center justify-between gap-3 px-4 py-[10px] border-b border-divider text-left cursor-pointer min-h-[52px]">
              <span className="text-[13.5px] text-ink tabular-nums">{identifiantAbrege(c.id)}</span>
              <span className="text-[11.5px] text-muted-3">Compte</span>
            </button>
          ))}
          {(pieces ?? []).slice(0, 8).map((a) => (
            <button key={a.id} type="button" onClick={() => onPiece(a)} className="w-full flex items-center justify-between gap-3 px-4 py-[10px] border-b border-divider last:border-b-0 text-left cursor-pointer min-h-[52px]">
              <span className="text-[13.5px] text-ink truncate">{a.name}</span>
              <span className="text-[11.5px] text-muted-3 flex-none">Pièce n° {a.id}</span>
            </button>
          ))}
        </Card>
      )}
    </div>
  );
}

function ListeModules({ onChoisir }: { onChoisir: (m: Module) => void }) {
  return (
    <nav aria-label="Modules de l'administration" className="flex flex-col gap-[8px]">
      {MODULES.map((m) => {
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChoisir(m.id)}
            className="w-full text-left rounded-bloc border border-border bg-card px-4 py-[12px] cursor-pointer"
            style={{ borderWidth: 1.5 }}
          >
            <span className="block t-pastille text-muted">{m.groupe}</span>
            <span className="flex items-center justify-between gap-3 mt-[3px]">
              <span className="t-titre-carte text-ink">{m.titre}</span>
              <span aria-hidden="true" className="text-muted text-[15px]">›</span>
            </span>
            <span className="block text-[12px] text-muted-3 leading-[1.4] mt-[3px]">{m.description}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default function AdminCatalogueScreen() {
  const { actions } = useCapsela();
  const [acces, setAcces] = useState<"verification" | "oui" | "non">("verification");
  // null : la liste des modules.
  const [module, setModule] = useState<Module | null>(null);
  const [pieceOuverte, setPieceOuverte] = useState<ArticleAdmin | null>(null);
  const [compteOuvert, setCompteOuvert] = useState<string | null>(null);
  const [cle, setCle] = useState(0);

  useEffect(() => {
    let annule = false;
    void estAdministrateur().then((ok) => {
      if (!annule) setAcces(ok ? "oui" : "non");
    });
    return () => {
      annule = true;
    };
  }, []);

  const ouvrir = (m: Module, piece: ArticleAdmin | null = null, compte: string | null = null) => {
    setPieceOuverte(piece);
    setCompteOuvert(compte);
    setModule(m);
    setCle((k) => k + 1);
  };
  const affiche = module ?? "ensemble";
  const def = MODULES.find((m) => m.id === affiche)!;

  return (
    <div className="scrollarea absolute inset-0 overflow-y-auto px-6 pt-[6px] pb-safe-nav">
      <AppHeader
        onBack={module ? () => setModule(null) : actions.goProfile}
        backLabel={module ? "Revenir aux modules" : "Revenir au profil"}
        titre={<>L&apos;<span className="italic">administration</span></>}
      />
      {acces === "verification" && <p className="text-[13px] text-muted-3 mt-[18px]">Vérification de l&apos;accès…</p>}
      {acces === "non" && (
        <p className="text-[13px] text-ink mt-[18px] leading-[1.5]">
          Ce compte n&apos;a pas accès à l&apos;administration. L&apos;accès se donne dans la table « administrateurs » (migration 0070).
        </p>
      )}
      {acces === "oui" && (
        <div className="pt-[14px]">
          <aside className={module ? "hidden" : ""}>
            <p className="text-[13px] text-muted-3 leading-[1.5] mb-[14px]">Le centre de pilotage de Capsela : chaque chiffre vient de la base, chaque modification est vérifiée par elle.</p>
            <RechercheGlobale onPiece={(a) => ouvrir("pieces", a)} onCompte={(id) => ouvrir("utilisateurs", null, id)} />
            <div className="mt-[18px]">
              <ListeModules onChoisir={(m) => ouvrir(m)} />
            </div>
          </aside>
          <main className={module ? "" : "hidden"}>
            <div className="t-pastille text-muted">{def.groupe}</div>
            <h2 className="t-titre-section text-ink mt-[4px]">{def.titre}</h2>
            <p className="text-[12.5px] text-muted-3 leading-[1.45] mt-[4px]">{def.description}</p>
            <div key={cle}>
              {affiche === "ensemble" ? (
                <VueEnsemble />
              ) : affiche === "pieces" ? (
                <Pieces initiale={pieceOuverte} />
              ) : affiche === "partenaires" ? (
                <Partenaires onOuvrir={(id) => void lireArticle(id).then((a) => a && ouvrir("pieces", a))} />
              ) : affiche === "moteur" ? (
                <BacASable />
              ) : affiche === "fetes" ? (
                <EditionFetes onOuvrir={(id) => void lireArticle(id).then((a) => a && ouvrir("pieces", a))} />
              ) : affiche === "utilisateurs" ? (
                <Utilisateurs ouvrir={compteOuvert} />
              ) : affiche === "textes" ? (
                <AdminTextes />
              ) : affiche === "versions" ? (
                <Versions />
              ) : (
                <SuiviTechnique />
              )}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
