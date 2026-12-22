#!/usr/bin/env bash
# Starts Piratenpack on Linux, macOS and in WSL.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

fail() { printf '\n  %s\n\n' "$@" >&2; exit 1; }
usage() {
  cat <<'TEXT'

  ./start.sh              Spiel mit beiden QR-Codes
  ./start.sh live         dasselbe, holt neue Commits von selbst und startet dann neu
  ./start.sh local        ohne Handys, nur auf diesem Rechner
  ./start.sh self-test    zwei Rennen mit simulierten Handys durch den echten Tunnel

TEXT
  exit 1
}

case "${1:-}" in
  '') ;;
  live | local | self-test) option="--$1"; shift; set -- "$option" "$@" ;;
  *) usage ;;
esac

node="$(command -v node || true)"
[ -n "$node" ] || fail 'Node.js fehlt. Das Spiel braucht Version 20 oder neuer, z. B. mit nvm:  nvm install --lts'
case "$node" in /mnt/[a-z]/*) fail 'Hier läuft das Node.js von Windows. Installiere es in der WSL selbst, z. B. mit nvm:  nvm install --lts' ;; esac
node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)' || fail "Node.js $(node --version) ist zu alt. Das Spiel braucht Version 20 oder neuer:  nvm install --lts"

# The packages contain programs for exactly this system. If Windows and WSL use the same folder, each needs its own packages.
state="$(uname -s)-$(uname -m) $(cksum < package-lock.json)"
if [ "$(cat node_modules/.ready 2>/dev/null || true)" != "$state" ]; then
  printf '\n  Die Pakete werden geladen …\n\n'
  npm ci --omit=dev --no-audit --no-fund
  printf '%s\n' "$state" > node_modules/.ready
fi

exec node node_modules/tsx/dist/cli.mjs src/server/main.ts "$@"
