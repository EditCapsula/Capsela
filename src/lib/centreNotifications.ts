import { joursAvantDepart, etatDeLaValise, FENETRE_RAPPEL_JOURS } from "./rappelsValise";
import type { ValiseGardee } from "./valises";

/**
 * LE CENTRE DE NOTIFICATIONS — LA PARTIE PURE (12/11/2026, brief « Implémentation du centre de notifications »).
 *
 * Trois catégories, chacune née d'un événement RÉEL de l'app, jamais d'un exemple :
 *   · ACTIONS  : ce que la personne a fait et qu'elle voudra retrouver — une pièce remplacée dans une tenue planifiée, une pièce
 *                ajoutée au dressing, un look sauvegardé, une valise enregistrée (arbitré le 12/11/2026 : les quatre).
 *   · CONSEILS : une tenue planifiée que la météo annoncée ne sert plus (alerteMeteo.ts, l'alerte déjà montrée sur l'accueil) ;
 *                la prochaine information du profil à renseigner (prochaineActionProfil, profile.ts).
 *   · VALISE   : un départ dans les sept jours (rappelsValise.ts), dit selon l'état que la valise enregistre (à compléter, prête).
 * « Capsule à enrichir » et « Inspiration du moment » n'existent pas : aucune règle du code ne les calcule, rien n'est inventé.
 *
 * UN ÉVÉNEMENT, UNE NOTIFICATION. `cle` (dedup_key en base) dit l'événement : le noter une seconde fois — détection rejouée à chaque
 * ouverture, deux appareils — ne fait rien (fusionnerNotifications ici, contrainte unique en base, migration 0063).
 *
 * L'app n'a pas d'URL : `cible` est une destination interne (« valise:<id> », « piece:<id> », « looks », « planifier », « profil »),
 * que l'écran traduit en action du store.
 */

export type CategorieNotification = "actions" | "conseils" | "valise";
export type FiltreNotifications = "toutes" | CategorieNotification;

export type TypeNotification =
  | "piece_remplacee_plan"
  | "piece_ajoutee"
  | "look_sauvegarde"
  | "valise_enregistree"
  | "alerte_meteo"
  | "profil_a_completer"
  | "valise_a_completer"
  | "valise_prete"
  | "valise_preparatifs"
  | "mise_a_jour"
  | "politique_confidentialite"
  | "edition_fetes";

export interface NotificationCapsela {
  /** Identifiant du compte (uuid) ou local (« local-… ») tant qu'elle n'y est pas. */
  id: string;
  cle: string;
  type: TypeNotification;
  categorie: CategorieNotification;
  titre: string;
  message: string;
  cible: string | null;
  lue: boolean;
  /** ISO 8601. */
  creeeLe: string;
  meta?: Record<string, unknown>;
}

/** Ce qu'un événement fournit ; l'identifiant, la date et l'état de lecture sont posés à l'enregistrement. */
export type NouvelleNotification = Omit<NotificationCapsela, "id" | "lue" | "creeeLe">;

export const FILTRES: { id: FiltreNotifications; libelle: string }[] = [
  { id: "toutes", libelle: "Toutes" },
  { id: "actions", libelle: "Actions" },
  { id: "conseils", libelle: "Conseils" },
  { id: "valise", libelle: "Valise" },
];

/** Au plus, sur l'appareil : au-delà, les plus anciennes s'en vont (le compte garde tout). */
export const MAX_LOCALES = 150;

export function filtrerNotifications(liste: readonly NotificationCapsela[], filtre: FiltreNotifications): NotificationCapsela[] {
  return filtre === "toutes" ? [...liste] : liste.filter((n) => n.categorie === filtre);
}

export const nombreNonLues = (liste: readonly NotificationCapsela[]): number => liste.filter((n) => !n.lue).length;

export type PeriodeNotifications = "aujourdhui" | "semaine" | "anciennes";
export const LIBELLES_PERIODES: Record<PeriodeNotifications, string> = {
  aujourdhui: "Aujourd'hui",
  semaine: "Cette semaine",
  anciennes: "Plus anciennes",
};

const debutDuJour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Aujourd'hui (depuis minuit, heure locale), cette semaine (les six jours d'avant), plus anciennes. Chaque groupe du plus récent au
 * plus ancien ; un groupe vide n'est pas rendu.
 */
export function grouperParPeriode(
  liste: readonly NotificationCapsela[],
  maintenant: Date
): { periode: PeriodeNotifications; notifications: NotificationCapsela[] }[] {
  const minuit = debutDuJour(maintenant).getTime();
  const semaine = minuit - 6 * 86_400_000;
  const groupes: Record<PeriodeNotifications, NotificationCapsela[]> = { aujourdhui: [], semaine: [], anciennes: [] };
  for (const n of trierParDate(liste)) {
    const t = new Date(n.creeeLe).getTime();
    groupes[t >= minuit ? "aujourdhui" : t >= semaine ? "semaine" : "anciennes"].push(n);
  }
  return (Object.keys(groupes) as PeriodeNotifications[]).filter((p) => groupes[p].length).map((p) => ({ periode: p, notifications: groupes[p] }));
}

export const trierParDate = (liste: readonly NotificationCapsela[]): NotificationCapsela[] =>
  [...liste].sort((a, b) => new Date(b.creeeLe).getTime() - new Date(a.creeeLe).getTime());

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** « À l'instant », « Il y a 12 min », « Il y a 3 h », « Hier », « Il y a 4 j », puis la date (« 3 nov. »). */
export function anciennete(creeeLe: string, maintenant: Date): string {
  const d = new Date(creeeLe);
  const ecart = maintenant.getTime() - d.getTime();
  const minutes = Math.floor(ecart / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const jours = Math.round((debutDuJour(maintenant).getTime() - debutDuJour(d).getTime()) / 86_400_000);
  if (jours === 0) return `Il y a ${Math.floor(minutes / 60)} h`;
  if (jours === 1) return "Hier";
  if (jours < 7) return `Il y a ${jours} j`;
  return `${d.getDate()} ${MOIS_COURTS[d.getMonth()]}` + (d.getFullYear() !== maintenant.getFullYear() ? ` ${d.getFullYear()}` : "");
}

/**
 * Réunit ce que l'appareil et le compte connaissent : une notification par clé ; lue si elle l'est d'un côté ou de l'autre (une lecture
 * ne se perd jamais) ; l'identifiant du compte l'emporte sur l'identifiant local. Triée, bornée à `max`.
 */
export function fusionnerNotifications(a: readonly NotificationCapsela[], b: readonly NotificationCapsela[], max = Infinity): NotificationCapsela[] {
  const parCle = new Map<string, NotificationCapsela>();
  for (const n of [...a, ...b]) {
    const deja = parCle.get(n.cle);
    if (!deja) {
      parCle.set(n.cle, n);
      continue;
    }
    const duCompte = deja.id.startsWith("local-") ? n : deja;
    parCle.set(n.cle, { ...duCompte, lue: deja.lue || n.lue, creeeLe: new Date(deja.creeeLe) < new Date(n.creeeLe) ? deja.creeeLe : n.creeeLe });
  }
  return trierParDate([...parCle.values()]).slice(0, max);
}

/** Les notifications locales que le compte n'a pas encore (à lui renvoyer), ou dont il ignore la lecture. */
export function aEnvoyer(locales: readonly NotificationCapsela[], compte: readonly NotificationCapsela[]): { nouvelles: NotificationCapsela[]; lues: string[] } {
  const parCle = new Map(compte.map((n) => [n.cle, n]));
  return {
    nouvelles: locales.filter((n) => !parCle.has(n.cle)),
    lues: locales.filter((n) => n.lue && parCle.get(n.cle) && !parCle.get(n.cle)!.lue).map((n) => n.cle),
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Les notifications des événements (catégorie Actions) : un constructeur par événement, la même écriture partout.

export const notifPieceAjoutee = (id: number, nom: string): NouvelleNotification => ({
  cle: `piece_ajoutee:${id}`,
  type: "piece_ajoutee",
  categorie: "actions",
  titre: "Pièce ajoutée au dressing",
  message: `${nom} est dans ton dressing.`,
  cible: `piece:${id}`,
});

/** `jeton` : ce qui distingue deux remplacements dans la même tenue (l'instant) — chacun est un événement. */
export const notifPieceRemplaceePlan = (planId: string, ancien: string, nouvel: string, jeton: number = Date.now()): NouvelleNotification => ({
  cle: `piece_remplacee_plan:${planId}:${jeton}`,
  type: "piece_remplacee_plan",
  categorie: "actions",
  titre: "Tenue planifiée mise à jour",
  message: `${nouvel} remplace ${ancien}.`,
  cible: "planifier",
});

export const notifLookSauvegarde = (lookId: string, nom: string): NouvelleNotification => ({
  cle: `look_sauvegarde:${lookId}`,
  type: "look_sauvegarde",
  categorie: "actions",
  titre: "Look sauvegardé",
  message: `« ${nom} » t'attend dans Mes looks.`,
  cible: "looks",
});

/** Par destination et date de départ, pas par identifiant : la valise change d'identifiant en entrant dans le compte. */
export const notifValiseEnregistree = (v: Pick<ValiseGardee, "id" | "destination" | "depart">): NouvelleNotification => ({
  cle: `valise_enregistree:${v.depart}:${v.destination}`,
  type: "valise_enregistree",
  categorie: "actions",
  titre: "Valise enregistrée",
  message: `Ta valise pour ${v.destination || "ton séjour"} est enregistrée.`,
  cible: `valise:${v.id}`,
  meta: { depart: v.depart, destination: v.destination },
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Les notifications dérivées (Conseils, Valise) : détectées depuis les données chargées, notées une fois par état.

const libelleDelai = (j: number) => (j === 1 ? "demain" : `dans ${j} jours`);

/**
 * Un départ dans les sept jours (J-7 à J-1, rappelsValise.ts), dit selon l'état enregistré par la valise : à compléter (le nombre de
 * pièces suggérées à ajouter), prête, sinon les préparatifs. Un changement d'état est un nouvel événement (clé avec l'état) ; la même
 * valise au même état n'est notée qu'une fois, quel que soit le nombre d'ouvertures.
 */
export function notificationsDesValises(valises: readonly ValiseGardee[], aujourdhui: string): NouvelleNotification[] {
  const sortie: NouvelleNotification[] = [];
  for (const v of valises) {
    const j = joursAvantDepart(v.depart, aujourdhui);
    if (j < 1 || j > FENETRE_RAPPEL_JOURS) continue;
    const lieu = v.destination || "ton séjour";
    const etat = etatDeLaValise(v);
    const base = { categorie: "valise" as const, cible: `valise:${v.id}`, meta: { depart: v.depart, destination: v.destination } };
    if (etat === "a_completer") {
      const n = v.suggestionIds?.length ?? 0;
      sortie.push({
        ...base,
        cle: `valise:${v.depart}:${v.destination}:a_completer`,
        type: "valise_a_completer",
        titre: "Valise à compléter",
        message: n === 1 ? `Il te reste 1 pièce à ajouter pour ton séjour à ${lieu}.` : `Il te reste ${n} pièces à ajouter pour ton séjour à ${lieu}.`,
      });
    } else if (etat === "prete") {
      sortie.push({
        ...base,
        cle: `valise:${v.depart}:${v.destination}:prete`,
        type: "valise_prete",
        titre: "Valise prête",
        message: `Tout est prêt pour ${lieu}, départ ${libelleDelai(j)}.`,
      });
    } else {
      sortie.push({
        ...base,
        cle: `valise:${v.depart}:${v.destination}:preparatifs`,
        type: "valise_preparatifs",
        titre: "Préparatifs du voyage",
        message: `Départ pour ${lieu} ${libelleDelai(j)} : ta valise t'attend.`,
      });
    }
  }
  return sortie;
}

/**
 * LES NOTIFICATIONS DU PROFIL, PERSONNALISÉES (02/12/2026, demandé : « il faudrait plus personnaliser les notifs », en capture de cinq
 * « Ton profil à compléter » identiques ; arbitré : un titre par sujet, une seule à la fois, et ce qu'elle change).
 *   · Le titre dit le sujet (TITRES_PROFIL) ; une clé inconnue garde « Ton profil à compléter ».
 *   · Quand l'information oriente la sélection de la capsule en production (couleurs préférées : colorimetrieCapsule « hierarchie » ;
 *     coupes : coupesPreferees ; silhouette : silhouetteOrienteLaCapsule — STRATEGIE_PRODUCTION, capsule.ts), le message dit sur combien
 *     de pièces, le nombre réel de la capsule de la personne. Sans capsule connue (0), le message d'origine : aucun chiffre inventé.
 *   · Une seule à la fois : notificationsDuProfilAPurger, plus bas.
 */
const TITRES_PROFIL: Record<string, string> = {
  genre: "Ton genre",
  style: "Ton style",
  morphologie: "Ta silhouette",
  mise_en_valeur: "Ce que tu aimes mettre en valeur",
  coupes: "Tes coupes préférées",
  palette: "Tes couleurs préférées",
  tailles: "Tes tailles",
};
const EFFETS_CAPSULE: Record<string, (n: number) => string> = {
  palette: (n) => `Choisis tes couleurs préférées : elles orientent le choix des ${n} pièces de ta capsule, et tes tenues.`,
  coupes: (n) => `Indique les coupes dans lesquelles tu te sens le mieux : elles orientent le choix des ${n} pièces de ta capsule.`,
  morphologie: (n) => `Renseigne ta silhouette : elle peut orienter les coupes et proportions des ${n} pièces de ta capsule.`,
};

/** La prochaine information du profil à renseigner (prochaineActionProfil) : une notification par information, notée une fois. */
export const notifProfilACompleter = (cle: string, message: string, nbPiecesCapsule = 0): NouvelleNotification => ({
  cle: `profil:${cle}`,
  type: "profil_a_completer",
  categorie: "conseils",
  titre: TITRES_PROFIL[cle] ?? "Ton profil à compléter",
  message: nbPiecesCapsule > 1 && EFFETS_CAPSULE[cle] ? EFFETS_CAPSULE[cle](nbPiecesCapsule) : message,
  cible: "profil",
});

/**
 * UNE SEULE À LA FOIS (02/12/2026, arbitré) : les notifications du profil à retirer — toutes celles dont l'information n'est plus la
 * prochaine à renseigner (elle l'a été). `cleActuelle` : celle de prochaineActionProfil, ou null quand le profil est complet. Pure.
 */
export function notificationsDuProfilAPurger(liste: readonly NotificationCapsela[], cleActuelle: string | null): string[] {
  const garder = cleActuelle ? `profil:${cleActuelle}` : null;
  return liste.filter((n) => n.type === "profil_a_completer" && n.cle !== garder).map((n) => n.cle);
}

/** L'alerte météo d'une tenue planifiée, telle que l'accueil la montre (alerteMeteo.ts) : une par tenue et par cause. */
export const notifAlerteMeteo = (planId: string, jour: string, cause: string, titre: string, message: string): NouvelleNotification => ({
  cle: `alerte_meteo:${planId}:${jour}:${cause}`,
  type: "alerte_meteo",
  categorie: "conseils",
  titre,
  message,
  cible: "accueil",
});

/**
 * UNE MISE À JOUR DISPONIBLE DANS LE STORE (17/11/2026, miseAJour.ts) : une notification par build publié — le même build n'est
 * notée qu'une fois. Elle ouvre la fiche du store (`store:<adresse>`).
 */
// La clé suit le NUMÉRO DE BUILD, pas le nom de version (26/11/2026, signalé : aucune notification pour le build 103 alors que le store
// proposait la mise à jour). Tous les builds de la 2.7 partageaient la clé « mise_a_jour:android:2.7 » : notée une fois (build 73), elle
// bloquait toutes les suivantes, puisqu'un événement déjà noté ne l'est jamais deux fois (notificationsStore, contrainte dedup_key).
export const notifMiseAJour = (plateforme: "android" | "ios", version: string, url: string, numero: number): NouvelleNotification => ({
  cle: `mise_a_jour:${plateforme}:${numero}`,
  type: "mise_a_jour",
  categorie: "conseils",
  titre: "Mise à jour disponible",
  message: `La version ${version} de Capsela est disponible sur ${plateforme === "android" ? "Google Play" : "l'App Store"}.`,
  cible: `store:${url}`,
  meta: { plateforme, version },
});

/**
 * LA POLITIQUE DE CONFIDENTIALITÉ A CHANGÉ (10/12/2026, demandé : « ajoute la notification de mise à jour de la politique ») : la
 * politique s'engage à prévenir dans l'application avant un changement important (section 10). Une notification par version de la
 * politique (`VERSION_POLITIQUE`), pour les comptes créés AVANT elle — un compte créé ensuite l'a acceptée telle quelle. Elle ouvre
 * la politique (`legal:confidentialite`).
 */
export const VERSION_POLITIQUE = "2026-12-10";

/** Le compte doit-il être prévenu de cette version de la politique ? Faux sans date d'inscription connue. Pure, testée. */
export function prevenirDeLaPolitique(inscritLe: string | null | undefined, version: string = VERSION_POLITIQUE): boolean {
  if (!inscritLe) return false;
  const t = Date.parse(inscritLe);
  return Number.isFinite(t) && t < Date.parse(`${version}T00:00:00Z`);
}

export const notifPolitiqueConfidentialite = (version: string = VERSION_POLITIQUE): NouvelleNotification => ({
  cle: `politique_confidentialite:${version}`,
  type: "politique_confidentialite",
  categorie: "conseils",
  titre: "Politique de confidentialité mise à jour",
  message: "Nous y précisons ce que l'équipe de Capsela voit de ton compte dans son espace d'administration, et pourquoi.",
  cible: "legal:confidentialite",
  meta: { version },
});

/**
 * L'ÉDITION FÊTES EST OUVERTE (16/12/2026, demandé : « prévoir de nouvelles notifications pour annoncer l'édition de fêtes en français et
 * en anglais selon les préférences des utilisateurs »). Une notification par édition (`annee` : l'année de son 1er décembre), écrite
 * dans la langue de l'app au moment où elle est notée, qui ouvre l'édition (`fetes`). Notée seulement pendant l'ouverture
 * (editionFetesOuverte, App.tsx) : jamais une annonce d'une édition fermée.
 */
export const notifEditionFetes = (annee: number, langue: "fr" | "en"): NouvelleNotification => ({
  cle: `edition_fetes:${annee}`,
  type: "edition_fetes",
  categorie: "conseils",
  titre: langue === "en" ? "The holiday edition is here" : "L'édition fêtes est arrivée",
  message:
    langue === "en"
      ? "Christmas dinner, New Year's Eve, a holiday party or brunch: choose your occasion and your mood, and Capsela puts together your holiday looks."
      : "Repas de Noël, réveillon, soirée ou brunch : choisis ton occasion et ton ambiance, Capsela compose tes looks de fêtes.",
  cible: "fetes",
  meta: { annee, langue },
});

/** L'année d'une édition ouverte à cette date : celle du 1er décembre (le 2 janvier appartient à l'édition de l'année d'avant). Pure, testée. */
export const anneeEditionFetes = (date: Date): number => (date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear());

