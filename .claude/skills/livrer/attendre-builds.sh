#!/usr/bin/env bash
# Surveille les builds iOS et Android jusqu'à leur fin. Relance une seule fois le build iOS annulé faute de machine macOS.
# Usage : attendre-builds.sh <id d'exécution iOS> <id d'exécution Android>. À lancer en arrière-plan.
set -uo pipefail
IOS="${1:?id iOS attendu}"
AND="${2:?id Android attendu}"
REPO=repos/EditCapsula/Capsela
RELANCE=0
for _ in $(seq 1 90); do
  I=$(gh api "$REPO/actions/runs/$IOS" --jq '"\(.status):\(.conclusion)"')
  A=$(gh api "$REPO/actions/runs/$AND" --jq '"\(.status):\(.conclusion)"')
  echo "iOS $I · Android $A"
  # Sans machine macOS, GitHub annule le job mais classe parfois l'exécution en « failure » (11/12/2026, build iOS 106 : « The job was
  # not acquired by Runner of type hosted ») : un job « construire » annulé compte alors comme une exécution annulée.
  if [ "$I" = "completed:failure" ] && [ "$(gh api "$REPO/actions/runs/$IOS/jobs" --jq '[.jobs[] | select(.name=="construire") | .conclusion][0]')" = "cancelled" ]; then
    I="completed:cancelled"
  fi
  if [ "$I" = "completed:cancelled" ] && [ "$RELANCE" = "0" ]; then
    echo "iOS annulé : relance unique (souvent faute de machine macOS)."
    gh api "$REPO/actions/runs/$IOS/rerun" -X POST >/dev/null && RELANCE=1
    sleep 60
    continue
  fi
  case "$I $A" in *in_progress*|*queued*|*waiting*|*requested*|*pending*) sleep 60 ;; *) break ;; esac
done
for id in "$IOS" "$AND"; do
  gh api "$REPO/actions/runs/$id" --jq '"\(.name) #\(.run_number) : \(.status) \(.conclusion)"'
done
