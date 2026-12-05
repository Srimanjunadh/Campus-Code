#!/usr/bin/env bash
# Installs into the running Piston sandbox the languages SmartCompile teaches. Run once,
# after `docker compose -f sandbox/docker-compose.yml up -d`. It downloads roughly 2 GB and
# takes several minutes; it is safe to run again, which reinstalls nothing already present.
#
#   bash sandbox/install-languages.sh
#
# Two sets of names are in play, and mixing them up gets you a 404:
#
#   * PACKAGES are what you install, below. One package can carry several languages:
#     gcc 10.2.0 brings C, C++, D and Fortran, and node 20.11.1 brings JavaScript.
#   * RUNTIMES are what you then run code with, and are what lib/runner.mjs asks for:
#     c, c++, java, javascript, python, typescript. `curl $PISTON/api/v2/runtimes` lists
#     the ones installed; the versions there must match the ones in lib/runner.mjs, or
#     Piston answers "runtime is unknown".
#
# To see every package available: curl $PISTON/api/v2/packages
set -euo pipefail

PISTON="${PISTON_URL:-http://127.0.0.1:2000}"

# package version          # the runtimes it provides
PACKAGES=(
  'python 3.12.0'          # python
  'gcc 10.2.0'             # c, c++ (and d, fortran, which are installed but unused)
  'java 15.0.2'            # java
  'node 20.11.1'           # javascript
  'typescript 5.0.3'       # typescript
)

# What lib/runner.mjs will ask for once the packages above are in. Checked at the end, so a
# silent mismatch between the two files is caught here rather than by a student mid-exam.
RUNTIMES=(
  'python 3.12.0' 'c 10.2.0' 'c++ 10.2.0' 'java 15.0.2'
  'javascript 20.11.1' 'typescript 5.0.3'
)

echo "Waiting for the sandbox at $PISTON ..."
for _ in $(seq 1 60); do
  if curl -fsS "$PISTON/api/v2/runtimes" >/dev/null 2>&1; then break; fi
  sleep 2
done
curl -fsS "$PISTON/api/v2/runtimes" >/dev/null || {
  echo "The sandbox is not answering. Is the container running?" >&2
  echo "  docker compose -f sandbox/docker-compose.yml ps" >&2
  exit 1
}

available="$(curl -fsS "$PISTON/api/v2/packages")"

for entry in "${PACKAGES[@]}"; do
  package="${entry% *}"
  version="${entry##* }"
  printf '%-12s %-10s ' "$package" "$version"

  # Asking for a package that is already there is an error, not a no-op, so it is skipped.
  # The index is one JSON array on one line, so the triple is matched as a whole.
  if printf '%s' "$available" |
       grep -q "\"language\":\"$package\",\"language_version\":\"$version\",\"installed\":true"; then
    echo 'already installed'
    continue
  fi

  # --data-binary, because a package name must never be read as a file reference.
  if curl -fsS -X POST "$PISTON/api/v2/packages" \
       -H 'Content-Type: application/json' \
       --data-binary "{\"language\":\"$package\",\"version\":\"$version\"}" >/dev/null; then
    echo 'installed'
  else
    echo "FAILED — is it in \`curl $PISTON/api/v2/packages\`?"
  fi
done

echo
installed="$(curl -fsS "$PISTON/api/v2/runtimes")"
missing=0
for entry in "${RUNTIMES[@]}"; do
  language="${entry% *}"
  version="${entry##* }"
  # The runtime list is one JSON array on one line, so each entry is matched as a pair.
  if printf '%s' "$installed" | grep -q "\"language\":\"$language\",\"version\":\"$version\""; then
    printf '  %-12s %-10s ok\n' "$language" "$version"
  else
    printf '  %-12s %-10s MISSING\n' "$language" "$version"
    missing=$((missing + 1))
  fi
done

if [ "$missing" -gt 0 ]; then
  echo
  echo "$missing of the runtimes SmartCompile asks for are not installed. Submissions in" >&2
  echo "those languages will fall through to whatever else is configured." >&2
  exit 1
fi

echo
echo "All six runtimes are installed. Now set PISTON_URL=$PISTON in .env and restart"
echo "SmartCompile. /api/health will report the sandbox it is using."
