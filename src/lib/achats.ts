import { Capacitor } from "@capacitor/core";
import { acheterWeb, CLE_WEB, diagnosticAchatsWeb, droitWeb, lireFormulesWeb } from "./achatsWeb";

/*
 * LES ACHATS INTÉGRÉS (17/11/2026, refus App Review 2.1(b) : « the app includes references to premium but the associated In-App
 * Purchase products have not been submitted » ; option retenue par la propriétaire : de vrais abonnements, par RevenueCat).
 *
 * Sur l'App Store, un abonnement numérique passe obligatoirement par l'achat intégré d'Apple (3.1.1). RevenueCat
 * (@revenuecat/purchases-capacitor) porte le paiement, les renouvellements, la vérification des reçus et la restauration ; à chaque
 * événement, il prévient la fonction Supabase `revenuecat-webhook`, qui écrit `premium_access` (source app_store) — la table que
 * lisent déjà toutes les limites (premium.ts). L'identifiant RevenueCat de la personne est son identifiant Supabase : l'événement
 * dit donc à qui revient le droit.
 *
 * Seulement dans l'app iOS, et seulement avec la clé publique iOS de RevenueCat (NEXT_PUBLIC_REVENUECAT_IOS_KEY, posée par le
 * workflow de build) : sans elle, l'écran Premium reste celui d'avant (« Me prévenir à l'ouverture »), sans prix. Android et le web
 * ne changent pas (Google Play viendra par le même module, avec sa propre clé).
 *
 * Tout échoue en douceur : une offre illisible rend null, un achat raté rend un statut — jamais d'exception jusqu'à l'écran.
 *
 * RevenueCat CONFIRMÉ le 10/12/2026 par la propriétaire (« on garde RevenueCat »). Ce n'est pas le prestataire de paiement : Apple et
 * Google encaissent, c'est imposé (3.1.1 et règles de Google Play). RevenueCat évite d'écrire et de maintenir la vérification des
 * reçus, le suivi des renouvellements et remboursements, la restauration et deux intégrations (StoreKit, Play Billing). Alternatives
 * écartées : Adapty, Qonversion (même rôle), ou StoreKit et Play Billing en direct avec vérification côté serveur.
 */

/** Le droit d'accès configuré dans RevenueCat, auquel les deux abonnements sont rattachés. */
export const DROIT_PREMIUM = "premium";

const CLE_IOS = process.env.NEXT_PUBLIC_REVENUECAT_IOS_KEY ?? "";
/**
 * LA CLÉ PUBLIQUE ANDROID DE REVENUECAT (« goog_… », 23/11/2026, demandé : « passons à Google »), posée par le workflow de build
 * Android (variable du dépôt REVENUECAT_ANDROID_KEY). Sur Google Play aussi, un abonnement numérique passe par la facturation du
 * store (Play Billing). Sans elle, l'écran Premium Android reste celui d'avant.
 */
const CLE_ANDROID = process.env.NEXT_PUBLIC_REVENUECAT_ANDROID_KEY ?? "";

/**
 * Le magasin qui encaisse ici : l'App Store (iOS), Google Play (Android), RevenueCat Web Billing (le site, avec sa clé, 17/12/2026,
 * achatsWeb.ts), ou aucun (une app sans sa clé, ou le site sans la sienne).
 */
export function magasinIci(): "apple" | "google" | "web" | null {
  const p = Capacitor.getPlatform();
  if (p === "ios" && CLE_IOS.length > 0) return "apple";
  if (p === "android" && CLE_ANDROID.length > 0) return "google";
  if (p === "web" && CLE_WEB.length > 0) return "web";
  return null;
}

/** Les achats intégrés sont-ils proposés ici ? L'app iOS ou Android, avec sa clé RevenueCat. */
export function achatsIntegresIci(): boolean {
  return magasinIci() !== null;
}

export type DureeFormule = "annuel" | "mensuel";

/** Une formule telle que l'écran l'affiche : les prix viennent du store, dans la devise de la personne. */
export interface FormuleStore {
  duree: DureeFormule;
  /** « 54,99 € » : le prix de la période, écrit par le store. */
  prix: string;
  /** « 4,58 € » : l'équivalent mensuel d'un abonnement annuel, s'il est connu. */
  prixMensuel: string | null;
  /** Le paquet RevenueCat, rendu tel quel à l'achat. */
  paquet: unknown;
}

/** Le type de paquet RevenueCat (PACKAGE_TYPE) vers la durée affichée ; tout autre paquet n'est pas proposé. */
export function dureeDuPaquet(packageType: string): DureeFormule | null {
  if (packageType === "ANNUAL") return "annuel";
  if (packageType === "MONTHLY") return "mensuel";
  return null;
}

/** Les formules d'une offre, annuel d'abord ; une offre sans paquet connu n'en donne aucune. Pure, testée. */
export function formulesDeLOffre(
  paquets: readonly { packageType: string; product: { priceString: string; pricePerMonthString?: string | null } }[]
): FormuleStore[] {
  const out: FormuleStore[] = [];
  for (const p of paquets) {
    const duree = dureeDuPaquet(p.packageType);
    if (!duree || out.some((f) => f.duree === duree)) continue;
    out.push({ duree, prix: p.product.priceString, prixMensuel: duree === "annuel" ? p.product.pricePerMonthString ?? null : null, paquet: p });
  }
  return out.sort((a, b) => (a.duree === b.duree ? 0 : a.duree === "annuel" ? -1 : 1));
}

/** Le droit Premium est-il actif dans les informations client de RevenueCat ? Pure, testée. */
export function droitActif(info: { entitlements?: { active?: Record<string, unknown> } } | null | undefined): boolean {
  return Boolean(info?.entitlements?.active?.[DROIT_PREMIUM]);
}

type Module = typeof import("@revenuecat/purchases-capacitor");
type Plugin = Module["Purchases"];
let module_: Promise<Module> | null = null;
let utilisateurConfigure: string | null = null;
let configurationEnCours: Promise<unknown> | null = null;

/**
 * LE PLUGIN N'EST JAMAIS LA VALEUR D'UNE PROMESSE (16/12/2026, build Android 151 : « Pas de réponse de RevenueCat en 10 s », et aucune
 * cliente dans RevenueCat). Un plugin Capacitor est un Proxy qui répond à TOUT nom de propriété par une méthode native, `then` compris :
 * une promesse résolue avec lui (`import(...).then((m) => m.Purchases)`, puis `await`) le prend pour une promesse, appelle sa
 * « méthode » native `then`, qui ne rappelle jamais — l'attente ne finit pas, `configure` n'est jamais appelé. La promesse garde donc
 * le MODULE (un objet ordinaire), et le plugin se lit dessus, sans passer par un `await`.
 */
const chargerModule = (): Promise<Module> => (module_ ??= import("@revenuecat/purchases-capacitor"));

/** L'étape en cours d'appel, pour dire où une attente reste bloquée (diagnostic des administrateurs). */
let etape: "chargement du module" | "configuration" | "lecture des offres" | null = null;

/**
 * Configure RevenueCat pour la personne connectée (une fois), ou change d'utilisatrice. Rend false si les achats ne sont pas
 * proposés ici ou si la configuration échoue.
 */
/**
 * LE DIAGNOSTIC DES ACHATS (16/12/2026, test du build Android 149 : « Les formules ne sont pas disponibles », et aucune cliente créée
 * dans RevenueCat). La dernière raison pour laquelle les formules n'ont pas été lues, en clair et sans donnée personnelle : l'écran
 * Premium ne la montre qu'aux comptes administrateurs, sous le message habituel.
 */
let diagnostic: string | null = null;
export const diagnosticAchats = (): string | null => (magasinIci() === "web" ? diagnosticAchatsWeb() : diagnostic);
const messageDe = (e: unknown): string => {
  if (e && typeof e === "object") {
    const o = e as { code?: unknown; message?: unknown; errorMessage?: unknown; underlyingErrorMessage?: unknown };
    return [o.code, o.message ?? o.errorMessage, o.underlyingErrorMessage].filter((x) => x != null && x !== "").join(" · ") || String(e);
  }
  return String(e);
};

export async function configurerAchats(userId: string): Promise<boolean> {
  // Sur le web, rien à configurer ici : achatsWeb.ts a sa propre instance (le plugin Capacitor n'existe pas dans un navigateur).
  if (magasinIci() === "web") return false;
  if (!achatsIntegresIci()) {
    diagnostic = `Achats non proposés ici (plateforme ${Capacitor.getPlatform()}, clé Android ${CLE_ANDROID ? "présente" : "absente"}).`;
    return false;
  }
  if (!userId) {
    diagnostic = "Aucun compte connecté.";
    return false;
  }
  try {
    etape = "chargement du module";
    const P = (await chargerModule()).Purchases;
    etape = "configuration";
    // Une seule configuration, même si deux appels arrivent ensemble (Premium lit les formules et le droit à l'ouverture).
    if (configurationEnCours) await configurationEnCours.catch(() => undefined);
    if (utilisateurConfigure === null) {
      configurationEnCours = P.configure({ apiKey: magasinIci() === "google" ? CLE_ANDROID : CLE_IOS, appUserID: userId });
      try {
        await configurationEnCours;
      } finally {
        configurationEnCours = null;
      }
      utilisateurConfigure = userId;
    } else if (utilisateurConfigure !== userId) {
      await P.logIn({ appUserID: userId });
      utilisateurConfigure = userId;
    }
    return true;
  } catch (e) {
    diagnostic = `Configuration de RevenueCat impossible (clé ${(magasinIci() === "google" ? CLE_ANDROID : CLE_IOS).slice(0, 8)}…) : ${messageDe(e)}`;
    return false;
  }
}

/**
 * LE DÉLAI DES FORMULES (10/12/2026, demandé : « ajoute le délai de 10 secondes sur Premium »). Vu sur la vidéo destinée à Apple :
 * tant que les abonnements ne sont pas servis par l'App Store (contrat Paid Apps en attente), getOfferings ne rendait rien et l'écran
 * restait sur « Chargement des formules… » sans fin. Passé ce délai, les formules se lisent « indisponibles » : l'écran affiche son
 * message prévu, jamais un chargement infini.
 */
export const DELAI_FORMULES_MS = 10_000;

/** La valeur de la promesse, ou `secours` si elle n'est pas arrivée dans le délai (ou a échoué). Pure, testée. */
export function avecDelai<T>(promesse: Promise<T>, ms: number, secours: T): Promise<T> {
  return new Promise<T>((resoudre) => {
    const minuteur = setTimeout(() => resoudre(secours), ms);
    promesse.then(
      (v) => {
        clearTimeout(minuteur);
        resoudre(v);
      },
      () => {
        clearTimeout(minuteur);
        resoudre(secours);
      }
    );
  });
}

/** Les formules de l'offre courante, ou null si elles ne sont pas lisibles (store injoignable, offre absente, délai dépassé). */
export async function chargerFormules(userId: string, surReponseTardive?: (f: FormuleStore[] | null) => void): Promise<FormuleStore[] | null> {
  let arrive = false;
  const debut = Date.now();
  const lecture = lireFormules(userId).then((v) => ((arrive = true), v));
  const r = await avecDelai(lecture, DELAI_FORMULES_MS, null);
  if (!arrive && r === null) {
    diagnostic = `Pas de réponse de RevenueCat en ${DELAI_FORMULES_MS / 1000} s (bloqué à l'étape : ${etape ?? "inconnue"}).`;
    // La réponse peut encore arriver : l'écran la reçoit, et le diagnostic dit au bout de combien de temps.
    void lecture.then((v) => {
      const s = Math.round((Date.now() - debut) / 1000);
      if (v === null) diagnostic = `Réponse après ${s} s : ${diagnostic ?? "sans détail"}`;
      surReponseTardive?.(v);
    });
  }
  return r;
}

async function lireFormules(userId: string): Promise<FormuleStore[] | null> {
  if (magasinIci() === "web") return lireFormulesWeb(userId);
  if (!(await configurerAchats(userId))) return null;
  try {
    const P = (await chargerModule()).Purchases;
    etape = "lecture des offres";
    const offres = await P.getOfferings();
    etape = null;
    const paquets = offres.current?.availablePackages ?? [];
    const formules = formulesDeLOffre(paquets);
    if (formules.length) {
      diagnostic = null;
      return formules;
    }
    diagnostic = !offres.current
      ? `Aucune offre courante reçue (offres : ${Object.keys(offres.all ?? {}).join(", ") || "aucune"}).`
      : `Offre « ${offres.current.identifier} » reçue avec ${paquets.length} paquet(s) utilisable(s)${paquets.length ? ` (${paquets.map((p) => p.packageType).join(", ")})` : " : le store n'a renvoyé aucun produit"}.`;
    return null;
  } catch (e) {
    diagnostic = `Lecture des offres impossible : ${messageDe(e)}`;
    return null;
  }
}

export type ResultatAchat = "premium" | "annule" | "sans_droit" | "erreur";

/** Achète une formule. « annule » : la personne a fermé la fenêtre du store ; rien n'est dit comme une erreur. */
export async function acheter(userId: string, formule: FormuleStore): Promise<ResultatAchat> {
  if (magasinIci() === "web") return acheterWeb(userId, formule, DROIT_PREMIUM);
  if (!(await configurerAchats(userId))) return "erreur";
  try {
    const P = (await chargerModule()).Purchases;
    const r = await P.purchasePackage({ aPackage: formule.paquet as Parameters<Plugin["purchasePackage"]>[0]["aPackage"] });
    return droitActif(r.customerInfo) ? "premium" : "sans_droit";
  } catch (e) {
    const err = e as { code?: string; userCancelled?: boolean };
    // PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR vaut "1".
    if (err?.userCancelled || err?.code === "1") return "annule";
    return "erreur";
  }
}

/** Restaure les achats (exigé par Apple, utile sur Google Play) : « premium » si un abonnement actif est retrouvé. */
export async function restaurer(userId: string): Promise<ResultatAchat> {
  if (magasinIci() === "web") {
    const ok = await droitWeb(userId, DROIT_PREMIUM);
    return ok === null ? "erreur" : ok ? "premium" : "sans_droit";
  }
  if (!(await configurerAchats(userId))) return "erreur";
  try {
    const P = (await chargerModule()).Purchases;
    const r = await P.restorePurchases();
    return droitActif(r.customerInfo) ? "premium" : "sans_droit";
  } catch {
    return "erreur";
  }
}

/** Le droit Premium d'après RevenueCat, sans attendre que la fonction Supabase ait écrit la table. */
export async function droitPremiumStore(userId: string): Promise<boolean | null> {
  if (magasinIci() === "web") return droitWeb(userId, DROIT_PREMIUM);
  if (!(await configurerAchats(userId))) return null;
  try {
    const P = (await chargerModule()).Purchases;
    const { customerInfo } = await P.getCustomerInfo();
    return droitActif(customerInfo);
  } catch {
    return null;
  }
}

/** Un prix écrit par le store (« 54,99 € », « $4.58 », « 1 099,00 kr ») en nombre ; null s'il ne se lit pas. Pure, testée. */
export function montantDuPrix(prix: string | null | undefined): number | null {
  if (!prix) return null;
  const brut = prix.replace(/[^\d.,]/g, "");
  if (!brut) return null;
  // Le dernier séparateur suivi d'un ou deux chiffres est la décimale ; les autres séparent les milliers.
  const m = brut.match(/^(.*?)[.,](\d{1,2})$/);
  const n = m ? Number(`${m[1].replace(/[.,]/g, "")}.${m[2]}`) : Number(brut.replace(/[.,]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * L'ÉQUIVALENT MENSUEL D'UN PRIX ANNUEL (17/12/2026, signalé sur le web : « remets la notion de mois pour annuel ») : RevenueCat Web
 * Billing ne donne pas toujours le prix par mois. Le prix annuel divisé par 12, ARRONDI VERS LE BAS au centime (54,99 € → 4,58 €,
 * jamais 4,59 € : un prix par mois ne s'arrondit pas dans le sens qui arrange), écrit dans le format du prix (devise, séparateur).
 * null si le prix ne se lit pas. Pure, testée.
 */
export function equivalentMensuel(prixAnnuel: string | null | undefined): string | null {
  const a = montantDuPrix(prixAnnuel);
  if (a == null || !prixAnnuel) return null;
  const centimes = Math.floor(Math.round(a * 100) / 12);
  const virgule = /\d,\d{1,2}(?!\d)/.test(prixAnnuel);
  const chiffres = (centimes / 100).toFixed(2).replace(".", virgule ? "," : ".");
  const forme = prixAnnuel.match(/\d[\d\s\u00a0\u202f.,]*\d|\d/);
  return forme ? prixAnnuel.replace(forme[0], chiffres) : null;
}

/**
 * LE BADGE « MEILLEURE VALEUR » (04/12/2026, demandé : « ajoute le badge Meilleure valeur sur l'offre annuelle ») : seulement si
 * l'annuel revient VRAIMENT moins cher par mois que le mensuel, d'après les prix du store. Un prix illisible : pas de badge. Pure, testée.
 */
export function annuelMeilleureValeur(formules: readonly FormuleStore[]): boolean {
  const annuel = formules.find((f) => f.duree === "annuel");
  const mensuel = formules.find((f) => f.duree === "mensuel");
  const parMoisAnnuel = montantDuPrix(annuel?.prixMensuel) ?? (montantDuPrix(annuel?.prix) != null ? montantDuPrix(annuel?.prix)! / 12 : null);
  const parMoisMensuel = montantDuPrix(mensuel?.prix);
  return parMoisAnnuel != null && parMoisMensuel != null && parMoisAnnuel < parMoisMensuel;
}
