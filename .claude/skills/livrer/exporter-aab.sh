#!/usr/bin/env bash
# Télécharge l'artefact d'un build Android et en extrait le .aab, nommé capsela-<version>-<build>.aab.
# Usage : exporter-aab.sh <id d'exécution Android> <dossier de destination (brouillon de session, jamais le dépôt)>.
set -euo pipefail
RUN="${1:?id Android attendu}"
DEST="${2:?dossier de destination attendu}"
REPO=repos/EditCapsula/Capsela
ART=$(gh api "$REPO/actions/runs/$RUN/artifacts" --jq '.artifacts[0] | "\(.id) \(.name)"')
ID=${ART%% *}
NOM=${ART#* }
TRAVAIL=$(mktemp -d)
trap 'rm -rf "$TRAVAIL"' EXIT
if ! gh api "$REPO/actions/artifacts/$ID/zip" > "$TRAVAIL/artefact.zip"; then
  echo "Téléchargement refusé : si le proxy refuse un hôte productionresultssaN.blob.core.windows.net, l'ajouter à l'environnement (SKILL.md, étape 6)." >&2
  exit 1
fi
mkdir -p "$DEST"
python3 -I -c '
import sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
aab = [n for n in z.namelist() if n.endswith(".aab")]
if not aab:
    sys.exit("Aucun .aab dans l artefact.")
open(sys.argv[2], "wb").write(z.read(aab[0]))
print(sys.argv[2], len(z.read(aab[0])), "octets")
' "$TRAVAIL/artefact.zip" "$DEST/$NOM.aab"
