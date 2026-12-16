# Refonte de l'administration — audit et architecture cible

Brief du 10/12/2026 (« Refonte et évolution de l'administration Capsela »), étapes 1 et 2 : l'existant, puis l'organisation proposée.
Rien n'est construit tant que les arbitrages de la fin ne sont pas rendus.

## 1. Audit de l'existant

### Accès

- Un compte est administrateur s'il figure dans `administrateurs` (migration 0070, ajout à la main). `est_administrateur()` le dit.
- Le site est un export statique (`output: "export"`, Capacitor) : **pas de serveur Next.js**. La vérification « côté serveur » est donc
  celle de la base : règles RLS et fonctions `security definer` qui appellent `est_administrateur()`. C'est déjà le cas pour toutes
  les écritures de l'administration (0070, 0071). L'entrée du Profil n'est qu'un confort d'affichage.

### Écran actuel (`AdminCatalogueScreen.tsx`, `AdminTextes.tsx`, `adminCatalogue.ts`)

| Onglet | Ce qui marche | Données |
| --- | --- | --- |
| Pièces | recherche par nom ou numéro, fiche, modification des colonnes de `COLONNES_MODIFIABLES`, régénération d'image (payante, confirmée), retour à une image précédente, journal | `vestiaire_universel`, `journal_catalogue`, fonction `generate-catalog-image` |
| Versions | version publiée par plateforme (déclenche la notification de mise à jour) | `versions_app` |
| Textes | astuces de chargement et questions du centre d'aide, FR et EN, visibles ou masquées | `textes_app` |

Volontairement fermé le 01/12/2026 (`docs/administration.md`) : créer ou supprimer une pièce, changer sa catégorie ou son type, modifier
les capsules, masquer une pièce (`frozen`).

### Ce que la base contient, et ce qu'un administrateur peut en lire aujourd'hui

| Besoin du brief | Source existante | Lisible par l'admin aujourd'hui ? |
| --- | --- | --- |
| Utilisateurs, inscriptions | `auth.users`, `profiles` | Non : RLS « chacun ses lignes » |
| Utilisateurs actifs | `auth.users.last_sign_in_at`, `generation_quota.jour` | Non |
| Pièces du catalogue | `vestiaire_universel` (`frozen`) | Oui |
| Tenues générées | `generation_quota.utilisees` (par compte et par jour ; les tirages de la tenue du jour restent sur l'appareil) | Non |
| Tenues portées | `outfit_history` | Non |
| Looks, planifications, valises | `saved_looks`, `planned_outfits`, `valises` | Non |
| Abonnés Premium | `premium_access` (`actif`, `source`, `expire_le`) | Non |
| Dressing par compte | `dressing_items` | Non |
| Coûts et erreurs de génération d'images | `image_generation_logs` (`success`, `error`, `estimated_cost`) | Non (table privée, 0027) |
| Appels aux fonctions IA | `edge_usage` | Non |
| Historique des modifications | `journal_catalogue` (catalogue seulement) | Oui |
| Clics sortants, revenus affiliés | **aucune table** | — |
| Feature flags | **aucune table** (les interrupteurs sont des constantes, ex. `EDITION_FETES_ACTIVE`) | — |
| Textes de l'interface (boutons, erreurs, onboarding) | **dans le code** (`src/lib/traductions/en.ts`, le français est le texte source) | — |
| Pondérations du moteur | **dans le code** (`computeLookScore`, `morphoFit`, `morphoVigilance`, bonus de l'édition fêtes…) | — |

## 2. Architecture cible

Navigation par modules (barre latérale sur ordinateur, liste de modules puis sous-écrans sur téléphone), recherche globale sur les
pièces, les textes et les comptes. Chaque module : titre, une phrase de fonction, filtres utiles, état vide dessiné.

| Module | Existant | À améliorer | À créer | Dépend de |
| --- | --- | --- | --- | --- |
| 1. Vue d'ensemble | — | — | comptes, actifs 7/30 j, pièces, tenues générées, portées, Premium, inscriptions par semaine, conversion Premium | **migration A** |
| 2. Catalogue · Pièces | recherche, fiche, édition, images, journal | filtres (catégorie, sous-type, saison, couleur, statut), pagination, export CSV | création, activation/désactivation, import CSV | **arbitrage 3** |
| 2. Catalogue · Catégories, couleurs, saisons | listes en code (`adminCatalogueValeurs.ts`) | consultation | — | — |
| 3. Utilisateurs | — | — | liste paginée, fiche (dates, abonnement, nb de pièces, dernière activité) | **migration A**, **arbitrage 2** |
| 4. Intelligence mode | — | — | consultation des règles et pondérations, bac à sable (un profil, une météo, une occasion → les tenues et leur score) | **arbitrage 4** |
| 5. Contenus · Textes, aide, astuces | `textes_app` | recherche, filtres langue/type, traductions manquantes | — | — |
| 5. Contenus · Traductions de l'interface | `en.ts` | consultation, clés sans traduction | édition | **arbitrage 5** |
| 5. Contenus · Guides, FAQ, inspirations | FAQ dans `textes_app` | — | nouveaux types dans `textes_app` (pas de nouvelle table) | migration B |
| 6. Application · Versions | `versions_app` | historique | — | — |
| 6. Application · Fonctionnalités | constantes du code | — | table `reglages_app` (flags) lue au lancement, repli sur la constante | migration B |
| 7. Business · Premium | `premium_access` | — | abonnés actifs par source, attribution manuelle (`source = 'manuel'`, déjà prévue) | migration A |
| 7. Business · Affiliation | liens `affiliate_url` des pièces | liste des partenaires et des pièces liées | clics sortants : à collecter d'abord | **arbitrage 6** |
| 8. Monitoring | `journal_catalogue` | — | erreurs et coûts de génération d'images, appels IA par jour, administrateurs | migration A |

### Migration A, lecture seule (à montrer avant exécution)

Des fonctions `security definer`, chacune commençant par `if not est_administrateur() then raise exception`, qui ne renvoient que des
**agrégats** ou des lignes réduites, sans écriture : `admin_statistiques()`, `admin_inscriptions(semaines)`, `admin_utilisateurs(page,
recherche)`, `admin_utilisateur(id)`, `admin_generations_images(jours)`. Aucune table nouvelle, aucune donnée modifiée. Avant la
migration, chaque module dit qu'il attend la migration, sans chiffre.

### Migration B (plus tard)

`reglages_app` (feature flags), types supplémentaires dans `textes_app` (guides, inspirations, entretien), éventuellement
`clics_affiliation`. Chacune justifiée au moment de la construire.

## 3. Arbitrages demandés

1. **Ordre** : navigation + Vue d'ensemble + Utilisateurs (migration A) d'abord, puis Catalogue, Textes, Versions, puis le reste.
2. **Utilisateurs, confidentialité** : afficher l'identifiant (abrégé), les dates, l'abonnement et des nombres — sans adresse e-mail, nom,
   ville ni morphologie. L'e-mail seulement sur la fiche, à la demande ?
3. **Catalogue** : rouvrir la création de pièce et le gel/dégel depuis l'écran (fermés le 01/12/2026) ? Une pièce créée y naîtrait
   gelée, comme celles d'aujourd'hui.
4. **Moteur** : les pondérations sont des constantes du code, lues par le moteur à chaque tenue. Les rendre modifiables depuis la base
   change le moteur et toutes ses mesures (règle d'audit). Proposition : consultation + bac à sable d'abord ; la modification, règle par
   règle, seulement après mesure avant/après.
5. **Traductions de l'interface** : elles vivent dans le code et partent avec chaque build. Les éditer depuis l'administration
   demanderait de les charger depuis la base au lancement. Consultation seule pour l'instant ?
6. **Affiliation** : aucun clic sortant n'est enregistré aujourd'hui. Commencer à les compter (table + appel au clic) ?

## 4. Construit le 10/12/2026 (lot 1)

Arbitré le même jour (« go pour l'administration ») : l'ordre proposé, la fiche sans donnée personnelle, le moteur et les traductions
en consultation plus tard.

- Navigation par modules (`AdminCatalogueScreen.tsx`) : liste des modules avec leur domaine et leur fonction, recherche globale (pièce
  par nom ou numéro, compte par début d'identifiant). Une seule colonne, aussi sur ordinateur : l'app garde sa largeur de téléphone.
- **Vue d'ensemble**, **Comptes** (liste paginée par 25, fiche), **Suivi technique** (images, erreurs, appels IA, administrateurs) :
  `components/admin/AdminPilotage.tsx`, `lib/adminPilotage.ts`, migration `0072_administration_pilotage.sql`.
- Pièces, Textes et aide, Versions : les écrans existants, inchangés, rangés dans leurs modules.
- Avant la migration 0072, chaque module de pilotage affiche « Migration à exécuter » et aucun chiffre.

Lot 2, construit le 16/12/2026 : filtres, pagination et export CSV du catalogue (module Pièces). Reste : consultation du moteur avec bac à sable, puis les modules qui demandent
de nouvelles données (fonctionnalités, affiliation).
