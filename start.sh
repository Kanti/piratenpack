#!/usr/bin/env bash
# Startet Piratenpack unter Linux, macOS und in der WSL.
#
#   ./start.sh               Spiel mit beiden QR-Codes
#   ./start.sh live          dasselbe, holt neue Commits von selbst und startet dann neu
#   ./start.sh lokal         ohne Handys, nur auf diesem Rechner
#   ./start.sh selbsttest    zwei Rennen mit simulierten Handys durch den echten Tunnel
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

fehler() { printf '\n  %s\n\n' "$@" >&2; exit 1; }

case "${1:-}" in
  '') ;;
  live | lokal | selbsttest) wahl="--$1"; shift; set -- "$wahl" "$@" ;;
  *) sed -n '2,8s/^# \{0,1\}//p' "$0"; exit 1 ;;
esac

node="$(command -v node || true)"
[ -n "$node" ] || fehler 'Node.js fehlt. Das Spiel braucht Version 20 oder neuer, z. B. mit nvm:  nvm install --lts'
case "$node" in /mnt/[a-z]/*) fehler 'Hier läuft das Node.js von Windows. Installiere es in der WSL selbst, z. B. mit nvm:  nvm install --lts' ;; esac
node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)' || fehler "Node.js $(node --version) ist zu alt. Das Spiel braucht Version 20 oder neuer:  nvm install --lts"

# Die Pakete enthalten Programme für genau dieses System. Wer denselben Ordner unter Windows und in der WSL benutzt, braucht sie neu.
stand="$(uname -s)-$(uname -m) $(cksum < package-lock.json)"
if [ "$(cat node_modules/.fertig 2>/dev/null || true)" != "$stand" ]; then
  printf '\n  Die Pakete werden geladen …\n\n'
  npm ci --omit=dev --no-audit --no-fund
  printf '%s\n' "$stand" > node_modules/.fertig
fi

exec node node_modules/tsx/dist/cli.mjs src/server/main.ts "$@"
