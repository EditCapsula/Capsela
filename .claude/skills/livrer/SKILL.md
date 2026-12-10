---
name: livrer
description: Livrer une version de Capsela — vérifier la CI d'une PR, la merger, resynchroniser la branche de travail, lancer les builds iOS et Android, les surveiller jusqu'au bout, puis, si demandé, exporter le fichier Android (.aab). À utiliser quand la propriétaire écrit « Merge et lance les builds », « Lance les builds » ou « Exporte-moi la version Android ».
---

# Livrer une version de Capsela

Recette fixée le 03/12/2026, après des dizaines de livraisons faites à la main. Elle ne prend aucune décision à la place de la propriétaire : elle exécute ce qu'elle a demandé, dans cet ordre, et s'arrête au premier signal rouge.

Toutes les commandes passent par `gh api` (REST). `gh pr`, `gh run` et les autres commandes porcelaine sont refusées dans cet environnement.

## Ce que la demande déclenche

| Demande | Étapes |
| --- | --- |
| « Merge et lance les builds » | 1 → 2 → 2 bis → 3 → 4 → 5 |
| « Lance les builds » | 2 bis → 3 → 4 → 5 |
| « Exporte-moi la version Android » | 6 (après 4 si un build est en cours) |

Paramètres par défaut, à ne changer que sur demande explicite :
- version : `2.8` ;
- iOS : envoi à App Store Connect (`envoyer=true`) ;
- Android : piste `Test ouvert`, statut `Brouillon (à publier dans la Play Console)`.

## 1. Vérifier la PR

Utilise le script :

```bash
.claude/skills/livrer/verifier-pr.sh <numéro de PR>
```

Il attend la fin de la CI sur la tête de la branche (10 minutes au plus), puis affiche le résultat de chaque vérification et l'état de fusion.

**Arrêt** si une vérification n'est pas `success`, ou si l'état n'est pas `clean`. Dans ce cas : dire exactement ce qui bloque et proposer la correction, sans merger.

## 2. Merger et resynchroniser

```bash
BR=$(git branch --show-current)
SHA=$(git rev-parse origin/$BR)
gh api repos/EditCapsula/Capsela/pulls/<numéro>/merge -X PUT -f merge_method=merge -f sha=$SHA --jq '.merged'
git fetch -q origin main && git merge -q --ff-only origin/main && git push -q origin $BR
```

- Le `sha` garantit qu'on merge exactement ce que la CI a vérifié.
- Jamais de `--force`, jamais de rebase, jamais d'amend sur un commit déjà poussé.

## 2 bis. Rédiger les nouveautés

Ajouté le 10/12/2026, à la demande de la propriétaire : les builds 100 et 138 étaient partis sans texte, et TestFlight comme la Play Console attendaient qu'on le colle à la main.

1. Lister ce qui a changé depuis le dernier build Android réussi :

```bash
PREC=$(gh api "repos/EditCapsula/Capsela/actions/workflows/android-construire.yml/runs?status=success&event=workflow_dispatch&per_page=1" --jq '.workflow_runs[0].head_sha')
git fetch -q origin main && git log --no-merges --format='%s' "$PREC..origin/main"
```

2. Rédiger un texte en français, à partir de ces commits et de leurs messages :
   - **500 caractères au plus**, retours à la ligne compris (`scripts/publier-play.mjs` coupe au-delà sans prévenir) ;
   - tutoiement, une ligne par nouveauté, en commençant par « Nouveautés de la version <version> » ;
   - seulement ce que l'utilisatrice voit, sans nom de règle ni de fichier, sans emoji ;
   - rien qui ne soit vrai dans le code **et** dans les données : une fonctionnalité qui attend un SQL ou des visuels pas encore en place n'y figure pas, ou seulement pour ce qui marche déjà.
3. Compter les caractères (`python3 -c 'import sys; print(len(open(sys.argv[1]).read().strip()))' <fichier>`), puis **montrer le texte dans la conversation et attendre sa validation**. La propriétaire peut le corriger, ou répondre « sans nouveautés » : le champ part alors vide (TestFlight met son texte par défaut, la Play Console n'en met aucun).
4. Écrire le texte validé dans `nouveautes.txt`, dans le dossier de brouillon de la session (jamais dans le dépôt).

## 3. Lancer les builds

Le texte validé part dans les deux builds (`-F … =@fichier` lit la valeur dans le fichier, retours à la ligne compris) :

```bash
N=<dossier du brouillon>/nouveautes.txt
gh api repos/EditCapsula/Capsela/actions/workflows/ios-construire.yml/dispatches -X POST -f ref=main -f 'inputs[version]=2.8' -F 'inputs[envoyer]=true' -F "inputs[nouveautes]=@$N"
gh api repos/EditCapsula/Capsela/actions/workflows/android-construire.yml/dispatches -X POST -f ref=main -f 'inputs[version]=2.8' -f 'inputs[piste]=Test ouvert' -f 'inputs[statut]=Brouillon (à publier dans la Play Console)' -F "inputs[nouveautes]=@$N"
sleep 8
for w in ios-construire.yml android-construire.yml; do
  gh api "repos/EditCapsula/Capsela/actions/workflows/$w/runs?per_page=1" --jq '.workflow_runs[0] | "\(.id) \(.name) #\(.run_number) \(.status)"'
done
```

Noter les deux identifiants d'exécution et les numéros de build : ils figurent dans le compte rendu.

## 4. Surveiller

Lancer en arrière-plan (jamais de `sleep` au premier plan) :

```bash
.claude/skills/livrer/attendre-builds.sh <id iOS> <id Android>
```

Le script relance **une seule fois** le build iOS s'il est annulé faute de machine macOS (« not acquired by Runner »), puis attend la fin des deux. La notification de fin arrive d'elle-même : ne pas la sonder.

Un build en échec réel : lire le journal de l'étape fautive (`gh api repos/EditCapsula/Capsela/actions/runs/<id>/jobs`, puis `.../actions/jobs/<job>/logs`) et en donner la cause, sans relancer.

## 5. Rendre compte

Un tableau, puis ce qu'il reste à faire :

| Plateforme | Build | Où il est | Ce qu'il reste à faire |
| --- | --- | --- | --- |
| iOS | n° … | App Store Connect, puis TestFlight | Le soumettre |
| Android | n° … | Play Console, « Test ouvert », brouillon | « Examiner la release » |

Dire si les nouveautés sont parties avec les builds, ou si le champ est parti vide.

Rappeler une fois : annoncer la version dans Administration › Versions quand elle est disponible sur le store (c'est ce qui envoie la notification « mise à jour disponible »).

## 6. Exporter le fichier Android

```bash
.claude/skills/livrer/exporter-aab.sh <id Android> <dossier du brouillon>
```

- Le script télécharge l'artefact, en extrait `bundle/release/app-release.aab` avec `python3 -I`, et le dépose sous le nom `capsela-<version>-<build>.aab`.
- Envoyer le fichier avec `SendUserFile` (`display: "attach"`).
- Le fichier ne doit jamais être commité : le déposer dans le dossier de brouillon de la session, jamais dans le dépôt.

**Si le téléchargement est refusé par le proxy** (« no rule or network setting allows this host ») : l'artefact est stocké sur un hôte `productionresultssaN.blob.core.windows.net` pas encore autorisé.
1. `get_environment`.
2. `update_environment` avec `add_allowed_hosts` égal à cet hôte exact.
3. Relancer le script.

L'environnement « Capsela » garde l'hôte pour les sessions suivantes.

## Ce que cette recette ne fait jamais

- Merger une PR dont la CI n'est pas verte, ou qui a un conflit.
- Publier en production, ou changer la piste ou le statut sans demande.
- Exécuter une migration SQL : elles se montrent et la propriétaire les lance.
- Répondre sur un état qu'on n'a pas lu : chaque chiffre du compte rendu vient d'un appel `gh api`.
