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

## Ce que l'écran permet

| Onglet | Action | Où c'est écrit |
| --- | --- | --- |
| Pièces | Chercher une pièce par nom ou par numéro | lecture de `vestiaire_universel` |
| Pièces | Modifier nom, genre, couleur, formalité, manches, longueur, styles, saisons, occasions, lien d'affiliation | `vestiaire_universel` (colonnes de `COLONNES_MODIFIABLES` seulement) |
| Pièces | Régénérer l'image (payant, avec confirmation) | fonction `generate-catalog-image`, `force_regenerate` |
| Pièces | Revenir à une image précédente | `url_image`, adresse lue dans le journal |
| Pièces | Lire les modifications | `journal_catalogue` |
| Versions | Annoncer la version publiée sur Google Play ou l'App Store | `versions_app` (déclenche la notification de mise à jour) |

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
