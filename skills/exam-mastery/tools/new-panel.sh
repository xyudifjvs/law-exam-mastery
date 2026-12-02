#!/bin/bash
# new-panel.sh <mastery-folder> <course name> <command> <folder-text>
#
# Installs the live mastery side panel for ONE course. It copies templates/side-panel into
# <mastery-folder>/.claude/skills/<command>-tracker and fills in the blanks. Claude Code loads a
# plugin from a project's .claude/skills folder only in sessions opened in that folder, and only
# after the student accepts "trust this folder" once, so the panel never shows up anywhere else.
#
#   <command>      the slash command that reopens the panel, e.g. conlaw  ->  /conlaw
#   <folder-text>  the panel opens on its own when the session's folder path contains this,
#                  e.g. "/Con Law"
#
# Works on macOS and Linux (uses perl, not sed -i). On Windows, do the same steps by hand:
# copy the folder, replace the five __BLANKS__ in the three files named below, use forward
# slashes in the tracker path.
#
# Example:
#   new-panel.sh "$HOME/Law/Con Law/Mastery" "Con Law" conlaw "/Con Law"
set -euo pipefail
[ $# -eq 4 ] || { sed -n '2,17p' "$0"; exit 1; }
DIR="${1%/}"; COURSE="$2"; CMD="$3"; MATCH="$4"
# The values land inside quoted strings in .tsx and .json files: swap quote marks for curly ones.
COURSE="${COURSE//\'/’}"; COURSE="${COURSE//\"/”}"; MATCH="${MATCH//\'/’}"
case "$DIR" in *\'*|*\"*) echo "the folder path contains a quote mark; rename the folder first"; exit 1;; esac
PLUGIN="$(printf '%s' "$CMD" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-' | sed 's/^-//; s/-$//')-tracker"
SRC="$(cd "$(dirname "$0")/../templates/side-panel" && pwd)"
OUT="$DIR/.claude/skills/$PLUGIN"
[ -f "$DIR/tracker.json" ] || { echo "no tracker.json in $DIR yet: write it first"; exit 1; }
[ -e "$OUT" ] && { echo "refusing: $OUT already exists"; exit 1; }
mkdir -p "$DIR/.claude/skills"
cp -R "$SRC" "$OUT"
export PLUGIN COURSE CMD MATCH TRACKER="$DIR/tracker.json"
for f in "$OUT/.claude-plugin/plugin.json" "$OUT/hooks/register.tsx" "$OUT/types/index.d.ts"; do
  perl -pi -e 's/__PLUGIN__/$ENV{PLUGIN}/g; s/__COURSE__/$ENV{COURSE}/g; s/__COMMAND__/$ENV{CMD}/g; s/__CWD_MATCH__/$ENV{MATCH}/g; s/__TRACKER_PATH__/$ENV{TRACKER}/g' "$f"
done
if grep -rn "__[A-Z_]*__" "$OUT"; then echo "unfilled blanks above"; exit 1; fi
echo "panel installed: $OUT"
echo "command: /$CMD   (opens on its own in sessions whose folder contains \"$MATCH\")"
