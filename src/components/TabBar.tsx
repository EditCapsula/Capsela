"use client";

import { oublierContexte } from "@/lib/memoireEcrans";
import { useCapsela } from "@/lib/store";
import { PointRappel, useRappelValise } from "@/components/RappelValise";
import type { Screen } from "@/lib/types";
import { aTraduire, t } from "@/lib/langue";

type IconName = "home" | "hanger" | "sparkle" | "capsule" | "journal" | "calendrier";

function TabIcon({ name, actif }: { name: IconName; actif: boolean }) {
  // currentColor partout : la couleur est portée par le bouton, une seule
  // fois, et la transition de couleur s'applique au glyphe comme au libellé.
  // Icônes agrandies, 19 → 23 px (04/12/2026, demandé : « augmente la taille des icônes »).
  const common = { width: 23, height: 23, viewBox: "0 0 24 24", stroke: "currentColor", fill: "none" as const };
  // « Icône légèrement plus visible que les icônes inactives » : +0,4 de
  // trait, sous le seuil où le glyphe change d'allure. Ne vaut que pour les
  // icônes au trait — sur `sparkle`, pleine, c'est la pastille et la couleur
  // qui portent seules l'état actif (un trait ajouté sur une étoile pleine
  // est resté invisible à la mesure).
  const p = actif ? 0.4 : 0;
  switch (name) {
    case "home":
      return (
        <svg {...common} strokeWidth={1.6 + p} strokeLinejoin="round">
          <path d="M4 11L12 4l8 7v7.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5V11z" />
        </svg>
      );
    case "hanger":
      return (
        <svg {...common} strokeWidth={1.5 + p} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.2a1.9 1.9 0 00-.6 3.7v1.1L4.6 12.9a1.4 1.4 0 00.8 2.55h13.2a1.4 1.4 0 00.8-2.55L12.6 8V6.9A1.9 1.9 0 0012 3.2z" />
          <line x1="4.8" y1="18.6" x2="19.2" y2="18.6" />
        </svg>
      );
    case "sparkle":
      return (
        <svg width={23} height={23} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3z" />
        </svg>
      );
    case "capsule":
      return (
        <svg {...common} strokeWidth={1.6 + p} strokeLinecap="round">
          <path d="M4 9V6.5A1.5 1.5 0 015.5 5H9M15 5h3.5A1.5 1.5 0 0120 6.5V9M20 15v2.5a1.5 1.5 0 01-1.5 1.5H15M9 19H5.5A1.5 1.5 0 014 17.5V15" />
        </svg>
      );
    case "calendrier":
      // Le MÊME dessin que le glyphe d'occasion de PlanifierScreen
      // (G_CALENDRIER) : l'onglet et l'écran qu'il ouvre doivent porter la
      // même icône, sinon rien ne dit que l'un mène à l'autre.
      return (
        <svg {...common} strokeWidth={1.6 + p} strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="16" height="14" rx="2" />
          <line x1="4" y1="10" x2="20" y2="10" />
          <line x1="8.5" y1="3.5" x2="8.5" y2="7" />
          <line x1="15.5" y1="3.5" x2="15.5" y2="7" />
        </svg>
      );
    case "journal":
      // Livre ouvert (recette 24/08/2026, signalé : l'icône lignes suggérait
      // une liste, pas un journal) — deux pages symétriques de part et
      // d'autre d'une reliure centrale.
      return (
        <svg {...common} strokeWidth={1.5 + p} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 6.8c-1.9-1.4-4.3-2.1-7-2.1a.9.9 0 00-.9.9v10.6c0 .5.4.9.9.9 2.7 0 5.1.7 7 2.1" />
          <path d="M12 6.8c1.9-1.4 4.3-2.1 7-2.1a.9.9 0 01.9.9v10.6a.9.9 0 01-.9.9c-2.7 0-5.1.7-7 2.1" />
          <line x1="12" y1="6.8" x2="12" y2="19.2" />
        </svg>
      );
  }
}

const TABS: { label: string; icon: IconName; screen: Screen; go: (a: ReturnType<typeof useCapsela>["actions"]) => void }[] = [
  // « Accueil » (03/12/2026, barre en pastille) : « Aujourd'hui » ne tenait plus à côté du « + ».
  { label: aTraduire("Accueil"), icon: "home", screen: "home", go: (a) => a.goHome() },
  { label: aTraduire("Dressing"), icon: "hanger", screen: "wardrobe", go: (a) => a.goWardrobe() },
  { label: aTraduire("Capsule"), icon: "capsule", screen: "capsule", go: (a) => a.goCapsule() },
  /**
   * CINQ ONGLETS (07/10/2026, refonte de l'accueil « Aujourd'hui »).
   *
   * « Tenue » quitte la barre : la tenue du jour est le cœur de l'accueil,
   * qui la montre et mène à son détail (« Voir ma tenue »). L'écran `tenues`
   * existe toujours, comme page de détail — atteignable depuis l'accueil, le
   * calendrier et les plans — et allume l'onglet Aujourd'hui (cf. `active`
   * plus bas). Mon planning (le calendrier) est ouvert par l'icône du bandeau
   * d'accueil, pas par un onglet, et allume l'onglet Planifier.
   *
   * Le 24/09/2026, six onglets avaient été mesurés à 320 px : « Dressing »
   * actif (50,4 px) était le plus large pour un emplacement de 52,7 px, et
   * l'on avait écrit qu'un libellé plus long ne passerait pas. À cinq, un
   * emplacement fait 64 px : « Aujourd'hui » (11 caractères) tient, mesuré
   * en rendu réel : actif, il demandait 64 px pour 63 disponibles, d'où un interlettrage de .02em au lieu de .05em (61 px, 2 px de marge). Le filet `text-ellipsis` du libellé reste.
   *
   * L'onglet Planifier est une entrée, pas une destination qui reste :
   * `planifier` est dans FLOW_SCREENS (App.tsx), la barre disparaît une fois
   * le parcours ouvert.
   */
  { label: aTraduire("Planifier"), icon: "calendrier", screen: "planifier", go: (a) => a.goPlanifier() },
  // Journal en DERNIÈRE position (12/10/2026, demandé) : il était avant Planifier. Aujourd'hui · Dressing · Capsule · Planifier · Journal.
  { label: aTraduire("Journal"), icon: "journal", screen: "history", go: (a) => a.goHistory() },
];

/**
 * « Comment porter … ? » et le détail d'un look (27/09/2026) : l'onglet d'où
 * le parcours est parti reste allumé — ouvert depuis le Journal (via la fiche
 * d'une pièce), c'est le Journal. Limité à ces deux écrans : les autres
 * sous-écrans gardent leur comportement.
 */
function ongletDOrigine(state: ReturnType<typeof useCapsela>["state"]): Screen | null {
  if (state.screen !== "itemOutfits" && state.screen !== "ideeLook") return null;
  const origine = state.itemOutfitsReturn === "piece" ? state.pieceReturn : state.itemOutfitsReturn;
  return origine === "looks" ? "wardrobe" : origine;
}

export default function TabBar() {
  const { state, actions } = useCapsela();
  const rappelValise = useRappelValise();

  return (
    // Une zone de navigation pour VoiceOver et TalkBack (25/11/2026, audit d'accessibilité) : on y saute directement.
    <nav
      aria-label="Navigation principale"
      // z-20 (correctif 20/08/2026, bug scroll Tenue) : sans z-index explicite,
      // TabBar (z-index:auto) perdait face à tout élément à z-index positif du
      // contenu défilant (ex. pièces du flat-lay "La combinaison", jusqu'à
      // zIndex:5) — aucun conteneur intermédiaire ne crée de contexte
      // d'empilement propre, donc ces valeurs se comparent directement entre
      // elles, indépendamment de l'ordre dans le DOM. z-20 reste sous les
      // modales plein écran (z-50, ex. GenderModal de ProfilUI) qui doivent
      // continuer de recouvrir la nav.
      //
      // pt (23/09/2026, pastille de sélection) : 8 et non plus 11. La
      // pastille apporte elle-même 5px au-dessus du glyphe, donc l'air
      // au-dessus des icônes passe de 11 à 13 tout en ne rendant la barre
      // que 6px plus haute — « légèrement », pas « plus imposante ».
      // LA BARRE EN PASTILLE, LE « + » SUR SA LIGNE (03/12/2026, demandé : « le même fonctionnement que Alta », variante B de la planche
      // « Bouton plus » : libellés gardés). Une pastille flottante qui porte les cinq onglets, et à sa droite la place du « + »
      // (MenuActions, 60 px) : il ne recouvre plus jamais le contenu. La barre elle-même est transparente, seule la pastille se voit.
      className="absolute left-0 right-0 bottom-0 z-20 flex items-end gap-[10px] px-3 pointer-events-none"
      // Repère de la visite guidée (VisiteGuidee.tsx) : une cible qui passe dessous est remontée avant d'être mise en évidence.
      data-barre-du-bas
      // pb (correctif 20/08/2026, contenu masqué par la navigation basse) :
      // étend la nav elle-même dans la safe-area (encoche/barre de gestes)
      // au lieu de laisser son padding de confort (22px) s'arrêter avant —
      // sinon la nav pourrait se retrouver partiellement sous la barre
      // système sur certains téléphones. --bottom-nav-height (globals.css)
      // reste la hauteur HORS safe-area, cohérente avec .pb-safe-nav.
      // HAUTEUR FIXÉE SUR --bottom-nav-height (01/11/2026, signalé : « il y a toujours quelques pixels entre le bloc du CTA flottant et
      // le menu »). Laissée à son contenu, la barre mesurait 78,5 px au lieu des 80 que tous les éléments flottants supposent (CTA de la
      // Capsule, confirmations, actions de la fiche) : un liseré de fond passait entre eux et elle, plus ou moins large selon les polices.
      style={{ paddingBottom: "calc(14px + env(safe-area-inset-bottom))", height: "calc(var(--bottom-nav-height) + env(safe-area-inset-bottom))" }}
    >
      {/* LE VOILE SOUS LA BARRE (04/12/2026, demandé : « mets un petit voile derrière le menu », menu fermé). La barre flottante laissait
          le contenu défiler net jusque sous la pastille et le « + » : un dégradé crème, du fond vers le haut, l'efface doucement. Purement
          visuel : il ne prend aucun toucher. Sa hauteur (04/12/2026, demandé : « il doit s'arrêter au même niveau que le haut du menu ») :
          celle de la pastille (60) et de son écart au bas (14), safe-area comprise. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 pointer-events-none"
        style={{
          height: "calc(74px + env(safe-area-inset-bottom))",
          background: "linear-gradient(to top, var(--color-cream) 0%, color-mix(in srgb, var(--color-cream) 85%, transparent) 45%, transparent 100%)",
        }}
      />
      <div
        className="pointer-events-auto flex-1 min-w-0 h-[60px] rounded-full border border-border flex items-center px-[5px] backdrop-blur-md"
        style={{ background: "color-mix(in srgb, var(--color-card) 94%, transparent)", boxShadow: "0 6px 18px rgba(29,26,22,.10)" }}
      >
      {TABS.map((tab) => {
        // Les avis de styliste enregistrés (liste, détail) vivent dans le
        // Journal : l'onglet reste allumé.
        const active =
          state.screen === tab.screen ||
          (tab.screen === "home" && state.screen === "tenues") ||
          (tab.screen === "wardrobe" && state.screen === "dernieresPieces") ||
          // Mes looks est le second onglet du Dressing (15/11/2026) : l'onglet Dressing reste allumé.
          (tab.screen === "wardrobe" && state.screen === "looks") ||
          // Mon planning (maquette, 08/10/2026) allume l'onglet Planifier : c'est le planning des tenues.
          (tab.screen === "planifier" && state.screen === "calendrier") ||
          (tab.screen === "history" && (state.screen === "avisTous" || state.screen === "avisEnregistre")) ||
          ongletDOrigine(state) === tab.screen;
        // Un onglet ouvre son écran à neuf (memoireEcrans.ts) : seul un retour retrouve le contexte gardé.
        const onClick = () => {
          oublierContexte(tab.screen);
          tab.go(actions);
        };
        return (
          <button
            key={tab.screen}
            data-tour={tab.screen === "planifier" ? "onglet-planifier" : undefined}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
            className={"relative flex flex-col items-center justify-center gap-[2px] flex-1 min-w-0 h-[50px] rounded-full cursor-pointer transition-colors duration-150 " + (active ? "bg-warm-bg" : "")}
            // Deux jetons existants, aucune couleur nouvelle :
            // --color-terracotta est documenté comme l'accent des icônes
            // actives ; --color-muted est le gris chaud du texte secondaire
            // de toute l'app. L'inactif était jusqu'ici un #948A79 en dur,
            // présent nulle part ailleurs et à 2,94:1 sur le crème — sous le
            // seuil de 3:1.
            //
            // 12/11/2026 (brief 2.3, point 6 : « la distinction entre l'onglet actif et les autres manque de clarté ») : l'inactif passe
            // de --color-muted (4,2:1 sur le crème) à --color-muted-3 (6,5:1), deux jetons existants ; l'actif garde la terracotta et
            // reçoit un filet au bord haut de la barre (ci-dessous). Aucune couleur nouvelle, aucune hauteur ajoutée.
            style={{ color: active ? "var(--color-terracotta)" : "var(--color-muted-3)" }}
          >
            {/* L'onglet actif sur un fond beige (03/12/2026, barre en pastille) : plus de filet au bord haut, la barre n'en a plus. */}
            <span
              className="flex items-center justify-center rounded-full transition-colors duration-150"
              style={{
                height: 26,
                paddingInline: 0,
                // Plus de fond sous l'onglet actif (refonte Dressing, 25/09/2026 :
                // « pas de gros bloc coloré ») : la couleur terracotta, le trait
                // renforcé de l'icône et le semi-gras portent seuls l'état actif.
                // La pastille garde sa hauteur réservée — aucun libellé ne bouge.
                background: "transparent",
              }}
            >
              {/* Le point d'un départ proche (rappelsValise.ts), le même que sur l'icône du calendrier de l'en-tête. */}
              <span className="relative block">
                <TabIcon name={tab.icon} actif={active} />
                {tab.screen === "planifier" && rappelValise && <PointRappel />}
              </span>
            </span>
            <span
              // `max-w-full overflow-hidden text-ellipsis` : un filet, pas une
              // mise en page. À la mesure, le pire cas garde de la marge — mais
              // le libellé est en `nowrap`, donc un débordement se verrait
              // déborder SUR LE VOISIN, sans coupure. Une police de repli ou un
              // réglage de taille de texte du téléphone suffirait. Avec ce
              // filet, le pire cas devient une ellipse discrète au lieu de deux
              // libellés qui se chevauchent.
              // Libellés en casse normale (04/12/2026, demandé : « enlève le Uppercase ») ; 10,5 px au lieu de 9,5 : sans capitales, le
              // même corps se lisait plus petit.
              className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap"
              style={{ fontSize: 10.5, fontWeight: active ? 600 : 400, letterSpacing: "0" }}
            >
              {t(tab.label)}
            </span>
          </button>
        );
      })}
      </div>
      {/* La place du « + » (MenuActions le pose ici, à la même hauteur que la pastille). */}
      <span aria-hidden="true" className="w-[60px] h-[60px] flex-none" />
    </nav>
  );
}
