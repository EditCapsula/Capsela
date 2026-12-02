# Publier la version Android sans télécharger le fichier

Depuis le 02/12/2026, le build Android (« Android — construire l'app pour Google Play ») peut envoyer lui-même le `.aab` dans la Play Console. Le fichier n'est plus à télécharger ni à importer.

L'envoi est fait par `scripts/publier-play.mjs`, notre propre script, sans dépendance, qui appelle l'API officielle Google Play Developer. Aucune action GitHub tierce ne reçoit la clé.

## Mise en place, une seule fois

Il faut un **compte de service** Google : une identité technique, gratuite, à qui la Play Console donne le droit de publier des versions de test.

### 1. Créer le compte de service (Google Cloud)

1. Ouvre https://console.cloud.google.com avec le compte Google de la Play Console.
2. Choisis un projet, ou crée-le (« Nouveau projet », par exemple `capsela-publication`).
3. Menu **API et services → Bibliothèque** : cherche « Google Play Android Developer API », puis **Activer**.
4. Menu **IAM et administration → Comptes de service → Créer un compte de service** :
   - nom : `publication-play` ;
   - **Créer et continuer** ;
   - aucun rôle à donner ici ;
   - **OK**.
5. Ouvre le compte créé, onglet **Clés → Ajouter une clé → Créer une clé → JSON**. Un fichier `.json` se télécharge.
   - C'est un **secret** : ne l'envoie à personne et ne le mets pas dans le dépôt.
   - Si Google refuse la création de clé (« Service account key creation is disabled »), c'est une règle de sécurité de ton organisation Google Cloud : écris-moi l'erreur.
6. Note l'adresse du compte, de la forme `publication-play@<projet>.iam.gserviceaccount.com`.

### 2. Donner l'accès dans la Play Console

1. https://play.google.com/console → **Utilisateurs et autorisations → Inviter de nouveaux utilisateurs**.
2. Adresse e-mail : celle du compte de service (étape 1.6).
3. Onglet **Autorisations des applications → Ajouter une application** : Capsela. Coche au minimum :
   - **Publier des applications sur des canaux de test** ;
   - **Gérer les canaux de test et modifier la liste des testeurs**.
4. **Inviter l'utilisateur**, puis confirme. La production n'est pas nécessaire : le workflow ne publie jamais en production.

L'accès peut mettre quelques minutes, parfois quelques heures, à s'appliquer chez Google.

### 3. Ranger la clé dans GitHub

1. Sur GitHub, dépôt Capsela : **Settings → Secrets and variables → Actions → New repository secret**.
2. Nom : `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.
3. Valeur : ouvre le fichier `.json` avec un éditeur de texte et colle **tout** son contenu, des accolades d'ouverture à celles de fermeture.
4. **Add secret**. Tu peux ensuite supprimer le fichier de ton ordinateur ; s'il le faut, une nouvelle clé se recrée à l'étape 1.5.

## À chaque nouvelle version

1. GitHub → **Actions → Android — construire l'app pour Google Play → Run workflow**.
2. Choisis :
   - **Nom de version** : par exemple `2.8` ;
   - **Piste** : Test ouvert (par défaut), Test fermé, Test interne, ou Aucune (le fichier reste seulement à télécharger, comme avant) ;
   - **Statut** :
     - *Brouillon* (par défaut) : la release attend dans la Play Console, où « Examiner la release » la publie ;
     - *Publiée* : elle part directement en examen chez Google ;
   - **Nouveautés** (facultatif) : le texte affiché aux testeurs, en français, 500 caractères au plus.
3. **Run workflow**. En fin d'exécution, un message indique la piste et le statut de la release.

Une fois la version disponible sur Google Play, annonce-la dans l'app : **Profil → Administration → Versions**. C'est ce qui déclenche la notification « mise à jour disponible ».

## Si l'envoi échoue

Le fichier `.aab` reste téléchargeable dans les artefacts de l'exécution : il est archivé avant l'envoi. Le message d'erreur dit ce que Google a répondu.

| Erreur | Cause probable |
| --- | --- |
| « Google a refusé la clé du compte de service » | Clé mal collée, ou compte de service supprimé |
| 403 | Le compte de service n'est pas encore invité dans la Play Console, ou ses droits ne couvrent pas les pistes de test |
| « Version code … has already been used » | Ce numéro a déjà été envoyé : relance le build, qui prendra le numéro suivant |
