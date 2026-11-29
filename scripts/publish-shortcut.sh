#!/usr/bin/env bash
# Entry point for the GNOME keyboard shortcut. Runs with no terminal, so:
# find Node ourselves, log everything, and let publish.ts --ui show dialogs.
set -u

repo="$(cd "$(dirname "$0")/.." && pwd)"
log="${XDG_STATE_HOME:-$HOME/.local/state}/site-publish.log"
mkdir -p "$(dirname "$log")"
exec >>"$log" 2>&1
echo
echo "=== $(date '+%Y-%m-%d %I:%M:%S %p')"

if ! command -v node >/dev/null; then
  # nvm (bash) or nvm.fish install dirs; pick the newest version.
  for d in "$HOME/.nvm/versions/node" "$HOME/.local/share/nvm"; do
    [ -d "$d" ] || continue
    newest="$(ls -1 "$d" | sort -V | tail -1)"
    [ -n "$newest" ] && [ -x "$d/$newest/bin/node" ] && PATH="$d/$newest/bin:$PATH" && break
  done
fi
if ! command -v node >/dev/null; then
  zenity --error --no-markup --title="Publish failed" --text="Couldn't find Node.js. See $log"
  exit 1
fi
echo "node: $(command -v node) $(node --version)"

cd "$repo" && exec node scripts/publish.ts --ui
