# Administration du catalogue

Demandée le 01/12/2026 : « pour ne plus être dépendante de toi sur le développement », en commençant par le catalogue.

## Accès

- Migration `0070_administration_catalogue.sql`, à exécuter à la main.
- Un compte devient administrateur quand il est inscrit dans la table `administrateurs`. Une ligne par compte, ajoutée dans l'éditeur SQL, avec l'adresse tapée par la propriétaire : elle n'est jamais écrite dans le code.

  ```sql
  insert into public.administrateurs (user_id)
  select id from auth.users where email = 'ADRESSE_DU_COMPTE'
  on conflict do nothing;
  ```

- L'entrée « Administration » du Profil n'apparaît que pour ces comptes (`est_administrateur()`). L'écran revérifie l'accès à l'ouverture, et la base refuse toute écriture d'un autre compte (règles de la migration 0070).

## Organisation

Depuis le 10/12/2026, l'écran est rangé en modules (cf. `docs/administration-refonte.md`) : Vue d'ensemble, Pièces, Comptes, Textes et aide,
Versions, Suivi technique. Les modules de pilotage lisent la migration `0072_administration_pilotage.sql` (lecture seule).

## Ce que l'écran permet

| Onglet | Action | Où c'est écrit |
| --- | --- | --- |
| Pièces | Chercher une pièce par nom ou par numéro, filtrer tout le catalogue (catégorie, genre, style, saison, occasion, formalité, image, lien partenaire, gelée ou proposée), 50 pièces à la fois | lecture de `vestiaire_universel`, par pages de 1 000 (`lireCatalogueAdmin`, `adminCatalogueFiltres.ts`) |
| Pièces | Exporter la liste filtrée en CSV (point-virgule, UTF-8, lisible par Excel ; dans l'app, par la feuille de partage) | aucune écriture (`csvDuCatalogue`, `exportFichier.ts`) |
| Pièces | Modifier nom, genre, couleur, formalité, manches, longueur, styles, saisons, occasions, lien d'affiliation | `vestiaire_universel` (colonnes de `COLONNES_MODIFIABLES` seulement) |
| Pièces | Régénérer l'image (payant, avec confirmation) | fonction `generate-catalog-image`, `force_regenerate` |
| Pièces | Revenir à une image précédente | `url_image`, adresse lue dans le journal |
| Pièces | Lire les modifications | `journal_catalogue` |
| Versions | Annoncer la version publiée sur Google Play ou l'App Store | `versions_app` (déclenche la notification de mise à jour) |
| Textes | Modifier, ajouter ou masquer les astuces de l'écran de chargement et les questions du centre d'aide | `textes_app` (migration 0071) |

Les valeurs proposées sont celles que le moteur lit déjà (`adminCatalogueValeurs.ts`) : les neuf styles, les quatre saisons, les occasions, les cinq niveaux de formalité, les manches, les longueurs et la palette. Une valeur déjà en base que la liste ne connaît pas (`festive`, `vacances`, un style ancien) n'est jamais effacée. Elle est affichée sous « Conservées telles quelles » et réécrite à l'identique.

## Ce qui n'est pas ouvert, volontairement

- Créer ou supprimer une pièce.
- Changer sa catégorie ou son type : son image et ses règles en dépendent.
- Modifier les capsules des styles.
- Masquer une pièce (`frozen`).

## Journal

- **Déclencheur** : `noter_modification_catalogue` garde l'avant et l'après de chaque modification faite par un compte connecté. Les écritures de la clé secrète (workflows, scripts) n'y figurent pas.
- **Régénération d'image** : elle passe par la fonction serveur, que le déclencheur ne voit pas. L'écran la note lui-même, avec l'ancienne et la nouvelle adresse.
- **Ancienne image** : une régénération ne supprime pas l'ancien fichier du stockage. Elle reste donc récupérable.

## À savoir

- **Prise en compte** : une modification vaut pour les sessions suivantes, car l'app relit le catalogue à son lancement.
- **Avant la migration** : sans la migration 0070, l'entrée n'apparaît pour personne et rien ne peut s'écrire.

## Les textes (03/12/2026)

- **Migration** : `0071_textes_app.sql`, à exécuter à la main après la 0070. Elle crée `textes_app` et y recopie les textes d'aujourd'hui (`astuces.ts`, `centreAide.ts`).
- **Lecture** : ouverte à tous pour les lignes affichées, car l'écran de chargement passe avant la connexion. Un administrateur voit aussi les lignes masquées.
- **Écriture** : ajout et modification par un administrateur. Pas de suppression : une ligne se masque et reste récupérable.
- **Prise en compte** : l'app relit la table à chaque lancement et la garde sur l'appareil. L'écran de chargement montre donc une astuce modifiée au lancement suivant ; le centre d'aide, dès sa réouverture.
- **Repli** : avant la migration, hors ligne au premier lancement, ou quand aucune ligne d'un type n'est affichée, l'app montre les textes écrits dans son code.
- **Variable** : `{generations}` est remplacé par la limite gratuite d'« Autre tenue » (`GENERATIONS_GRATUITES_PAR_JOUR`), pour que la réponse suive la règle du code.
- **Anglais** : une astuce peut recevoir sa version anglaise. Le centre d'aide reste en français.

## Pièces partenaires (11/12/2026)

Demandé : « dans l'administration j'aimerais voir les pièces des partenaires et où elles s'affichent ». Module « Pièces partenaires »
(groupe Catalogue, `src/components/admin/AdminPartenaires.tsx`, logique pure et testée dans `src/lib/adminPartenaires.ts`) :

- les écrans de l'app qui montrent un lien partenaire (tenue du jour, fiche d'une suggestion de la capsule, « Suggestion Capsela » au
  remplacement d'une pièce, fiche d'une pièce et « Des tenues avec cette pièce », édition des fêtes), toujours avec « Lien partenaire »
  et seulement tant que la pièce est en stock ;
- par marque (déduite du lien Awin, `marquesPartenaires.ts`) : chaque pièce, son état (en stock, épuisée, gelée) et les capsules de
  référence où elle entre — celles que l'app compose pour un profil d'un seul style, sans couleurs, colorimétrie ni silhouette, à la
  météo type de chaque saison (`computeDefaultCapsule`, stratégie de production). Une pièce s'ouvre dans le module Pièces.
- Aucune donnée d'affichage ni de clic : l'app n'en enregistre pas, l'écran le dit.
- « Pourquoi ? » (12/12/2026) : pour chaque style que la pièce déclare et chaque saison, ce qui l'écarte de la capsule de référence —
  pièce de l'autre genre, hors saison (la capsule prend les pièces printemps-été ou automne-hiver), bornes de température, maille
  fermée l'été, ou battue dans sa famille, avec les pièces retenues (hors bloc sport). Même calcul que la capsule
  (`raisonHorsCapsule`, `capsule.ts`), vérifié par un test.

## Édition fêtes (11/12/2026)

Demandé : « tu fais l'administration aussi », après le parcours Fêtes. Module « Édition fêtes » (groupe Contenus,
`src/components/admin/AdminFetes.tsx`, logique pure et testée dans `src/lib/adminFetes.ts`), qui lit le catalogue entier, gelées
comprises, avec les MÊMES règles que l'écran (`editionFetes.ts`) :

- l'état de l'édition : l'interrupteur `EDITION_FETES_ACTIVE` et la période (1er décembre – 2 janvier) ; elle se règle dans le code ;
- pour le genre choisi : si « Oui, à fond ! » est proposé par le catalogue (un pull de Noël à motifs visible) ;
- la couverture par style : les pièces visibles que l'édition peut proposer, par ambiance, les pulls de Noël discrets et à fond, et les
  pièces gelées à part — un zéro en couleur signale un manque ;
- la liste des pièces de fête, filtrée (pulls de Noël, chaque ambiance, gelées) ; une pièce s'ouvre dans le module Pièces, où l'on peut
  la dégeler après validation de son visuel.
- Aucun chiffre d'usage de l'édition : l'app n'en enregistre pas.

## Moteur : le bac à sable des règles (17/12/2026)

Module « Moteur » (`AdminMoteur.tsx`, `adminBacASable.ts`), en lecture seule. Un scénario (genre, style, occasion, température,
pluie, saison de capsule) et ce que le moteur de l'app en fait sur le vrai catalogue, pièces gelées exclues, pour une personne sans
dressing : la capsule, jusqu'à six tenues distinctes (« Autres tirages » pour la suite), la formalité obtenue et ce que le moteur a dû
relâcher (formalité abaissée, occasion élargie), ou pourquoi il n'y a aucune tenue. « Pourquoi pas cette pièce ? » donne, pour une
pièce, la raison de son absence de la capsule (la même que « Pourquoi ? » des pièces partenaires). Aucune règle ne se modifie d'ici.

