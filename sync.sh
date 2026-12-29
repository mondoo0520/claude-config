#!/usr/bin/env bash
# Copies the global Claude instructions and the setup script into this folder.
# The Windows account folder is replaced with %USERPROFILE% so the public copy
# does not show the account name. Run with Git Bash: bash sync.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
home_back="$USERPROFILE"                 # C:\Users\<account>
home_fwd="${USERPROFILE//\\//}"          # C:/Users/<account>
account="$(basename "$home_fwd")"

escape() { printf '%s' "$1" | sed 's/[][\.*^$/]/\\&/g'; }
clean() {
  sed -e "s/$(escape "$home_back")/%USERPROFILE%/gI" \
      -e "s/$(escape "$home_fwd")/%USERPROFILE%/gI" "$1"
}

mkdir -p "$here/mcp-servers"
clean "$home_fwd/.claude/CLAUDE.md" > "$here/CLAUDE.md"
clean "$home_fwd/mcp-servers/setup-blender-addon.py" > "$here/mcp-servers/setup-blender-addon.py"

# Stop if the account folder name is still in a copy.
if grep -rqiE "users[\\\\/]+$account" "$here/CLAUDE.md" "$here/mcp-servers"; then
  echo "account path still present in a copy; not safe to commit" >&2
  exit 1
fi
echo "synced: CLAUDE.md, mcp-servers/setup-blender-addon.py"
