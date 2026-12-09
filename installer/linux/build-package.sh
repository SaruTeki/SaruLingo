#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
VERSION="$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version)' "$ROOT/package.json")"
NAME="SaruLingo-Linux-$VERSION"
STAGE="$ROOT/build/$NAME"
ARCHIVE="$ROOT/build/$NAME.tar.gz"
CHECKSUM="$ROOT/build/$NAME.tar.gz.sha256"

command -v pnpm >/dev/null 2>&1 || { echo "pnpm est requis pour les tests." >&2; exit 1; }
if [ "${SARU_SKIP_PNPM_TEST:-0}" != "1" ]; then
    ( cd "$ROOT" && pnpm test )
fi
bash "$ROOT/installer/linux/test-install.sh"

rm -rf "$STAGE" "$ARCHIVE" "$CHECKSUM"
mkdir -p "$STAGE"

cp "$ROOT/installer/linux/install.sh" "$STAGE/install.sh"
cp "$ROOT/installer/linux/README.md" "$STAGE/README-Linux.md"
cp "$ROOT/LICENSE" "$STAGE/LICENSE"
cp "$ROOT/NOTICE.md" "$STAGE/NOTICE.md"
cp -a "$ROOT/src/userplugins/saruTranslate" "$STAGE/saruTranslate"
find "$STAGE/saruTranslate" -type f -name '*.test.ts' -delete

# Git for Windows checks out shell scripts with CRLF. Linux cannot run that file.
node -e '
const fs = require("fs");
const p = process.argv[1];
const text = fs.readFileSync(p, "utf8");
if (text.includes("\r")) fs.writeFileSync(p, text.replace(/\r\n/g, "\n"));
if (fs.readFileSync(p).includes(13)) {
  console.error("install.sh contient des fins de ligne CRLF.");
  process.exit(1);
}
' "$STAGE/install.sh"
bash -n "$STAGE/install.sh"
chmod +x "$STAGE/install.sh"

tar -C "$ROOT/build" -czf "$ARCHIVE" "$NAME"
if command -v sha256sum >/dev/null 2>&1; then
    ( cd "$ROOT/build" && sha256sum "$NAME.tar.gz" > "$NAME.tar.gz.sha256" )
else
    ( cd "$ROOT/build" && shasum -a 256 "$NAME.tar.gz" > "$NAME.tar.gz.sha256" )
fi
tar -tzf "$ARCHIVE" >/dev/null

printf 'Archive  : %s\n' "$ARCHIVE"
printf 'Taille   : %s octets\n' "$(wc -c < "$ARCHIVE" | tr -d ' ')"
printf 'SHA-256  : %s\n' "$(cut -d' ' -f1 "$CHECKSUM")"
printf 'Fichiers : %s\n' "$(tar -tzf "$ARCHIVE" | wc -l | tr -d ' ')"
