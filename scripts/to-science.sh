#!/bin/bash
# Baut Lichtjahre und legt das Ergebnis in Science & Fun
# (../science-and-fun/apps/lichtjahre). Science & Fun hat keinen Build-Schritt:
# Ausgeliefert wird dort genau diese Kopie.
# Danach in ../science-and-fun committen (in der Nachricht den Commit von hier nennen) und dort deployen.
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="../science-and-fun/apps/lichtjahre"
test -d ../science-and-fun/apps || { echo "❌ ../science-and-fun/apps fehlt – Abbruch." >&2; exit 1; }
if [ -n "$(git status --porcelain)" ]; then
  echo "⚠️  Ungespeicherte Änderungen: Der Build entspricht nicht genau $(git rev-parse --short HEAD)." >&2
fi
npm run build   # prüft die Typen und baut nach dist/
rm -rf "$TARGET"
mkdir -p "$TARGET"
cp -R dist/. "$TARGET/"
echo "✅ $(du -sh "$TARGET" | cut -f1) nach $TARGET kopiert ($(git rev-parse --short HEAD))"
