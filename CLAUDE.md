# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commandes

- `npm run verify` — typecheck → lint → test → build, l'ordre exact de `.github/workflows/ci.yml`. C'est la seule vérification qui compte avant un commit (cf. AGENTS.md).
- `npm run dev` — serveur de développement ; `npm run build` produit le site statique dans `out/`.
- `npm run mobile:sync` — construit le site puis le copie dans les projets natifs `ios/` et `android/` (Capacitor, `docs/applications-mobiles.md`). Le site web n'en dépend pas.
- Un seul fichier de tests : `npx vitest run src/lib/__tests__/etatDePort.test.ts` ; un seul test : ajouter `-t "nom du test"`.
- Audits catalogue (interrogent Supabase, hors de `npm test`) : `npx vitest run --config vitest.audit.config.mts scripts/<nom>.audit.ts`.

Les tests ne couvrent que des fonctions pures de `src/lib` (environnement node, sans jsdom ni testing-library). Un changement d'écran se vérifie en rendu réel, pas par les tests.

## Architecture

**Site entièrement statique.** `next.config.ts` fixe `output: "export"` (condition de l'empaquetage Capacitor) : aucune Route Handler, Server Action, `cookies()`/`headers()` ni `next/image` avec le loader par défaut — images en `<img>`. Ce qui demande un serveur passe par les fonctions Edge Supabase (`supabase/functions/` : `weather`, `analyze-dressing-photo`, `detourer-photo` (détourage des photos du dressing, `docs/detourage.md`), `generate-catalog-image`, `delete-account`, `video-recompense`…).

**Une seule page, navigation par état.** `src/app/page.tsx` → `AppLoader` (import dynamique, `ssr: false`) → `App.tsx`, qui monte `AuthProvider` puis `CapselaProvider` et affiche l'écran désigné par `state.screen` (union `Screen` dans `src/lib/types.ts`). Il n'y a pas de routage par URL : on change d'écran par les actions du store (`goHome`, `goPlanifier`, `openItem`…). Un fichier par écran dans `src/components/screens/`. La barre du bas est masquée pour `NO_TABBAR_SCREENS` et `FLOW_SCREENS` (`App.tsx`) ; un écran de parcours peut la rendre lui-même sur sa vue d'accueil (cf. le hub de `PlanifierScreen`).

**Retour et contexte** (22/10/2026). Changer d'écran démonte le précédent : Dressing, Capsule, Planifier et Mes looks gardent leur contexte (catégorie, recherche, tri, sections, filtre, défilement, onglet du hub) dans `memoireEcrans.ts` (`useContexteRepris` au montage, `useGarderContexte` au démontage) et le retrouvent au RETOUR ; un onglet de la barre du bas l'oublie et ouvre l'écran à neuf. Le retour Android (`retourSysteme.ts`, écouté dans `App.tsx`) ferme d'abord ce qui est ouvert par-dessus (Échap), sinon touche le `BoutonRetour` visible (attribut `data-retour-ecran`), sinon revient à l'accueil ; l'app ne se ferme que depuis l'accueil. Tout bouton Retour d'écran passe donc par `BoutonRetour`. Les confirmations (suppression, action destructive) passent par `BottomSheet`, jamais par une modale centrée : arbitré le 22/10/2026 par la propriétaire, pour garder un seul composant par-dessus l'écran.

**Le store** (`src/lib/store.tsx`) porte `AppState` et toutes les actions. Les pools à connaître :
- `vestiairePool` — le catalogue `vestiaire_universel` (repli : `catalog.ts`) ;
- `defaultCapsule` — la capsule calculée depuis le catalogue et le profil (`computeDefaultCapsule`, `capsule.ts`) ;
- `wardrobePool` — `composeWardrobePool` : catégorie par catégorie, les pièces réelles du dressing remplacent les suggestions de la capsule. Exception (14/10/2026, `pieceAdaptee`) : pour une occasion, une catégorie dont aucune pièce réelle n'est ADAPTÉE (`adapteeALOccasion` : baskets et pièces décontractées en Voyage, types de chaussures préférés d'une occasion) reçoit les pièces adaptées de la capsule, qui prennent la place des pièces réelles non adaptées.

Pour résoudre des pièces déjà enregistrées (historique, looks, tenues planifiées), utiliser `[...state.items, ...vestiairePool]` et non `wardrobePool`, qui change avec le dressing et le style.

**La valise du séjour en cours** (`valiseDuJour.ts`, docs/valise.md) : entre le départ et le retour d'une valise, son look du jour devient la tenue du jour (tenue planifiée virtuelle) et « Autre tenue » parcourt ses looks, puis ne tire que dans ses pièces.

**Le jour consulté** (navigation par date, `docs/navigation-par-date.md`) : `state.jourDecalage` (0 aujourd'hui … `JOUR_MAX`), changé par `choisirJour`. La tenue affichée (`outfit` et ses drapeaux) est celle de ce jour ; `meteoDuJour` est la météo qu'elle reçoit (prévision du jour, sinon la règle de repli de Planifier), `weather` reste celle d'aujourd'hui pour le reste. Accueil et Tenue partagent `JourEtMeteo` (`src/components/JourMeteo.tsx`) : le jour et sa météo sur une même ligne ; l'occasion par défaut d'une date suit « Mon rythme » (`occasionParDefaut`, `jourConsulte.ts`). Les tenues planifiées (`state.tenuesPlanifiees`, chargées par le store, écrites par Planifier) sont rappelées pour le jour consulté par `PlansDuJour`, sans remplacer la tenue proposée.

**Une seule règle de composition des looks** (05/11/2026, `docs/flat-lay.md`) : toute planche de pièces passe par `FlatLayCapsela` et `composerFlatLay` (`flatLay.ts`), en colonnes, aux proportions `PROPORTION_PIECE` ; aucun écran ne règle ses propres tailles.

**Un seul moteur de tenues** : `generateOutfitWithFallback` (`logic.ts`), appelé par la tenue du jour (`regen` dans le store), Planifier, les idées du Dressing vide et la valise. Ne pas en écrire un second. La colorimétrie du profil y entre par un paramètre facultatif (`colorimetrieMoteur(profile.colorimetrie)`, `colorimetrieMoteur.ts`, `docs/colorimetrie.md`) : tout nouvel appel au moteur le passe, sinon ses tenues l'ignorent. « Préparer sa valise » (`valise.ts`, `docs/valise.md`) choisit des pièces du dressing puis laisse le moteur composer les looks avec elles. La tenue du jour est DIVERSIFIÉE sur les cinq jours précédents (`diversite.ts`, `docs/diversite-tenues.md`) : `regen` tire plusieurs tenues du moteur — donc toutes compatibles avec la météo, l'occasion et les règles —, puis retient celle qui maximise score − pénalité de répétition ; ce que l'app a recommandé ces derniers jours est gardé sur l'appareil (`recommandationsRecentes.ts`). Ne jamais y remplacer une contrainte du moteur.

**Le centre de notifications** (12/11/2026, `centreNotifications.ts`, `notificationsStore.ts`, écran `notifications`) : ouvert par la cloche des pages majeures (`AppHeader`, là où est le calendrier). Une notification naît d'un événement réel — pièce ajoutée, look sauvegardé, valise enregistrée, pièce remplacée dans une tenue planifiée, alerte météo d'une tenue planifiée, prochaine information du profil, départ en valise dans les sept jours, mise à jour de l'app disponible dans le store (`miseAJour.ts`, table `versions_app`, migration 0065) — et porte une clé d'événement (`dedup_key`) : la noter deux fois ne fait rien. Gardée sur l'appareil, puis dans la table `notifications` (migration 0063) ; avant la migration, tout marche sur l'appareil. Un nouvel événement passe par `noterNotifications` et un constructeur de `centreNotifications.ts`.

Les valises (`state.valises`, `valises.ts`) remontent dans « Mes planifications » de Planifier avec les tenues planifiées. Les dérivés d'affichage (Journal, états de port, complétude du profil) sont des fonctions pures dans `selectors.ts` et `profile.ts`, testées.

**Données et Supabase.** Les accès passent par des modules dédiés (`dressing.ts`, `planifier.ts`, `premium.ts`, `generations.ts`, `auth.tsx`…). Sans les variables `NEXT_PUBLIC_SUPABASE_*`, l'app tourne en mode démo (`isSupabaseConfigured`). Les lectures échouent en douceur (`[]`, `null`, `"inconnu"`) et les paywalls échouent en ouvrant : un état inconnu n'applique aucune limite.

**Migrations SQL.** `supabase/migrations/` est exécuté À LA MAIN par la propriétaire du projet dans l'éditeur SQL : ne jamais supposer qu'une migration est appliquée. Montrer le SQL avant, collé dans la conversation. Une fonctionnalité qui dépend d'une nouvelle colonne doit fonctionner avant la migration : l'écriture de cette colonne reste isolée (jamais dans `itemToRow`, qui casserait toutes les sauvegardes) et son échec est signalé à l'écran.

## Conventions du projet

- Interface, commentaires et messages de commit en français. Les commentaires expliquent le POURQUOI et datent les arbitrages : les lire avant de modifier une règle.
- Aucune donnée inventée à l'écran : une section sans donnée ne s'affiche pas. Une phrase qui affirme qu'une donnée « sert à » quelque chose doit être vraie dans le code.
- Jamais de message morphologique négatif. Interdits : cacher, dissimuler, camoufler, corriger, défaut, grossir, amincir, peu flatteur. Aucune logique fondée sur la couleur de peau, la morphologie, l'âge ou le genre apparents. Seule exception, arbitrée le 24/11/2026 et limitée à la publicité : la tranche d'âge DÉCLARÉE (`ageMinimum.ts`, à la place de la date de naissance) refuse l'inscription sous 15 ans et ne montre aux 15-17 ans que des publicités non personnalisées ; aucune tenue, capsule ni suggestion n'en dépend. La colorimétrie passe par un questionnaire sur des traits déclarés, jamais par une photo (arbitré le 30/09/2026 ; l'analyse photo, un temps codée, a été retirée — cf. `docs/colorimetrie.md`).
- Design system : tokens de `src/app/globals.css` (ivoire, prune, encre chaude depuis le 10/12/2026 — palette prune et ivoire du site ; les tokens gardent leurs noms `cream`, `terracotta`, `ink`), Bodoni Moda pour les grands titres (fichiers servis par l'app, `src/app/fonts/`, depuis le 19/10/2026 ; Fraunces avant) (24 px pour un titre d'écran, second temps en italique terracotta), Manrope pour le reste. Depuis le 04/11/2026 (retour des testeurs sur la lisibilité) : les chiffres sont toujours en Manrope, même dans un titre (`--font-chiffres`, `layout.tsx`), et les titres de 18 px et moins sont en Manrope demi-gras (`t-titre-carte`, `t-titre-ligne`, `t-titre-vignette`) — pas de nouveau `font-serif` sous 19 px. Pas d'emoji dans l'interface.

## Rendu local dans l'environnement cloud

Le conteneur définit `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`, mais le réseau vers Supabase y est bloqué : les requêtes échouent et l'app s'affiche vide. Pour un rendu en mode démo : `env -u NEXT_PUBLIC_SUPABASE_URL -u NEXT_PUBLIC_SUPABASE_ANON_KEY npx next dev -p 3000`.
