#!/usr/bin/env bash
# Attend la fin de la CI sur la tête de la PR, puis affiche le résultat de chaque vérification et l'état de fusion.
# Usage : verifier-pr.sh <numéro de PR>. Code de sortie 0 seulement si tout est vert et la PR fusionnable sans conflit.
set -euo pipefail
PR="${1:?numéro de PR attendu}"
REPO=repos/EditCapsula/Capsela
SHA=$(gh api "$REPO/pulls/$PR" --jq '.head.sha')
for _ in $(seq 1 20); do
  ETATS=$(gh api "$REPO/commits/$SHA/check-runs" --jq '[.check_runs[] | .status] | join(",")')
  case "$ETATS" in *in_progress*|*queued*|"") sleep 30 ;; *) break ;; esac
done
gh api "$REPO/commits/$SHA/check-runs" --jq '.check_runs[] | "\(.name) : \(.status) \(.conclusion)"'
ETAT=$(gh api "$REPO/pulls/$PR" --jq '"\(.mergeable) \(.mergeable_state)"')
echo "Fusion : $ETAT"
ROUGES=$(gh api "$REPO/commits/$SHA/check-runs" --jq '[.check_runs[] | select(.conclusion != "success")] | length')
[ "$ROUGES" = "0" ] && [ "$ETAT" = "true clean" ]
