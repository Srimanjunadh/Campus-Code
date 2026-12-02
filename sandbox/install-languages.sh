#!/usr/bin/env bash
# Installs into the running Piston sandbox the languages Campus Code teaches. Run once,
# after `docker compose -f sandbox/docker-compose.yml up -d`. It downloads roughly 2 GB and
# takes several minutes; it is safe to run again, which reinstalls nothing already present.
#
#   bash sandbox/install-languages.sh
#
# The versions here are the ones lib/runner.mjs asks Piston for. If you install different
# ones, change them in both places, or Piston will answer "runtime is unknown".
set -euo pipefail

PISTON="${PISTON_URL:-http://127.0.0.1:2000}"

LANGUAGES=(
  'python 3.12.0'
  'c 10.2.0'
  'c++ 10.2.0'
  'java 15.0.2'
  'javascript 20.11.1'
  'typescript 5.0.3'
)

echo "Waiting for the sandbox at $PISTON ..."
for _ in $(seq 1 60); do
  if curl -fsS "$PISTON/api/v2/runtimes" >/dev/null 2>&1; then break; fi
  sleep 2
done
curl -fsS "$PISTON/api/v2/runtimes" >/dev/null || {
  echo "The sandbox is not answering. Is the container running?" >&2
  exit 1
}

for entry in "${LANGUAGES[@]}"; do
  language="${entry% *}"
  version="${entry##* }"
  printf 'installing %-12s %s ... ' "$language" "$version"
  # --form-string, because a language name must never be read as a file reference.
  if curl -fsS -X POST "$PISTON/api/v2/packages" \
       -H 'Content-Type: application/json' \
       --data-binary "{\"language\":\"$language\",\"version\":\"$version\"}" >/dev/null; then
    echo 'done'
  else
    echo 'FAILED (see the container log)'
  fi
done

echo
echo 'Installed runtimes:'
curl -fsS "$PISTON/api/v2/runtimes" | sed 's/},{/}\n{/g'
echo
echo "Now set PISTON_URL=$PISTON in .env and restart Campus Code."
