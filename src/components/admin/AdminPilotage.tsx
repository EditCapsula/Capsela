"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Input from "@/components/Input";
import { morphologyLabel, styleLabel } from "@/lib/profile";
import {
  identifiantAbrege,
  libelleConnexion,
  libelleSource,
  lireComptes,
  lireFicheCompte,
  marquerCompteTest,
  lignesRepartition,
  lireInscriptions,
  lireRepartitions,
  lireStatistiques,
  lireSuivi,
  lireErreursGroupees,
  alertesErreurs,
  libelleErreur,
  libelleFonction,
  pourcentage,
  type CompteResume,
  type FicheCompte,
  type GroupeErreurs,
  type Lecture,
  type Repartitions,
  type SemaineInscriptions,
  type Statistiques,
  type Suivi,
} from "@/lib/adminPilotage";

/*
 * LES MODULES DE PILOTAGE DE L'ADMINISTRATION (10/12/2026, docs/administration-refonte.md) : Vue d'ensemble, Utilisateurs, Suivi.
 * Tout vient des fonctions de la migration 0072 (lecture seule, droits vérifiés dans la base). Avant la migration, chaque module le dit
 * et n'affiche aucun chiffre : jamais de donnée inventée.
 */

const NF = new Intl.NumberFormat("fr-FR");
const chiffre = (n: number) => NF.format(n);
const date = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** Ce qu'un module montre quand sa lecture n'a pas abouti. */
function EtatLecture({ lecture }: { lecture: Lecture<unknown> | null }) {
  if (!lecture) return <p className="text-[13px] text-muted-3 mt-[16px]">Chargement…</p>;
  if (lecture.etat === "migration")
    return (
      <Card className="mt-[16px] px-4 py-[16px]">
        <div className="t-titre-carte text-ink">Migration à exécuter</div>
        <p className="text-[13px] text-muted-3 leading-[1.5] mt-[6px]">
          Ce module lit ses chiffres par les fonctions de la migration 0072 (lecture seule). Tant qu&apos;elle n&apos;est pas exécutée dans
          l&apos;éditeur SQL de Supabase, rien n&apos;est affiché plutôt qu&apos;un chiffre faux.
        </p>
      </Card>
    );
  if (lecture.etat === "erreur")
    return (
      <p role="alert" className="text-[13px] text-rust mt-[16px] leading-[1.5]">
        Lecture impossible : {lecture.message}
      </p>
    );
  return null;
}

/** Une tuile de chiffre : le nombre en Manrope, ce qu'il compte, et une précision si elle change sa lecture. */
function Tuile({ valeur, libelle, detail }: { valeur: string; libelle: string; detail?: string }) {
  return (
    <Card className="px-[14px] py-[14px]">
      <div className="text-[24px] leading-none font-semibold text-ink tabular-nums" style={{ fontFamily: "var(--font-chiffres)" }}>
        {valeur}
      </div>
      <div className="text-[12.5px] text-ink mt-[8px] leading-[1.3]">{libelle}</div>
      {detail && <div className="text-[11px] text-muted-3 mt-[3px] leading-[1.35]">{detail}</div>}
    </Card>
  );
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="mt-[22px]">
      <h3 className="t-surtitre text-muted">{titre}</h3>
      <div className="mt-[10px]">{children}</div>
    </section>
  );
}

/**
 * LES INSCRIPTIONS PAR SEMAINE : une seule série, en barres fines de la couleur des actions (prune), sans légende ; le nombre de chaque
 * semaine au survol et au toucher, et le tableau des valeurs pour les lecteurs d'écran.
 */
function Inscriptions({ semaines }: { semaines: SemaineInscriptions[] }) {
  const [vue, setVue] = useState<number | null>(null);
  const max = Math.max(1, ...semaines.map((s) => s.inscriptions));
  const total = semaines.reduce((t, s) => t + s.inscriptions, 0);
  const courante = vue != null ? semaines[vue] : null;
  return (
    <Card className="px-[14px] pt-[14px] pb-[10px]">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[12.5px] text-ink">Inscriptions par semaine, {semaines.length} dernières</div>
        <div className="text-[12px] text-muted-3 tabular-nums whitespace-nowrap" aria-live="polite">
          {courante ? `Sem. du ${date(courante.semaine)} : ${chiffre(courante.inscriptions)}` : `${chiffre(total)} au total`}
        </div>
      </div>
      <div className="flex items-end gap-[2px] h-[96px] mt-[12px] border-b border-divider" aria-hidden="true">
        {semaines.map((s, i) => (
          <button
            key={s.semaine}
            type="button"
            tabIndex={-1}
            onMouseEnter={() => setVue(i)}
            onMouseLeave={() => setVue(null)}
            onClick={() => setVue(vue === i ? null : i)}
            className="flex-1 h-full flex items-end cursor-pointer"
          >
            <span
              className="block w-full rounded-t-[4px] transition-opacity"
              style={{
                height: s.inscriptions ? `${Math.max(4, (s.inscriptions / max) * 100)}%` : 2,
                background: s.inscriptions ? "var(--color-terracotta-deep)" : "var(--color-border)",
                opacity: vue == null || vue === i ? 1 : 0.45,
              }}
            />
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[10.5px] text-muted-3 mt-[6px]" aria-hidden="true">
        <span>{date(semaines[0]?.semaine)}</span>
        <span>cette semaine</span>
      </div>
      <table className="sr-only">
        <caption>Inscriptions par semaine</caption>
        <tbody>
          {semaines.map((s) => (
            <tr key={s.semaine}>
              <th scope="row">Semaine du {date(s.semaine)}</th>
              <td>{s.inscriptions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

const GENRES: Record<string, string> = { femme: "Femme", homme: "Homme", neutre: "Neutre", non_precise: "Non précisé", non_renseigne: "Non renseigné" };
const libelleMorphologie = (k: string | null) => (!k || k === "non_renseignee" ? "Non renseignée" : morphologyLabel(k) || k);
const libelleStyleAdmin = (k: string, genre: string | null = null) => styleLabel(k, genre === "homme" ? "homme" : genre === "femme" ? "femme" : null) || k;

/**
 * UNE RÉPARTITION : une barre fine par valeur, la plus fréquente d'abord ; le nombre de comptes et la part écrits en clair à côté
 * (aucune lecture par la couleur seule). Une seule série : la couleur des actions, sans légende.
 */
function Repartition({ titre, valeurs, total, libelle }: { titre: string; valeurs: Record<string, number>; total: number; libelle: (k: string) => string }) {
  const lignes = lignesRepartition(valeurs, total);
  if (!lignes.length) return null;
  const max = Math.max(...lignes.map((l) => l.n));
  return (
    <Card className="px-[14px] py-[12px]">
      <div className="text-[12.5px] text-ink">{titre}</div>
      <ul className="mt-[8px] flex flex-col gap-[9px]">
        {lignes.map((l) => (
          <li key={l.cle}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[12px] text-ink leading-[1.3]">{libelle(l.cle)}</span>
              <span className="text-[11.5px] text-muted-3 tabular-nums whitespace-nowrap">
                {chiffre(l.n)}
                {l.part != null ? ` · ${l.part} %` : ""}
              </span>
            </div>
            <div className="h-[4px] rounded-full bg-divider mt-[4px]" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${Math.max(2, (l.n / max) * 100)}%`, background: "var(--color-terracotta-deep)" }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ProfilsDeStyle() {
  const [lecture, setLecture] = useState<Lecture<Repartitions> | null>(null);
  useEffect(() => {
    let annule = false;
    void lireRepartitions().then((r) => !annule && setLecture(r));
    return () => {
      annule = true;
    };
  }, []);
  if (!lecture || lecture.etat !== "ok") return <EtatLecture lecture={lecture} />;
  const r = lecture.donnees;
  if (!r.profils) return <p className="text-[13px] text-muted-3">Aucun profil complété pour l&apos;instant.</p>;
  return (
    <div className="flex flex-col gap-[10px]">
      <p className="text-[12px] text-muted-3 leading-[1.45]">Sur {chiffre(r.profils)} profils complétés. Un profil peut avoir deux styles : leur total dépasse 100 %.</p>
      <Repartition titre="Genre" valeurs={r.genres} total={r.profils} libelle={(k) => GENRES[k] ?? k} />
      <Repartition titre="Silhouette déclarée" valeurs={r.morphologies} total={r.profils} libelle={libelleMorphologie} />
      <Repartition titre="Styles" valeurs={r.styles} total={r.profils} libelle={(k) => libelleStyleAdmin(k)} />
      <Repartition titre="Colorimétrie" valeurs={r.colorimetries} total={r.profils} libelle={(k) => (k === "non_faite" ? "Questionnaire non fait" : k)} />
    </div>
  );
}

export function VueEnsemble() {
  const [stats, setStats] = useState<Lecture<Statistiques> | null>(null);
  const [semaines, setSemaines] = useState<Lecture<SemaineInscriptions[]> | null>(null);
  useEffect(() => {
    let annule = false;
    void lireStatistiques().then((r) => !annule && setStats(r));
    void lireInscriptions(12).then((r) => !annule && setSemaines(r));
    return () => {
      annule = true;
    };
  }, []);
  if (!stats || stats.etat !== "ok") return <EtatLecture lecture={stats} />;
  const s = stats.donnees;
  const conversion = pourcentage(s.premium_actifs, s.comptes);
  const completion = pourcentage(s.profils_completes, s.comptes);
  const sources = Object.entries(s.premium_par_source);
  return (
    <div className="pb-[40px]">
      <Section titre="Les comptes">
        <div className="grid grid-cols-2 gap-[10px]">
          <Tuile
            valeur={chiffre(s.comptes)}
            libelle="Comptes créés"
            detail={s.comptes_exclus == null ? undefined : `Hors ${chiffre(s.comptes_exclus)} compte${s.comptes_exclus > 1 ? "s" : ""} administrateur${s.comptes_exclus > 1 ? "s" : ""} et de test`}
          />
          <Tuile valeur={chiffre(s.actifs_7j)} libelle="Actifs sur 7 jours" detail="Connexion, autre tenue ou tenue portée" />
          <Tuile valeur={chiffre(s.actifs_30j)} libelle="Actifs sur 30 jours" />
          <Tuile valeur={completion == null ? "—" : `${completion} %`} libelle="Profils complétés" detail={`${chiffre(s.profils_completes)} comptes`} />
        </div>
      </Section>
      {semaines?.etat === "ok" && semaines.donnees.length > 0 && (
        <Section titre="Les inscriptions">
          <Inscriptions semaines={semaines.donnees} />
        </Section>
      )}
      <Section titre="Premium">
        <div className="grid grid-cols-2 gap-[10px]">
          <Tuile valeur={chiffre(s.premium_actifs)} libelle="Abonnés Premium actifs" detail={sources.length ? sources.map(([k, n]) => `${libelleSource(k)} ${n}`).join(" · ") : undefined} />
          <Tuile valeur={conversion == null ? "—" : `${conversion} %`} libelle="Comptes passés Premium" detail="Abonnés actifs sur comptes créés" />
        </div>
      </Section>
      <Section titre="L'usage">
        <div className="grid grid-cols-2 gap-[10px]">
          <Tuile valeur={chiffre(s.autres_tenues_30j)} libelle="Autres tenues demandées, 30 jours" detail="La tenue du jour n'est pas comptée" />
          <Tuile valeur={chiffre(s.tenues_portees_30j)} libelle="Tenues portées, 30 jours" detail={`${chiffre(s.tenues_portees)} depuis le début`} />
          <Tuile valeur={chiffre(s.looks)} libelle="Looks enregistrés" />
          <Tuile valeur={chiffre(s.planifications)} libelle="Tenues planifiées" />
          <Tuile valeur={chiffre(s.valises)} libelle="Valises" />
          <Tuile valeur={chiffre(s.pieces_dressing)} libelle="Pièces dans les dressings" />
        </div>
      </Section>
      <Section titre="Les profils de style">
        <ProfilsDeStyle />
      </Section>
      <Section titre="Le catalogue">
        <div className="grid grid-cols-2 gap-[10px]">
          <Tuile valeur={chiffre(s.pieces_catalogue)} libelle="Pièces proposées" />
          <Tuile valeur={chiffre(s.pieces_gelees)} libelle="Pièces gelées" detail="En attente de validation ou retirées" />
        </div>
      </Section>
    </div>
  );
}

function LigneFiche({ libelle, valeur }: { libelle: string; valeur: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-[11px] border-b border-divider last:border-b-0">
      <span className="text-[12.5px] text-muted-3">{libelle}</span>
      <span className="text-[13px] text-ink text-right tabular-nums">{valeur}</span>
    </div>
  );
}

function Fiche({ id, onFermer }: { id: string; onFermer: () => void }) {
  const [fiche, setFiche] = useState<Lecture<FicheCompte | null> | null>(null);
  useEffect(() => {
    let annule = false;
    void lireFicheCompte(id).then((r) => !annule && setFiche(r));
    return () => {
      annule = true;
    };
  }, [id]);
  return (
    <div className="pb-[40px]">
      <button type="button" onClick={onFermer} className="t-lien text-terracotta cursor-pointer mt-[14px]" style={{ minHeight: 44 }}>
        ‹ Tous les comptes
      </button>
      {!fiche || fiche.etat !== "ok" ? (
        <EtatLecture lecture={fiche} />
      ) : !fiche.donnees ? (
        <p className="text-[13px] text-muted-3 mt-[12px]">Ce compte n&apos;existe plus.</p>
      ) : (
        <>
          <div className="t-titre-carte text-ink mt-[4px] break-all">{fiche.donnees.id}</div>
          <p className="text-[12px] text-muted-3 mt-[4px] leading-[1.45]">
            Dates, profil de style, abonnement et volumes : ni adresse, ni nom, ni photo, ni contenu du dressing.
          </p>
          <Section titre="Le compte">
            <Card className="overflow-hidden">
              <LigneFiche libelle="Inscription" valeur={date(fiche.donnees.inscrit_le)} />
              <LigneFiche libelle="Dernière connexion" valeur={date(fiche.donnees.derniere_connexion)} />
              <LigneFiche libelle="Connexion par" valeur={libelleConnexion(fiche.donnees.connexion)} />
              <LigneFiche libelle="E-mail confirmé" valeur={fiche.donnees.email_confirme ? "Oui" : "Non"} />
              <LigneFiche libelle="Profil complété" valeur={fiche.donnees.profil_complete ? "Oui" : "Non"} />
              {fiche.donnees.administrateur && <LigneFiche libelle="Rôle" valeur="Administrateur" />}
            </Card>
            {/* COMPTE DE TEST (16/12/2026) : exclu des chiffres de la vue d'ensemble. Un administrateur l'est d'office. */}
            {fiche.donnees.administrateur ? (
              <p className="text-[12px] text-muted-3 leading-[1.45] mt-[8px]">Compte administrateur : exclu des chiffres de la vue d&apos;ensemble.</p>
            ) : fiche.donnees.compte_test !== undefined ? (
              <CompteTest
                id={fiche.donnees.id}
                actif={Boolean(fiche.donnees.compte_test)}
                onChange={(v) => setFiche({ etat: "ok", donnees: { ...fiche.donnees!, compte_test: v } })}
              />
            ) : (
              <p className="text-[12px] text-muted-3 leading-[1.45] mt-[8px]">Marquer un compte de test : migration 0076 à exécuter.</p>
            )}
          </Section>
          <Section titre="Le profil de style">
            <Card className="overflow-hidden">
              <LigneFiche libelle="Genre" valeur={GENRES[fiche.donnees.genre ?? "non_renseigne"] ?? fiche.donnees.genre} />
              <LigneFiche libelle="Silhouette déclarée" valeur={libelleMorphologie(fiche.donnees.morphologie)} />
              <LigneFiche
                libelle="Styles"
                valeur={fiche.donnees.styles?.length ? fiche.donnees.styles.map((k) => libelleStyleAdmin(k, fiche.donnees!.genre)).join(", ") : "Non renseignés"}
              />
              <LigneFiche libelle="Colorimétrie" valeur={fiche.donnees.colorimetrie ?? "Questionnaire non fait"} />
            </Card>
          </Section>
          <Section titre="L'abonnement">
            <Card className="overflow-hidden">
              <LigneFiche libelle="Formule" valeur={fiche.donnees.premium ? "Premium" : "Gratuite"} />
              {fiche.donnees.premium_source && <LigneFiche libelle="Source" valeur={libelleSource(fiche.donnees.premium_source)} />}
              {fiche.donnees.premium_expire_le && <LigneFiche libelle="Échéance" valeur={date(fiche.donnees.premium_expire_le)} />}
            </Card>
          </Section>
          <Section titre="L'usage">
            <Card className="overflow-hidden">
              <LigneFiche libelle="Pièces dans le dressing" valeur={chiffre(fiche.donnees.pieces_dressing)} />
              <LigneFiche libelle="Tenues portées" valeur={chiffre(fiche.donnees.tenues_portees)} />
              <LigneFiche libelle="Dernière tenue portée" valeur={date(fiche.donnees.derniere_tenue_portee)} />
              <LigneFiche libelle="Autres tenues demandées, 30 jours" valeur={chiffre(fiche.donnees.autres_tenues_30j)} />
              <LigneFiche libelle="Looks" valeur={chiffre(fiche.donnees.looks)} />
              <LigneFiche libelle="Tenues planifiées" valeur={chiffre(fiche.donnees.planifications)} />
              <LigneFiche libelle="Valises" valeur={chiffre(fiche.donnees.valises)} />
            </Card>
          </Section>
        </>
      )}
    </div>
  );
}

export function Utilisateurs({ ouvrir }: { ouvrir?: string | null }) {
  const [page, setPage] = useState(0);
  const [saisie, setSaisie] = useState(ouvrir && ouvrir.length < 36 ? ouvrir : "");
  const [recherche, setRecherche] = useState(ouvrir && ouvrir.length < 36 ? ouvrir : "");
  const [lecture, setLecture] = useState<Lecture<CompteResume[]> | null>(null);
  const [fiche, setFiche] = useState<string | null>(ouvrir && ouvrir.length === 36 ? ouvrir : null);

  useEffect(() => {
    let annule = false;
    void lireComptes(page, recherche).then((r) => !annule && setLecture(r));
    return () => {
      annule = true;
    };
  }, [page, recherche]);

  if (fiche) return <Fiche id={fiche} onFermer={() => setFiche(null)} />;

  const comptes = lecture?.etat === "ok" ? lecture.donnees : [];
  const total = comptes[0]?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / 25));
  return (
    <div className="pb-[40px]">
      <form
        className="flex gap-2 mt-[16px]"
        onSubmit={(e) => {
          e.preventDefault();
          setLecture(null);
          setPage(0);
          setRecherche(saisie);
        }}
      >
        <Input value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Début d'un identifiant" aria-label="Chercher un compte par identifiant" enterKeyHint="search" />
        <Button variante="principal" pleine={false} className="flex-none px-5" type="submit">
          Chercher
        </Button>
      </form>
      {lecture?.etat !== "ok" ? (
        <EtatLecture lecture={lecture} />
      ) : !comptes.length ? (
        <Card className="mt-[16px] px-4 py-[18px] text-center">
          <div className="t-titre-carte text-ink">Aucun compte</div>
          <p className="text-[12.5px] text-muted-3 mt-[4px]">{recherche ? "Aucun identifiant ne commence ainsi." : "Personne ne s'est encore inscrit."}</p>
        </Card>
      ) : (
        <>
          <div className="text-[12px] text-muted-3 mt-[14px]">
            {chiffre(total)} compte{total > 1 ? "s" : ""}
            {recherche ? " trouvé" + (total > 1 ? "s" : "") : ""}, les plus récents d&apos;abord
          </div>
          <Card className="mt-[8px] overflow-hidden">
            {comptes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setFiche(c.id)}
                className="w-full flex items-center gap-3 px-4 py-[10px] border-b border-divider last:border-b-0 text-left cursor-pointer min-h-[60px]"
              >
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-[8px]">
                    <span className="text-[13.5px] text-ink tabular-nums">{identifiantAbrege(c.id)}</span>
                    {c.premium && <span className="t-pastille text-terracotta border border-terracotta rounded-full px-[7px] py-[1px]">Premium</span>}
                    {!c.profil_complete && <span className="text-[11px] text-muted-3">profil à compléter</span>}
                  </span>
                  <span className="block text-[11.5px] text-muted-3 mt-[2px] tabular-nums">
                    Inscrit le {date(c.inscrit_le)} · actif le {date(c.derniere_activite)} · {c.pieces_dressing} pièce{c.pieces_dressing > 1 ? "s" : ""}
                  </span>
                </span>
                <span aria-hidden="true" className="text-muted text-[15px]">›</span>
              </button>
            ))}
          </Card>
          {pages > 1 && (
            <div className="flex items-center justify-between mt-[12px]">
              <button type="button" disabled={page === 0} onClick={() => {
                  setLecture(null);
                  setPage(page - 1);
                }} className="t-lien text-terracotta cursor-pointer disabled:opacity-35" style={{ minHeight: 44 }}>
                ‹ Précédents
              </button>
              <span className="text-[12px] text-muted-3 tabular-nums">
                Page {page + 1} sur {pages}
              </span>
              <button type="button" disabled={page + 1 >= pages} onClick={() => {
                  setLecture(null);
                  setPage(page + 1);
                }} className="t-lien text-terracotta cursor-pointer disabled:opacity-35" style={{ minHeight: 44 }}>
                Suivants ›
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const NOMS_FONCTIONS: Record<string, string> = {
  "analyze-dressing-photo": "Analyse de photo du dressing",
  "detourer-photo": "Détourage",
  "stylist-advice": "Avis de styliste",
  "importer-tenue": "Import de tenue",
  "conseils-valise": "Conseils de valise",
  "lire-ticket": "Lecture de ticket",
  "lire-evenement": "Lecture d'événement",
};

const heure = (iso: string) => (iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

/**
 * LES ERREURS PARTAGÉES (11/12/2026, demandé : « afficher une alerte si jamais plusieurs utilisateurs ont un même message d'erreur »).
 * En tête du Suivi technique : l'alerte (une même erreur de service reçue par au moins deux comptes en 24 h), puis toutes les erreurs
 * des 24 dernières heures, regroupées. Avant la migration 0075, le module le dit et n'affiche rien d'autre.
 */
function ErreursPartagees() {
  const [lecture, setLecture] = useState<Lecture<GroupeErreurs[]> | null>(null);
  useEffect(() => {
    let annule = false;
    void lireErreursGroupees(24).then((r) => !annule && setLecture(r));
    return () => {
      annule = true;
    };
  }, []);
  if (!lecture) return null;
  if (lecture.etat === "migration")
    return (
      <Card className="mt-[16px] px-4 py-[14px]">
        <div className="t-titre-carte text-ink">Alertes d&apos;erreurs : migration à exécuter</div>
        <p className="text-[13px] text-muted-3 leading-[1.5] mt-[6px]">
          Le journal des erreurs des fonctions (migration 0075) n&apos;est pas encore dans la base : aucune alerte ne peut être calculée.
        </p>
      </Card>
    );
  if (lecture.etat === "erreur") return null;
  const groupes = lecture.donnees;
  const alertes = alertesErreurs(groupes);
  return (
    <>
      {alertes.length > 0 ? (
        <div role="alert" className="mt-[16px] rounded-[18px] bg-terracotta-deep text-cream px-4 py-[14px]">
          <div className="t-titre-carte">
            {alertes.length === 1 ? "Une erreur touche plusieurs comptes" : `${alertes.length} erreurs touchent plusieurs comptes`}
          </div>
          <ul className="mt-[8px] flex flex-col gap-[8px]">
            {alertes.map((g) => (
              <li key={`${g.fonction}:${g.code}`} className="text-[13px] leading-[1.45]">
                <strong className="font-semibold">{libelleErreur(g.code)}</strong> · {libelleFonction(g.fonction)}
                <span className="block opacity-85 text-[12px]">
                  {chiffre(g.comptes)} comptes, {chiffre(g.occurrences)} fois en 24 h · dernière le {heure(g.derniere)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-[12.5px] text-muted-3 mt-[16px]">Aucune erreur partagée par plusieurs comptes ces dernières 24 heures.</p>
      )}
      {groupes.length > 0 && (
        <Section titre="Erreurs rendues à l'app (24 h)">
          <Card className="overflow-hidden">
            {groupes.map((g) => (
              <LigneFiche
                key={`${g.fonction}:${g.code}`}
                libelle={`${libelleFonction(g.fonction)} · ${libelleErreur(g.code)} (${chiffre(g.occurrences)} fois)`}
                valeur={`${chiffre(g.comptes)} compte${g.comptes > 1 ? "s" : ""}`}
              />
            ))}
          </Card>
        </Section>
      )}
    </>
  );
}

export function SuiviTechnique() {
  const [jours, setJours] = useState(30);
  const [suivi, setSuivi] = useState<Lecture<Suivi> | null>(null);
  useEffect(() => {
    let annule = false;
    void lireSuivi(jours).then((r) => !annule && setSuivi(r));
    return () => {
      annule = true;
    };
  }, [jours]);
  return (
    <div className="pb-[40px]">
      <div className="flex gap-[6px] mt-[16px]" role="group" aria-label="Période">
        {[7, 30, 90].map((j) => (
          <button
            key={j}
            type="button"
            aria-pressed={jours === j}
            onClick={() => {
              setSuivi(null);
              setJours(j);
            }}
            className={"h-[36px] px-[14px] rounded-full border text-[12.5px] cursor-pointer " + (jours === j ? "border-terracotta text-ink" : "border-border text-muted-3")}
            style={{ borderWidth: 1.5 }}
          >
            {j} jours
          </button>
        ))}
      </div>
      <ErreursPartagees />
      {suivi?.etat !== "ok" ? (
        <EtatLecture lecture={suivi} />
      ) : (
        <>
          <Section titre="Images du catalogue">
            <div className="grid grid-cols-2 gap-[10px]">
              <Tuile valeur={chiffre(suivi.donnees.images.total)} libelle="Générations lancées" />
              <Tuile
                valeur={chiffre(suivi.donnees.images.echouees)}
                libelle="Échecs"
                detail={suivi.donnees.images.total ? `${pourcentage(suivi.donnees.images.echouees, suivi.donnees.images.total)} % des générations` : undefined}
              />
              <Tuile valeur={`${suivi.donnees.images.cout_estime.toFixed(2).replace(".", ",")} $`} libelle="Coût estimé" detail="Estimation enregistrée à chaque génération" />
            </div>
          </Section>
          <Section titre="Appels aux fonctions IA">
            {Object.keys(suivi.donnees.appels_ia).length ? (
              <Card className="overflow-hidden">
                {Object.entries(suivi.donnees.appels_ia)
                  .sort((a, b) => b[1] - a[1])
                  .map(([f, n]) => (
                    <LigneFiche key={f} libelle={NOMS_FONCTIONS[f] ?? f} valeur={chiffre(n)} />
                  ))}
              </Card>
            ) : (
              <p className="text-[13px] text-muted-3">Aucun appel sur la période.</p>
            )}
          </Section>
          {/* LES ERREURS DES PIÈCES ENCORE SANS IMAGE (17/12/2026, demandé ; migration 0077) : la base ne rend plus que le dernier échec
              d'une clé dont une pièce proposée n'a toujours pas d'image, avec ses numéros. Avant la migration, les 20 derniers échecs,
              sous leur ancien titre : la liste n'affirme rien de faux. */}
          {(() => {
            const filtrees = suivi.donnees.erreurs_images.some((e) => Array.isArray(e.pieces));
            return (
              <Section titre={filtrees ? "Pièces encore sans image" : "Dernières erreurs de génération"}>
                {suivi.donnees.erreurs_images.length ? (
                  <Card className="overflow-hidden">
                    {suivi.donnees.erreurs_images.map((e, i) => (
                      <div key={i} className="px-4 py-[10px] border-b border-divider last:border-b-0">
                        <div className="text-[11.5px] text-muted-3 tabular-nums">
                          {date(e.le)} · {e.cle}
                        </div>
                        {Array.isArray(e.pieces) && e.pieces.length > 0 && (
                          <div className="text-[12px] text-ink-soft mt-[2px]">
                            {e.pieces.length > 1 ? "Pièces" : "Pièce"} n° {e.pieces.join(", ")}
                          </div>
                        )}
                        <div className="text-[12.5px] text-ink mt-[2px] break-words">{e.erreur || "Sans message"}</div>
                      </div>
                    ))}
                  </Card>
                ) : (
                  <p className="text-[13px] text-muted-3">Aucune erreur sur la période.</p>
                )}
              </Section>
            );
          })()}
          <Section titre="Sécurité">
            <Card className="overflow-hidden">
              <LigneFiche libelle="Comptes administrateurs" valeur={chiffre(suivi.donnees.administrateurs)} />
              <LigneFiche libelle="Vérification des droits" valeur="Dans la base, à chaque lecture et écriture" />
            </Card>
          </Section>
        </>
      )}
    </div>
  );
}

/** L'interrupteur « Compte de test » d'une fiche : écrit `comptes_test` (migration 0076), l'échec est dit à l'écran. */
function CompteTest({ id, actif, onChange }: { id: string; actif: boolean; onChange: (v: boolean) => void }) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const basculer = async () => {
    setEnCours(true);
    setErreur(null);
    const r = await marquerCompteTest(id, !actif);
    setEnCours(false);
    if (r.ok) onChange(!actif);
    else setErreur(r.erreur);
  };
  return (
    <div className="mt-[10px]">
      <button
        type="button"
        role="switch"
        aria-checked={actif}
        disabled={enCours}
        onClick={() => void basculer()}
        className="w-full flex items-center justify-between gap-3 rounded-[16px] bg-card border border-border px-4 py-[12px] text-left cursor-pointer disabled:opacity-60"
      >
        <span className="min-w-0">
          <span className="block t-titre-vignette text-ink">Compte de test</span>
          <span className="block text-[12px] text-muted-3 leading-[1.4] mt-[2px]">Exclu des chiffres de la vue d&apos;ensemble.</span>
        </span>
        <span aria-hidden="true" className={"flex-shrink-0 w-[44px] h-[26px] rounded-full p-[3px] transition-colors " + (actif ? "bg-terracotta-deep" : "bg-chip-soft-bg")}>
          <span className={"block w-[20px] h-[20px] rounded-full bg-card shadow transition-transform " + (actif ? "translate-x-[18px]" : "")} />
        </span>
      </button>
      {erreur && <p role="alert" className="text-[12px] text-warm-text mt-[6px]">{erreur}</p>}
    </div>
  );
}

