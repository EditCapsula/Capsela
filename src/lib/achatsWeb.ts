import { equivalentMensuel, type DureeFormule, type FormuleStore, type ResultatAchat } from "./achats";

/*
 * LES ACHATS SUR LE WEB (17/12/2026, demandé : « prépare l'intégration RevenueCat Web Billing »). Sur app.capsela.app, l'abonnement
 * se vend par RevenueCat Web Billing (paiement par carte, encaissé par le compte Stripe relié à RevenueCat) : le même droit `premium`
 * que dans les apps, le même identifiant (celui de Supabase), et le même webhook qui écrit `premium_access` (source « web », migration
 * 0079). Un abonnement pris sur le web ouvre donc Premium dans l'app iOS et Android, et inversement.
 *
 * Seulement avec la clé publique Web Billing de RevenueCat (NEXT_PUBLIC_REVENUECAT_WEB_KEY, « rcb_… ») et seulement hors des apps :
 * dans l'app iOS et Android, l'achat passe par le store (règles d'Apple et de Google). Sans la clé, l'écran Premium web reste celui
 * d'avant (« Me prévenir »). Tout échoue en douceur, comme achats.ts.
 *
 * Le SDK web (@revenuecat/purchases-js) est chargé à la demande : il ne pèse rien tant que personne n'ouvre Premium sur le web.
 */

export const CLE_WEB = process.env.NEXT_PUBLIC_REVENUECAT_WEB_KEY ?? "";

type ModuleWeb = typeof import("@revenuecat/purchases-js");
type InstanceWeb = InstanceType<ModuleWeb["Purchases"]>;
type PaquetWeb = Awaited<ReturnType<InstanceWeb["getOfferings"]>>["all"][string]["availablePackages"][number];

let module_: Promise<ModuleWeb> | null = null;
const chargerModule = (): Promise<ModuleWeb> => (module_ ??= import("@revenuecat/purchases-js"));
let utilisateur: string | null = null;

/** Le diagnostic des administrateurs (comme achats.ts), en clair et sans donnée personnelle. */
let diagnostic: string | null = null;
export const diagnosticAchatsWeb = (): string | null => diagnostic;
const messageDe = (e: unknown): string => {
  if (e && typeof e === "object") {
    const o = e as { errorCode?: unknown; message?: unknown };
    return [o.errorCode, o.message].filter((x) => x != null && x !== "").join(" · ") || String(e);
  }
  return String(e);
};

/** L'instance configurée pour cette personne, ou null. Jamais rendue par une promesse résolue avec elle : elle est lue sur le module. */
async function instance(userId: string): Promise<InstanceWeb | null> {
  if (!CLE_WEB || !userId) {
    diagnostic = !CLE_WEB ? "Clé Web Billing absente." : "Aucun compte connecté.";
    return null;
  }
  try {
    const { Purchases } = await chargerModule();
    if (!Purchases.isConfigured()) {
      Purchases.configure({ apiKey: CLE_WEB, appUserId: userId });
      utilisateur = userId;
    } else if (utilisateur !== userId) {
      await Purchases.getSharedInstance().changeUser(userId);
      utilisateur = userId;
    }
    return Purchases.getSharedInstance();
  } catch (e) {
    diagnostic = `Configuration de RevenueCat Web Billing impossible : ${messageDe(e)}`;
    return null;
  }
}

/** Le type de paquet web vers la durée affichée ; tout autre paquet n'est pas proposé. Pure, testée. */
export function dureeDuPaquetWeb(packageType: string): DureeFormule | null {
  if (packageType === "$rc_annual") return "annuel";
  if (packageType === "$rc_monthly") return "mensuel";
  return null;
}

/** Les formules de l'offre courante, au format de l'écran (prix écrits par RevenueCat, dans la devise de la personne). Pure, testée. */
export function formulesWeb(
  paquets: readonly { packageType: string; webBillingProduct: { currentPrice: { formattedPrice: string }; pricePerMonth?: { formattedPrice: string } | null } }[]
): FormuleStore[] {
  const out: FormuleStore[] = [];
  for (const p of paquets) {
    const duree = dureeDuPaquetWeb(p.packageType);
    if (!duree || out.some((f) => f.duree === duree)) continue;
    out.push({
      duree,
      prix: p.webBillingProduct.currentPrice.formattedPrice,
      // Sans prix par mois fourni par RevenueCat : l'annuel divisé par 12, arrondi vers le bas (equivalentMensuel).
      prixMensuel:
        duree === "annuel" ? p.webBillingProduct.pricePerMonth?.formattedPrice ?? equivalentMensuel(p.webBillingProduct.currentPrice.formattedPrice) : null,
      paquet: p,
    });
  }
  return out.sort((a, b) => (a.duree === b.duree ? 0 : a.duree === "annuel" ? -1 : 1));
}

const droitActif = (info: { entitlements?: { active?: Record<string, unknown> } } | null | undefined, droit: string) =>
  Boolean(info?.entitlements?.active?.[droit]);

export async function lireFormulesWeb(userId: string): Promise<FormuleStore[] | null> {
  const p = await instance(userId);
  if (!p) return null;
  try {
    const offres = await p.getOfferings();
    const formules = formulesWeb((offres.current?.availablePackages ?? []) as unknown as Parameters<typeof formulesWeb>[0]);
    diagnostic = formules.length ? null : offres.current ? `Offre « ${offres.current.identifier} » sans paquet mensuel ni annuel.` : "Aucune offre courante reçue.";
    return formules.length ? formules : null;
  } catch (e) {
    diagnostic = `Lecture des offres web impossible : ${messageDe(e)}`;
    return null;
  }
}

export async function acheterWeb(userId: string, formule: FormuleStore, droit: string): Promise<ResultatAchat> {
  const p = await instance(userId);
  if (!p) return "erreur";
  try {
    const { ErrorCode } = await chargerModule();
    try {
      const r = await p.purchase({ rcPackage: formule.paquet as PaquetWeb });
      return droitActif(r.customerInfo, droit) ? "premium" : "sans_droit";
    } catch (e) {
      if ((e as { errorCode?: unknown })?.errorCode === ErrorCode.UserCancelledError) return "annule";
      diagnostic = `Achat web impossible : ${messageDe(e)}`;
      return "erreur";
    }
  } catch {
    return "erreur";
  }
}

/** Sur le web, il n'y a pas de reçu à restaurer : on relit le droit du compte chez RevenueCat. */
export async function droitWeb(userId: string, droit: string): Promise<boolean | null> {
  const p = await instance(userId);
  if (!p) return null;
  try {
    return droitActif(await p.getCustomerInfo(), droit);
  } catch {
    return null;
  }
}

/** L'adresse où gérer ou résilier un abonnement pris sur le web (donnée par RevenueCat), ou null. */
export async function gestionWeb(userId: string): Promise<string | null> {
  const p = await instance(userId);
  if (!p) return null;
  try {
    return (await p.getCustomerInfo()).managementURL ?? null;
  } catch {
    return null;
  }
}
