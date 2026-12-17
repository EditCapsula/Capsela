"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { achatsIntegresIci, acheter, annuelMeilleureValeur, chargerFormules, diagnosticAchats, droitPremiumStore, equivalentMensuel, magasinIci, restaurer, type FormuleStore } from "@/lib/achats";
import { gestionWeb } from "@/lib/achatsWeb";
import { estAdministrateur } from "@/lib/adminCatalogue";
import { useAuth } from "@/lib/auth";
import AppHeader from "@/components/AppHeader";
import { useCapsela } from "@/lib/store";
import { GENERATIONS_GRATUITES_PAR_JOUR, LIMITE_DRESSING_GRATUIT, LIMITE_MISES_A_PLAT_GRATUITES, LIMITE_VALISES_GRATUITES } from "@/lib/premium";
import { TICKET_DE_CAISSE_VISIBLE } from "@/lib/autorisations";
import { MISE_A_PLAT_DISPONIBLE } from "@/lib/miseAPlat";
import Badge from "@/components/Badge";
import Button from "@/components/Button";

/**
 * Capsela Premium — maquette du 24/09/2026.
 *
 * VITRINE, PAS CAISSE, ET L'ÉCRAN LE DIT. Aucune infrastructure de paiement
 * n'existe dans l'app : ni SDK d'achat intégré, ni produit déclaré chez Apple
 * ou Google, ni vérification de reçu. La maquette prévoyait un « S'abonner »
 * suivi d'un toast « Ouverture du paiement sécurisé… » — c'est très
 * exactement la phrase qu'on ne peut pas écrire tant que rien ne s'ouvre.
 * Le bouton annonce donc ce qui va se passer : on note l'intérêt, on
 * préviendra à l'ouverture.
 *
 * « Restaurer mon achat » est retiré pour la même raison : il n'y a aucun
 * achat à restaurer, et le proposer ferait croire qu'il y en a eu.
 *
 * DISPONIBLE OU BIENTÔT, JAMAIS L'UN POUR L'AUTRE. Un avantage sans
 * `bientot` fonctionne aujourd'hui ; un avantage `bientot` n'existe pas
 * encore et le dit — vendre quatre choses quand deux existent est le genre de
 * détail qui se remarque une fois payé.
 *
 * « Tenues sans limite » est DISPONIBLE depuis la recette du 26/09/2026 : le
 * quota gratuit (2 alternatives « Autre tenue » par jour) est appliqué par la
 * base (`consommer_generation`, migrations 0032/0033), qui le lève pour un
 * compte Premium actif (`premium_access`). La mention « bientôt » était
 * restée d'avant le compteur.
 */

const T = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Glyphe({ children }: { children: React.ReactNode }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      {children}
    </svg>
  );
}

const G_CINTRE = (
  <>
    <path d="M12 6a2 2 0 1 1 2 2v1.4" {...T} />
    <path d="M14 9.4 3.9 16.2a1 1 0 0 0 .6 1.8h15a1 1 0 0 0 .6-1.8L14 9.4z" {...T} />
  </>
);
const G_VALISE = (
  <>
    <rect x="5.5" y="7.5" width="13" height="12" rx="1.5" {...T} />
    <path d="M9.5 7.5V5h5v2.5" {...T} />
    <line x1="9" y1="19.5" x2="9" y2="20.5" {...T} />
    <line x1="15" y1="19.5" x2="15" y2="20.5" {...T} />
  </>
);

const G_REGARD = (
  <>
    <rect x="3.5" y="7" width="17" height="12" rx="2.5" {...T} />
    <path d="M8.5 7l1.4-2.2h4.2L15.5 7" {...T} />
    <circle cx="12" cy="13" r="3.2" {...T} />
  </>
);

const G_ETINCELLE = (
  <>
    <path
      d="M12 3.2l1.9 4.9 4.9 1.9-4.9 1.9L12 16.8l-1.9-4.9L5.2 10l4.9-1.9L12 3.2z"
      fill="currentColor"
    />
    <path d="M18.4 15.2l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1z" fill="currentColor" />
  </>
);

/*
 * LES LIMITES GRATUITES À PART (17/12/2026, passe finale du brief Premium : « ne plus intégrer les limites gratuites dans les mêmes
 * phrases que les avantages Premium ») : `limite` s'affiche en mention secondaire, plus petite et en gris chaud, sous la description.
 * Les nombres viennent des constantes des règles (premium.ts, miseAPlat.ts) : jamais écrits en dur.
 */
const AVANTAGES: { glyphe: React.ReactNode; titre: string; desc: string; limite?: string; bientot?: boolean }[] = [
  {
    glyphe: G_CINTRE,
    titre: "Un dressing sans limites",
    desc: "Ajoute toutes les pièces de ta garde-robe, sans aucune restriction.",
    limite: `Version gratuite : jusqu'à ${LIMITE_DRESSING_GRATUIT} pièces.`,
  },
  // « Planifier une tenue » retiré le 17/10/2026 (décidé) : la planification de tenues est gratuite. La valise est gratuite depuis le 30/10/2026 (décidé) : retirée de la liste.
  {
    glyphe: G_ETINCELLE,
    titre: "L'inspiration au quotidien",
    desc: "Génère autant de tenues que tu le souhaites et explore toutes les possibilités de ton dressing.",
    limite: `Version gratuite : ${GENERATIONS_GRATUITES_PAR_JOUR} tenues par jour.`,
  },
  // Les valises au-delà de deux (23/11/2026, premium.ts) : la préparation reste gratuite, le nombre de valises gardées est limité.
  {
    glyphe: G_VALISE,
    titre: "Toutes tes valises",
    desc: "Prépare tes escapades, crée autant de valises que tu le souhaites et conserve toutes tes sélections.",
    limite: `Version gratuite : jusqu'à ${LIMITE_VALISES_GRATUITES} valises simultanées.`,
  },
  // La mise à plat sans limite (23/11/2026 ; 2 pièces en offre gratuite) : promise seulement quand elle existe dans l'app
  // (MISE_A_PLAT_DISPONIBLE, plan Photoroom Plus).
  ...(MISE_A_PLAT_DISPONIBLE
    ? [
        {
          glyphe: G_CINTRE,
          titre: "Mise à plat sans limite",
          desc: "Transforme la photo d'une pièce portée en visuel à plat.",
          limite: `Version gratuite : ${LIMITE_MISES_A_PLAT_GRATUITES} mises à plat offertes.`,
        },
      ]
    : []),
  // Disponible (recette du 26/09/2026) : l'Avis de styliste fonctionne déjà,
  // il n'est donc jamais « bientôt ». Même promesse que la carte de l'accueil.
  {
    glyphe: G_REGARD,
    titre: "L'œil de Capsela", // renommé le 30/10/2026 (avant : « Avis de styliste ») ; gardé le 17/12/2026 (« garde l'œil de Capsela »)
    desc: "Prends du recul sur tes looks. Analyse tes tenues et découvre comment mieux valoriser ton style.",
  },
  // Premium depuis le 30/10/2026 (décidé : « la fonctionnalité ticket de caisse est premium »), LIRE_TICKET dans autorisations.ts.
  // Masqué tant que le ticket l'est (TICKET_DE_CAISSE_VISIBLE, 16/11/2026) : l'écran ne promet pas ce que l'app ne montre pas.
  ...(TICKET_DE_CAISSE_VISIBLE
    ? [
        {
          glyphe: G_CINTRE,
          titre: "Ajout depuis un ticket de caisse",
          desc: "Photographie ton ticket : une fiche par vêtement acheté, avec le magasin en marque.",
        },
      ]
    : []),
];

interface Formule {
  id: "annuel" | "mensuel";
  label: string;
  prix: string;
  sous: string;
}

/**
 * Les deux formules. Les montants sont écrits en dur : ils viendront des
 * stores le jour où l'achat existera, chacun affichant le prix localisé de
 * son produit. En attendant, une seule source ici plutôt que deux
 * formulations à recoller.
 *
 * TARIFS ARBITRÉS LE 24/09/2026 : 4,99 € / mois, 54,99 € / an.
 *
 * Les deux chiffres dérivés ne sont pas écrits à l'estime, ils se recalculent
 * depuis ces deux-là :
 *
 *   mensualisé annuel  54,99 / 12          = 4,5825   -> « 4,58 € / mois »
 *   douze mensualités  4,99 x 12           = 59,88 €
 *   économie           59,88 - 54,99       = 4,89 €
 *   part économisée    4,89 / 59,88        = 8,166 %  -> « 8 % »
 *
 * ARRONDI VERS LE BAS, jamais vers le haut : 8,166 % s'affiche 8 % et non 9 %.
 * Un pourcentage d'économie est une promesse chiffrée ; l'arrondir dans le
 * sens qui arrange est le genre de détail qui se vérifie en trente secondes
 * avec une calculatrice.
 *
 * Pour mémoire, les tarifs précédents (3,99 / 29,99) donnaient 37 %. Le
 * nouveau couple ramène l'écart à 8 % — c'est un arbitrage de prix, pas une
 * erreur de calcul, et l'écran l'affiche tel quel.
 */
const FORMULES: Formule[] = [
  { id: "annuel", label: "Premium annuel", prix: "54,99 € / an", sous: "4,58 € / mois" },
  { id: "mensuel", label: "Premium mensuel", prix: "4,99 € / mois", sous: "Sans engagement" },
];

/*
 * SANS PRIX SUR iOS (17/11/2026, avant la vidéo demandée par l'App Review, guideline 2.1) : sur l'App Store, un abonnement numérique
 * passe obligatoirement par l'achat intégré d'Apple (3.1.1), et l'app n'en propose aucun. Afficher des tarifs sans moyen de payer
 * exposait à un refus. Dans l'app iOS, l'écran garde les avantages et « Me prévenir à l'ouverture », sans formules ni prix ; Android
 * et le web ne changent pas.
 */
const prixAffiches = () => Capacitor.getPlatform() !== "ios";

export default function PremiumScreen() {
  // L'APPLI iOS AVEC SES ACHATS INTÉGRÉS (17/11/2026, achats.ts) : un autre pied, les prix du store, l'achat et la restauration.
  if (achatsIntegresIci()) return <PremiumStore />;
  return <PremiumSansAchat />;
}

function PremiumSansAchat() {
  const { state, actions } = useCapsela();
  const avecPrix = prixAffiches();
  const [formule, setFormule] = useState<Formule["id"]>("annuel");
  const [note, setNote] = useState(false);
  const choisie = FORMULES.find((f) => f.id === formule) ?? FORMULES[0];

  return (
    <div className="absolute inset-0 flex flex-col bg-cream">
      <div className="flex-shrink-0 px-6 pt-[6px]">
        {/* Le bandeau commun, avec sa gouttière de retour : la maquette posait
            une croix, mais tout écran secondaire de l'app se ferme par le
            chevron depuis le 24/09. Deux gestes pour une même sortie
            n'apporteraient rien. */}
        <AppHeader
          showAvatar={false}
          onBack={() => actions.go(state.premiumReturn)}
          backLabel="Fermer"
          titre={<>Capsela <span className="italic">Premium</span></>}
        />
      </div>

      <div className="scrollarea flex-1 min-h-0 overflow-y-auto px-6 pt-2 pb-8">
        {/* « Capsela Premium. » dans le bandeau (13/11/2026, tableau validé) ; la promesse passe dans la phrase dessous. */}
        <HeroPremium />

        {/* « CE QUE TU VOULAIS FAIRE » (maquette Premium Gates). Quelqu'un qui
            arrive ici après avoir touché « Préparer une valise » n'a pas la
            même question en tête que quelqu'un qui explore l'offre depuis la
            pastille ✦ : le rappel lui dit qu'on a compris sa demande, et que
            c'est bien elle qui est derrière l'abonnement.

            Rien ne s'affiche quand l'origine est inconnue — un encart qui
            annoncerait « ce que tu voulais faire » sans savoir quoi serait
            une phrase pour rien. */}
        {/* Venue de « Mettre à plat » (23/11/2026, miseAPlat.ts) : la même forme que la valise. */}
        {state.premiumOrigine === "mise_a_plat" && (
          <div className="flex items-start gap-[11px] mt-[14px] bg-warm-bg rounded-tuile px-[14px] py-[13px]">
            <span className="flex-shrink-0 text-terracotta mt-[1px]">
              <Glyphe>{G_CINTRE}</Glyphe>
            </span>
            <span className="min-w-0">
              <span className="block t-label text-terracotta">Ce que tu voulais faire</span>
              <span className="block text-[13px] text-ink leading-[1.4] mt-[3px]">Mettre ta pièce à plat</span>
              <span className="block text-[12px] text-muted-3 leading-[1.45] mt-[4px]">
                Sans abonnement, {LIMITE_MISES_A_PLAT_GRATUITES} mises à plat offertes, et tu les as utilisées.
              </span>
            </span>
          </div>
        )}
        {state.premiumOrigine === "valise" && (
          <div className="flex items-start gap-[11px] mt-[14px] bg-warm-bg rounded-tuile px-[14px] py-[13px]">
            <span className="flex-shrink-0 text-terracotta mt-[1px]">
              <Glyphe>{G_VALISE}</Glyphe>
            </span>
            <span className="min-w-0">
              <span className="block t-label text-terracotta">
                Ce que tu voulais faire
              </span>
              <span className="block text-[13px] text-ink leading-[1.4] mt-[3px]">Préparer une nouvelle valise</span>
              {/* La raison du passage ici (23/11/2026, limite de valises gardées) et l'autre issue que l'abonnement. */}
              <span className="block text-[12px] text-muted-3 leading-[1.45] mt-[4px]">
                Sans abonnement, {LIMITE_VALISES_GRATUITES} valises gardées à la fois. Supprime-en une dans Mes planifications, ou passe à Premium.
              </span>
            </span>
          </div>
        )}

        <div className="mt-[18px]" style={{ borderTop: "1px solid var(--color-border)" }}>
          {AVANTAGES.map((a) => (
            <div key={a.titre} className="py-[14px]" style={{ borderBottom: "1px solid var(--color-border)" }}>
              <div className="flex items-center gap-[9px]">
                <span className="text-terracotta">
                  <Glyphe>{a.glyphe}</Glyphe>
                </span>
                <div className="t-titre-carte text-ink">{a.titre}</div>
                {a.bientot && (
                  <Badge tone="neutre">
                    Bientôt
                  </Badge>
                )}
              </div>
              <div className="text-[12px] text-muted-3 leading-[1.5] mt-1" style={{ textWrap: "pretty" }}>
                {a.desc}
              </div>
            </div>
          ))}
        </div>

        {avecPrix && (
        <>
        <div className="mt-[22px]">
          <span className="t-surtitre text-muted">Choisis ta formule</span>
        </div>

        <div role="radiogroup" aria-label="Formule d'abonnement" className="flex flex-col gap-2 mt-[10px]">
          {FORMULES.map((f) => {
            const on = f.id === formule;
            return (
              <button
                key={f.id}
                role="radio"
                aria-checked={on}
                onClick={() => setFormule(f.id)}
                className="w-full flex items-center gap-[13px] text-left rounded-carte px-4 py-3 cursor-pointer transition-colors"
                style={{
                  minHeight: 72,
                  background: on ? "var(--color-card)" : "rgba(251,248,243,.35)",
                  border: on ? "1.5px solid var(--color-terracotta-deep)" : "1px solid var(--color-border)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="w-[22px] h-[22px] flex-shrink-0 rounded-full flex items-center justify-center"
                  style={{ border: `1.5px solid ${on ? "var(--color-terracotta-deep)" : "var(--color-cream-dark-soft)"}` }}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ background: on ? "var(--color-terracotta-deep)" : "transparent" }}
                  />
                </span>
                <span className="flex-1 min-w-0">
                  <span
                    className="block t-label font-semibold"
                    style={{ color: on ? "var(--color-terracotta-deep)" : "var(--color-muted)" }}
                  >
                    {f.label}
                  </span>
                  <span
                    className="block t-chiffre mt-[3px] whitespace-nowrap"
                    style={{ color: on ? "var(--color-ink)" : "var(--color-muted-3)" }}
                  >
                    {f.prix}
                  </span>
                  <span className="block text-[11px] text-muted-3 mt-[2px]">{f.sous}</span>
                </span>
              </button>
            );
          })}
        </div>
        </>
        )}
      </div>

      {/* LE PIED FIXE ET LES ZONES SÛRES (17/12/2026) : la barre système d'Android et l'indicateur d'accueil de l'iPhone s'ajoutent à
          la marge du bas ; le contenu défile au-dessus du pied, jamais dessous, jusqu'aux mentions. */}
      <div className="relative flex-shrink-0 px-6 pt-[10px] border-t border-border bg-cream" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
        {note && (
          <div
            className="absolute inset-x-6 z-30 pointer-events-none rounded-bloc px-4 py-[13px] text-[12px]"
            style={{ bottom: "100%", marginBottom: 12, background: "var(--color-ink)", color: "var(--color-cream)" }}
            aria-live="polite"
          >
            C&apos;est noté — on te préviendra à l&apos;ouverture.
          </div>
        )}

        {avecPrix && (
        <div aria-live="polite">
          <div className="t-label text-muted">Offre sélectionnée</div>
          <div className="flex items-baseline flex-wrap gap-x-[10px] gap-y-[2px] mt-[2px]">
            <span className="t-chiffre text-ink whitespace-nowrap">{choisie.prix}</span>
            <span className="text-[11px] text-muted-3 whitespace-nowrap">
              {choisie.sous}
            </span>
          </div>
        </div>
        )}

        {/* Ce bouton ne prend pas d'argent, et son libellé ne le laisse pas
            croire. « S'abonner » sur un écran sans caisse est la promesse la
            plus coûteuse qu'on puisse faire ici. */}
        <Button
          variante="principal"
          className={avecPrix ? "mt-2" : undefined}
          onClick={() => {
            setNote(true);
            setTimeout(() => setNote(false), 2600);
          }}
        >
          Me prévenir à l&apos;ouverture
        </Button>

        <div className="text-[11px] text-muted leading-[1.45] mt-[10px] text-center" style={{ textWrap: "pretty" }}>
          L&apos;abonnement n&apos;est pas encore ouvert. Rien ne t&apos;est facturé.
        </div>

        <div className="flex items-center justify-center mt-[2px]">
          <button
            onClick={actions.goLegal}
            className="text-[11px] text-muted cursor-pointer px-[10px] flex items-center"
            style={{ minHeight: 44 }}
          >
            Conditions et confidentialité
          </button>
        </div>
      </div>
    </div>
  );
}

/*
 * LA REFONTE ÉDITORIALE (17/12/2026, brief « Refonte UX/UI – Page Capsela Premium ») : une photographie de mode en ouverture, l'accroche
 * en Bodoni italique, les avantages numérotés comme les rubriques d'un magazine, des séparateurs fins et de l'air. Les textes des
 * avantages suivent le brief, corrigés là où il décrivait la limite GRATUITE comme un avantage (« jusqu'à 2 tenues par jour »,
 * « jusqu'à 2 valises ») : Premium les lève, l'écran le dit, et rappelle la limite sans abonnement. La logique d'achat ne change pas.
 */
/** L'ouverture : la photographie éditoriale (assets de l'app, /editorial), l'accroche et la promesse. */
function HeroPremium() {
  return (
    <div className="-mx-6">
      <div className="relative h-[230px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/editorial/capsela_editorial_capsule.webp" alt="" className="w-full h-full object-cover object-[50%_35%]" />
        <div className="absolute inset-x-0 bottom-0 h-[90px]" style={{ background: "linear-gradient(to bottom, rgba(251,246,238,0), var(--color-cream))" }} />
      </div>
      <div className="px-6 -mt-[18px] relative">
        <div className="font-serif italic text-terracotta text-[28px] leading-[1.1]" style={{ textWrap: "balance" }}>
          Ton style, sans limites.
        </div>
        <div className="t-chapeau text-muted-3 mt-[10px]" style={{ textWrap: "pretty" }}>
          Explore toutes les possibilités de ton dressing, imagine de nouvelles associations et affirme ton style chaque jour.
        </div>
      </div>
    </div>
  );
}

/** La liste des avantages, partagée par les deux écrans : numérotée, un filet fin entre chaque. */
function ListeAvantages() {
  return (
    <div className="mt-[26px]">
      <span className="t-surtitre text-muted">Ce que Premium t&apos;apporte</span>
      <div className="mt-[10px]" style={{ borderTop: "1px solid var(--color-border)" }}>
        {AVANTAGES.map((a, i) => (
          <div key={a.titre} className="flex gap-[14px] py-[16px]" style={{ borderBottom: "1px solid var(--color-border)" }}>
            <span className="t-chiffre text-terracotta text-[13px] leading-[1.6] w-[20px] flex-shrink-0" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-[8px]">
                <div className="t-titre-carte text-ink">{a.titre}</div>
                {a.bientot && <Badge tone="neutre">Bientôt</Badge>}
              </div>
              <div className="text-[12.5px] text-muted-3 leading-[1.55] mt-[4px]" style={{ textWrap: "pretty" }}>
                {a.desc}
              </div>
              {a.limite && <div className="text-[11px] text-muted leading-[1.45] mt-[8px]">{a.limite}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/*
 * L'ÉCRAN PREMIUM DE L'APP iOS, AVEC L'ACHAT INTÉGRÉ (17/11/2026, refus App Review 2.1(b) ; achats.ts). Ce qu'Apple exige d'un écran
 * d'abonnement (3.1.2) : le prix et la durée de chaque formule, tels que le store les donne (devise de la personne) ; le renouvellement
 * automatique et la façon de l'annuler ; « Restaurer mes achats » ; les conditions d'utilisation et la politique de confidentialité.
 * Les formules viennent de l'offre RevenueCat : tant qu'elles ne sont pas lues, aucun prix n'est écrit (jamais un prix inventé) ; si
 * elles ne le sont pas du tout, l'écran le dit et propose de réessayer. Le droit s'applique dès la confirmation d'Apple
 * (premiumConfirmeParLeStore) ; la fonction revenuecat-webhook l'écrit dans premium_access.
 */
/*
 * LES MOTS DU STORE (23/11/2026, Google Play ajouté) : le même écran pour l'App Store et Google Play ; seuls changent le nom du store et
 * l'endroit où l'on gère l'abonnement.
 */
const MOTS_DU_STORE = {
  apple: {
    renouvellement:
      "Abonnement à renouvellement automatique. Le paiement est débité sur ton compte Apple à la confirmation de l'achat. L'abonnement se renouvelle automatiquement, au même prix et pour la même durée, sauf s'il est annulé au moins 24 heures avant la fin de la période en cours. Tu peux le gérer ou l'annuler à tout moment dans les réglages de ton compte Apple.",
    nonConfirme: "L'achat n'a pas été confirmé par Apple. Rien ne t'a été facturé.",
    aucunAbonnement: "Aucun abonnement actif n'a été trouvé sur ce compte Apple.",
    injoignable: "L'App Store ne répond pas pour le moment. Réessaie dans un instant.",
    actif: "Ton abonnement Premium est actif. Tu peux le gérer dans les réglages de ton compte Apple.",
    ouverture: "Ouverture de l'App Store…",
  },
  google: {
    renouvellement:
      "Abonnement à renouvellement automatique. Le paiement est débité sur ton compte Google Play à la confirmation de l'achat. L'abonnement se renouvelle automatiquement, au même prix et pour la même durée, sauf s'il est annulé avant la fin de la période en cours. Tu peux le gérer ou l'annuler à tout moment dans Google Play, rubrique Abonnements.",
    nonConfirme: "L'achat n'a pas été confirmé par Google Play. Rien ne t'a été facturé.",
    aucunAbonnement: "Aucun abonnement actif n'a été trouvé sur ce compte Google.",
    injoignable: "Google Play ne répond pas pour le moment. Réessaie dans un instant.",
    actif: "Ton abonnement Premium est actif. Tu peux le gérer dans Google Play, rubrique Abonnements.",
    ouverture: "Ouverture de Google Play…",
  },
  // LE WEB (17/12/2026, RevenueCat Web Billing, achatsWeb.ts) : paiement par carte ; la gestion passe par « Gérer mon abonnement »,
  // affiché sur cette page dès qu'un abonnement web est actif (l'adresse de gestion donnée par RevenueCat).
  web: {
    renouvellement:
      "Abonnement à renouvellement automatique. Le paiement est débité sur ta carte bancaire à la confirmation de l'achat. L'abonnement se renouvelle automatiquement, au même prix et pour la même durée, sauf s'il est annulé avant la fin de la période en cours. Tu peux le gérer ou l'annuler à tout moment depuis « Gérer mon abonnement », sur cette page.",
    nonConfirme: "Le paiement n'a pas été confirmé. Rien ne t'a été facturé.",
    aucunAbonnement: "Aucun abonnement actif n'a été trouvé sur ce compte.",
    injoignable: "Le paiement ne répond pas pour le moment. Réessaie dans un instant.",
    actif: "Ton abonnement Premium est actif. Tu peux le gérer depuis « Gérer mon abonnement », ci-dessous.",
    ouverture: "Ouverture du paiement…",
  },
} as const;
const motsDuStore = () => MOTS_DU_STORE[magasinIci() ?? "apple"];

function PremiumStore() {
  const { state, actions, etatPremium } = useCapsela();
  const { userId } = useAuth();
  const [essai, setEssai] = useState(0);
  // Les formules lues pour une demande (personne, essai) : une autre demande en cours se lit « chargement ».
  const cle = `${userId ?? ""}|${essai}`;
  const [lues, setLues] = useState<{ cle: string; formules: FormuleStore[] | null } | null>(null);
  // Le diagnostic des achats (16/12/2026, achats.ts) : visible des seuls comptes administrateurs.
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let annule = false;
    void estAdministrateur().then((ok) => !annule && setAdmin(ok));
    return () => {
      annule = true;
    };
  }, [userId]);
  const formules: FormuleStore[] | null | "chargement" = !userId ? null : lues?.cle === cle ? lues.formules : "chargement";
  const [duree, setDuree] = useState<FormuleStore["duree"]>("annuel");
  const [occupe, setOccupe] = useState<"achat" | "restauration" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let annule = false;
    const recevoir = (f: FormuleStore[] | null) => {
      if (!annule) setLues({ cle, formules: f });
    };
    void chargerFormules(userId, recevoir).then(recevoir);
    return () => {
      annule = true;
    };
  }, [userId, cle]);

  const liste = Array.isArray(formules) ? formules : [];
  const choisie = liste.find((f) => f.duree === duree) ?? liste[0] ?? null;
  const dejaPremium = etatPremium === "premium";
  // LES FORMULES POUR L'ADMINISTRATION (16/12/2026, demandé : tester l'achat Google sans retirer son propre accès Premium). Un compte
  // administrateur voit les formules, le bouton S'abonner et le diagnostic même quand il est déjà Premium ; les autres comptes
  // Premium ne voient que leur abonnement actif, comme avant.
  const voirFormules = !dejaPremium || admin;
  // LE BOUTON APRÈS L'ACHAT (16/12/2026, demandé après l'achat test du build 152 : « il faudrait que le bouton change », option
  // « Abonnement actif ») : dès que le store confirme un abonnement (achat ou restauration ici, ou droit lu chez RevenueCat), le bouton
  // devient « Abonnement actif », grisé ; de même pour un compte Premium qui n'est pas administrateur. Un administrateur Premium par
  // accès manuel garde « S'abonner », pour tester l'achat.
  const [abonneStore, setAbonneStore] = useState(false);
  useEffect(() => {
    if (!userId) return;
    let annule = false;
    void droitPremiumStore(userId).then((ok) => !annule && ok === true && setAbonneStore(true));
    return () => {
      annule = true;
    };
  }, [userId]);
  const abonnementActif = abonneStore || (dejaPremium && !admin);
  // « GÉRER MON ABONNEMENT » SUR LE WEB (17/12/2026) : l'adresse de gestion que RevenueCat donne pour un abonnement web actif ; sur iOS
  // et Android, la gestion reste dans le store (les mentions le disent).
  const [lienGestion, setLienGestion] = useState<string | null>(null);
  useEffect(() => {
    if (!userId || magasinIci() !== "web" || !abonneStore) return;
    let annule = false;
    void gestionWeb(userId).then((u) => !annule && setLienGestion(u));
    return () => {
      annule = true;
    };
  }, [userId, abonneStore]);

  const conclure = (r: Awaited<ReturnType<typeof acheter>>, apres: "achat" | "restauration") => {
    if (r === "premium") {
      actions.premiumConfirmeParLeStore();
      setAbonneStore(true);
      setMessage(apres === "achat" ? "Bienvenue dans Capsela Premium." : "Ton abonnement Premium est restauré.");
    } else if (r === "sans_droit") {
      setMessage(apres === "achat" ? motsDuStore().nonConfirme : motsDuStore().aucunAbonnement);
    } else if (r === "erreur") {
      setMessage(motsDuStore().injoignable);
    } else {
      setMessage(null);
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-cream">
      <div className="flex-shrink-0 px-6 pt-[6px]">
        <AppHeader
          showAvatar={false}
          onBack={() => actions.go(state.premiumReturn)}
          backLabel="Fermer"
          titre={<>Capsela <span className="italic">Premium</span></>}
        />
      </div>

      <div className="scrollarea flex-1 min-h-0 overflow-y-auto px-6 pt-2 pb-8">
        <HeroPremium />
        <ListeAvantages />

        {dejaPremium && (
          <div className="mt-[22px] rounded-tuile bg-warm-bg px-[14px] py-[13px] text-[13px] text-ink leading-[1.45]" role="status">
            {motsDuStore().actif}
          </div>
        )}
        {voirFormules && (
          <>
            <h2 className="font-serif text-ink text-[24px] leading-[1.1] mt-[30px]">
              Choisis ton <span className="italic text-terracotta">expérience.</span>
            </h2>
            {formules === "chargement" || liste.length === 0 ? (
              <>
                {/* LES CARTES TOUJOURS PRÉSENTES (17/12/2026, brief « Correction finale du parcours ») : pendant le chargement ou si le
                    store ne répond pas, les deux cartes restent à leur place, sans prix (jamais un prix inventé : il vient du store) et
                    non sélectionnables ; le message dit ce qui se passe. */}
                <div className="flex flex-col gap-[10px] mt-[14px]" aria-hidden="true">
                  {(["Premium annuel", "Premium mensuel"] as const).map((nom, i) => (
                    <div key={nom} className="rounded-carte px-[18px] border border-border" style={{ paddingTop: i ? 16 : 20, paddingBottom: i ? 16 : 20 }}>
                      <span className="flex items-start gap-[14px]">
                        <span className="mt-[3px] w-[20px] h-[20px] flex-shrink-0 rounded-full" style={{ border: "1.5px solid var(--color-cream-dark-soft)" }} />
                        <span className="flex-1 min-w-0">
                          <span className="block t-surtitre text-muted">{nom}</span>
                          <span className={`block mt-[8px] h-[22px] w-[120px] rounded-[6px] bg-warm-bg${formules === "chargement" ? " motion-safe:animate-pulse" : ""}`} />
                          <span className="block mt-[8px] h-[12px] w-[160px] rounded-[6px] bg-warm-bg" />
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                {formules === "chargement" ? (
                  <div className="mt-[10px] text-[12px] text-muted" role="status">
                    Chargement des formules…
                  </div>
                ) : (
              <div className="mt-[10px] text-[12px] text-muted-3 leading-[1.5]">
                Les formules ne sont pas disponibles pour le moment.{" "}
                <button type="button" className="text-terracotta underline cursor-pointer" onClick={() => setEssai((n) => n + 1)}>
                  Réessayer
                </button>
                {admin && diagnosticAchats() && <span className="block mt-[6px] text-[11px] text-muted break-words">Détail (administration) : {diagnosticAchats()}</span>}
              </div>
                )}
              </>
            ) : (
              /* LES DEUX CARTES (17/12/2026, brief) : l'annuelle d'abord et mise en avant (fond blanc cassé, filet bordeaux quand elle est
                 choisie), la mensuelle ensuite. Prix et équivalent mensuel tels que le store les donne (jamais écrits en dur) ; « Meilleure
                 valeur » seulement si ces prix le montrent (annuelMeilleureValeur). */
              <div role="radiogroup" aria-label="Formule d'abonnement" className="flex flex-col gap-[10px] mt-[14px]">
                {[...liste].sort((x, y) => (x.duree === "annuel" ? -1 : y.duree === "annuel" ? 1 : 0)).map((f) => {
                  const on = f.duree === choisie?.duree;
                  const annuel = f.duree === "annuel";
                  const meilleureValeur = annuel && annuelMeilleureValeur(liste);
                  return (
                    <button
                      key={f.duree}
                      role="radio"
                      aria-checked={on}
                      onClick={() => setDuree(f.duree)}
                      className="relative w-full text-left rounded-carte px-[18px] cursor-pointer transition-colors"
                      style={{
                        paddingTop: annuel ? 20 : 16,
                        paddingBottom: annuel ? 20 : 16,
                        background: on ? "var(--color-card)" : "transparent",
                        border: on ? "1.5px solid var(--color-terracotta-deep)" : "1px solid var(--color-border)",
                        boxShadow: on ? "0 6px 18px rgba(80,38,52,.08)" : "none",
                      }}
                    >
                      <span className="flex items-start gap-[14px]">
                        <span
                          aria-hidden="true"
                          className="mt-[3px] w-[20px] h-[20px] flex-shrink-0 rounded-full flex items-center justify-center"
                          style={{ border: `1.5px solid ${on ? "var(--color-terracotta-deep)" : "var(--color-cream-dark-soft)"}` }}
                        >
                          <span className="w-[10px] h-[10px] rounded-full" style={{ background: on ? "var(--color-terracotta-deep)" : "transparent" }} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center justify-between gap-[8px] flex-wrap">
                            <span className="t-surtitre" style={{ color: on ? "var(--color-terracotta-deep)" : "var(--color-muted)" }}>
                              {annuel ? "Premium annuel" : "Premium mensuel"}
                            </span>
                            {meilleureValeur && (
                              <span className="t-cta text-[10px] rounded-full bg-terracotta-deep text-cream px-[9px] py-[3px]">Meilleure valeur</span>
                            )}
                          </span>
                          <span className="block t-chiffre mt-[6px] text-ink" style={{ fontSize: annuel ? 26 : 22, lineHeight: 1.1 }}>
                            {f.prix} <span className="text-[14px] text-muted-3">{annuel ? "/ an" : "/ mois"}</span>
                          </span>
                          <span className="block text-[12px] text-muted-3 mt-[5px]">
                            {annuel
                              ? (f.prixMensuel ?? equivalentMensuel(f.prix))
                                ? `Soit ${f.prixMensuel ?? equivalentMensuel(f.prix)} / mois`
                                : "Facturé une fois par an"
                              : "Facturation mensuelle · Sans engagement"}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {/* Les mentions du store de la plateforme (MOTS_DU_STORE, magasinIci) : Apple sur iOS, Google Play sur Android, jamais l'un pour l'autre. */}
            <div className="text-[10.5px] text-muted leading-[1.65] mt-[16px]" style={{ textWrap: "pretty" }}>
              {motsDuStore().renouvellement}
            </div>
          </>
        )}
      </div>

      {/* LE PIED FIXE ET LES ZONES SÛRES (17/12/2026) : la barre système d'Android et l'indicateur d'accueil de l'iPhone s'ajoutent à
          la marge du bas ; le contenu défile au-dessus du pied, jamais dessous, jusqu'aux mentions. */}
      <div className="relative flex-shrink-0 px-6 pt-[10px] border-t border-border bg-cream" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
        {message && (
          <div className="mb-[10px] text-[12px] text-ink leading-[1.45] text-center" role="status" aria-live="polite">
            {message}
          </div>
        )}
        {abonnementActif ? (
          <>
            <Button variante="principal" disabled>
              Abonnement actif
            </Button>
            {lienGestion && (
              <a href={lienGestion} target="_blank" rel="noopener noreferrer" className="block text-center t-lien text-terracotta underline underline-offset-[3px] mt-[8px] min-h-[44px] leading-[44px]">
                Gérer mon abonnement
              </a>
            )}
          </>
        ) : voirFormules && (
          <Button
            variante="principal"
            disabled={!choisie || occupe !== null || !userId}
            onClick={async () => {
              if (!choisie || !userId) return;
              setOccupe("achat");
              setMessage(null);
              conclure(await acheter(userId, choisie), "achat");
              setOccupe(null);
            }}
          >
            {occupe === "achat" ? motsDuStore().ouverture : choisie ? `Accéder à Premium · ${choisie.prix} ${choisie.duree === "annuel" ? "/ an" : "/ mois"}` : "Accéder à Premium"}
          </Button>
        )}
        <div className="flex items-center justify-center flex-wrap mt-[4px]">
          <button
            type="button"
            disabled={occupe !== null || !userId}
            onClick={async () => {
              if (!userId) return;
              setOccupe("restauration");
              setMessage(null);
              conclure(await restaurer(userId), "restauration");
              setOccupe(null);
            }}
            className="text-[11px] text-muted cursor-pointer px-[10px] flex items-center"
            style={{ minHeight: 44 }}
          >
            {occupe === "restauration" ? "Restauration…" : "Restaurer mes achats"}
          </button>
          <button
            type="button"
            onClick={() => {
              actions.goLegal();
              actions.openLegalDoc("cgu");
            }}
            className="text-[11px] text-muted cursor-pointer px-[10px] flex items-center"
            style={{ minHeight: 44 }}
          >
            Conditions d&apos;utilisation
          </button>
          <button
            type="button"
            onClick={() => {
              actions.goLegal();
              actions.openLegalDoc("confidentialite");
            }}
            className="text-[11px] text-muted cursor-pointer px-[10px] flex items-center"
            style={{ minHeight: 44 }}
          >
            Confidentialité
          </button>
        </div>
      </div>
    </div>
  );
}
