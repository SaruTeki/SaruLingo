#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
INSTALL_SH="$ROOT/installer/linux/install.sh"
EXPECTED_VERSION="$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version)' "$ROOT/package.json")"
export SARULINGO_INSTALL_LIB_ONLY=1
# shellcheck source=install.sh
source "$INSTALL_SH"

PASS=0
TMP="$(mktemp -d "${TMPDIR:-/tmp}/sarulingo-linux-test.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT

pass() {
    PASS=$((PASS + 1))
    printf 'ok %d - %s\n' "$PASS" "$1"
}

fail() {
    printf 'not ok - %s\n' "$1" >&2
    exit 1
}

assert_eq() {
    [ "$1" = "$2" ] || fail "$3 (attendu: $2, obtenu: $1)"
}

# 1. Detect and validate a source checkout.
SRC="$TMP/equicord"
mkdir -p "$SRC/src"
printf '{"name":"equicord"}\n' > "$SRC/package.json"
: > "$SRC/pnpm-lock.yaml"
MOD=""
assert_eq "$(source_mod "$SRC")" "equicord" "source_mod lit le nom du paquet"
validate_source "$SRC" || fail "validate_source accepte une source Equicord sans dossier userplugins"
[ ! -d "$SRC/src/userplugins" ] || fail "le test couvre une source fraîche sans userplugins"
MOD="vencord"
if validate_source "$SRC"; then
    fail "validate_source refuse un mod différent"
fi
MOD=""
pass "détection et validation des sources"

# 2. Settings path and environment override.
mkdir -p "$TMP/config" "$TMP/data"
assert_eq "$(XDG_CONFIG_HOME="$TMP/config" EQUICORD_USER_DATA_DIR="" VENCORD_USER_DATA_DIR="" settings_path equicord)" "$TMP/config/Equicord/settings.json" "settings_path Equicord"
assert_eq "$(XDG_CONFIG_HOME="$TMP/config" EQUICORD_USER_DATA_DIR="" VENCORD_USER_DATA_DIR="" settings_path vencord)" "$TMP/config/Vencord/settings.json" "settings_path Vencord"
assert_eq "$(EQUICORD_USER_DATA_DIR="$TMP/data" settings_path equicord)" "$TMP/data/settings.json" "settings_path respecte EQUICORD_USER_DATA_DIR"
pass "chemins de réglages"

# 3. Copy the plugin and keep a backup.
PLUGIN="$TMP/plugin"
mkdir -p "$PLUGIN"
printf 'export {};\n' > "$PLUGIN/index.tsx"
printf 'export const VERSION = "%s";\n' "$EXPECTED_VERSION" > "$PLUGIN/version.ts"
TARGET="$TMP/equicord/src/userplugins/saruTranslate"
mkdir -p "$TARGET"
printf 'old\n' > "$TARGET/old.ts"
printf 'stale\n' > "$TARGET/imageMessages.ts"
BACKUP="$TMP/backup"
DRY_RUN=0
copy_plugin "$PLUGIN" "$TARGET" "$BACKUP" >/dev/null
[ -f "$TARGET/index.tsx" ] || fail "copy_plugin copie index.tsx"
[ ! -e "$TARGET/old.ts" ] || fail "copy_plugin remplace l'ancien plugin"
[ ! -e "$TARGET/imageMessages.ts" ] || fail "copy_plugin retire les fichiers obsolètes"
[ -f "$BACKUP/plugin-avant/old.ts" ] || fail "copy_plugin sauvegarde l'ancien plugin"
pass "copie et sauvegarde du plugin"

# 4. Apply the chat button compatibility fix once.
SRC2="$TMP/equicord2"
mkdir -p "$SRC2/src/plugins/_api"
CHAT="$SRC2/src/plugins/_api/chatButtons.ts"
cat > "$CHAT" <<'EOF'
const buttons = messages.find(m => m.id === "sticker");
// old form: find: '"sticker")'
EOF
BACKUP_DIR="$TMP/backup2"
SOURCE_DIR="$SRC2"
apply_chat_buttons_fix >/dev/null
grep -Fq 'find: '\''"sticker"))'\''' "$CHAT" || fail "apply_chat_buttons_fix corrige le token"
[ -f "$BACKUP_DIR/chatButtons-avant.ts" ] || fail "apply_chat_buttons_fix sauvegarde le fichier"
apply_chat_buttons_fix >/dev/null
pass "correctif chatButtons"

# 5. Activate SaruLingo and migrate the old Translate keys.
mkdir -p "$TMP/config2/Equicord"
SETTINGS="$TMP/config2/Equicord/settings.json"
cat > "$SETTINGS" <<'EOF'
{
    "plugins": {
        "Translate": {
            "enabled": true,
            "receivedInput": "en",
            "receivedOutput": "fr",
            "service": "google"
        }
    }
}
EOF
MOD="equicord"
LANGUAGE="fr"
BACKUP_DIR="$TMP/backup3"
XDG_CONFIG_HOME="$TMP/config2" EQUICORD_USER_DATA_DIR="" activate_settings >/dev/null
node - "$SETTINGS" <<'NODE'
const fs = require("fs");
const settings = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const plugin = settings.plugins && settings.plugins.SaruLingo;
if (!plugin || plugin.enabled !== true) process.exit(1);
if (plugin.receivedInput !== "en" || plugin.receivedOutput !== "fr" || plugin.service !== "google") process.exit(1);
if (plugin.uiLanguage !== "fr") process.exit(1);
if (settings.plugins.Translate.enabled !== false) process.exit(1);
if (settings.plugins.SaruTranslate !== undefined) process.exit(1);
NODE
[ -f "$BACKUP_DIR/settings-avant.json" ] || fail "activate_settings sauvegarde les réglages"
pass "activation et migration des réglages"

# 6. Deactivate without losing the settings.
MOD="equicord"
BACKUP_DIR="$TMP/backup3"
XDG_CONFIG_HOME="$TMP/config2" EQUICORD_USER_DATA_DIR="" deactivate_settings >/dev/null
node - "$SETTINGS" <<'NODE'
const fs = require("fs");
const settings = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (!settings.plugins || !settings.plugins.SaruLingo) process.exit(1);
if (settings.plugins.SaruLingo.enabled !== false) process.exit(1);
if (settings.plugins.SaruLingo.receivedInput !== "en") process.exit(1);
NODE
pass "désactivation des réglages"

# 7. Read the plugin version.
assert_eq "$(plugin_version "$ROOT/src/userplugins/saruTranslate")" "$EXPECTED_VERSION" "plugin_version lit version.ts"
pass "version du plugin"

# 8. Help and version work before the Linux check.
env -u SARULINGO_INSTALL_LIB_ONLY bash "$INSTALL_SH" --help >/dev/null || fail "install.sh --help"
env -u SARULINGO_INSTALL_LIB_ONLY bash "$INSTALL_SH" --version | grep -Fq "$EXPECTED_VERSION" || fail "install.sh --version"
pass "aide et version"

# 9. Dry-run install uses the expected commands and writes nothing.
FAKEBIN="$TMP/fakebin"
mkdir -p "$FAKEBIN"
cat > "$FAKEBIN/uname" <<'EOF'
#!/usr/bin/env bash
printf 'Linux\n'
EOF
cat > "$FAKEBIN/pnpm" <<'EOF'
#!/usr/bin/env bash
if [ "${1:-}" = "--version" ]; then
    printf '12.18.0\n'
    exit 0
fi
printf 'fake pnpm: %s\n' "$*" >&2
exit 0
EOF
chmod +x "$FAKEBIN/uname" "$FAKEBIN/pnpm"
OUT="$(env -u SARULINGO_INSTALL_LIB_ONLY PATH="$FAKEBIN:$PATH" XDG_STATE_HOME="$TMP/state" XDG_DATA_HOME="$TMP/data" bash "$INSTALL_SH" --dry-run --source "$SRC" --mod equicord --yes 2>&1)" || fail "install.sh --dry-run"
printf '%s\n' "$OUT" | grep -Fq '+ pnpm install --frozen-lockfile' || fail "dry-run affiche pnpm install"
printf '%s\n' "$OUT" | grep -Fq '+ pnpm build' || fail "dry-run affiche pnpm build"
printf '%s\n' "$OUT" | grep -Fq '+ pnpm inject' || fail "dry-run affiche pnpm inject"
printf '%s\n' "$OUT" | grep -Fq 'Source : '"$SRC" || fail "dry-run affiche la source"
printf '%s\n' "$OUT" | grep -Fq 'Simulation terminée. Aucun fichier modifié.' || fail "dry-run annonce une simulation"
if printf '%s\n' "$OUT" | grep -Fq 'SaruLingo est installé.'; then
    fail "dry-run annonce une installation"
fi
[ ! -e "$TMP/state" ] || fail "dry-run crée un dossier d'état"
pass "dry-run installation"

# 10. Dry-run uninstall follows the removal path.
OUT="$(env -u SARULINGO_INSTALL_LIB_ONLY PATH="$FAKEBIN:$PATH" XDG_STATE_HOME="$TMP/state" XDG_DATA_HOME="$TMP/data" bash "$INSTALL_SH" --uninstall --dry-run --source "$SRC" --mod equicord --yes 2>&1)" || fail "install.sh --uninstall --dry-run"
printf '%s\n' "$OUT" | grep -Fq '[dry-run] Sauvegarder et retirer' || fail "dry-run affiche le retrait du plugin"
printf '%s\n' "$OUT" | grep -Fq '+ pnpm inject' || fail "dry-run uninstall affiche pnpm inject"
printf '%s\n' "$OUT" | grep -Fq 'Simulation de désinstallation terminée. Aucun fichier modifié.' || fail "dry-run uninstall annonce une simulation"
if printf '%s\n' "$OUT" | grep -Fq 'SaruLingo est retiré.'; then
    fail "dry-run uninstall annonce un retrait"
fi
[ ! -e "$TMP/state" ] || fail "dry-run uninstall crée un dossier d'état"
pass "dry-run désinstallation"

# 11. A real no-inject run uses only the temporary fixture and reports compilation.
cat > "$FAKEBIN/ps" <<'EOF'
#!/usr/bin/env bash
exit 0
EOF
chmod +x "$FAKEBIN/ps"
SRC_INSTALL="$TMP/equicord-install"
mkdir -p "$SRC_INSTALL/src/userplugins" "$SRC_INSTALL/src/plugins/_api" "$SRC_INSTALL/dist/desktop" "$TMP/install-config/Equicord"
printf '{"name":"equicord"}\n' > "$SRC_INSTALL/package.json"
: > "$SRC_INSTALL/pnpm-lock.yaml"
printf 'find: '\''"sticker")'\''\n' > "$SRC_INSTALL/src/plugins/_api/chatButtons.ts"
printf '/* SaruLingo */\n' > "$SRC_INSTALL/dist/desktop/renderer.js"
printf '{"plugins":{}}\n' > "$TMP/install-config/Equicord/settings.json"
OUT="$(env -u SARULINGO_INSTALL_LIB_ONLY PATH="$FAKEBIN:$PATH" XDG_CONFIG_HOME="$TMP/install-config" XDG_STATE_HOME="$TMP/install-state" bash "$INSTALL_SH" --no-inject --source "$SRC_INSTALL" --mod equicord --yes 2>&1)" || { printf '%s\n' "$OUT"; fail "install.sh --no-inject"; }
printf '%s\n' "$OUT" | grep -Fq 'Compilation terminée. SaruLingo n'\''est pas encore chargé dans Discord.' || fail "--no-inject annonce la compilation"
if printf '%s\n' "$OUT" | grep -Fq 'SaruLingo est installé.'; then
    fail "--no-inject annonce une installation complète"
fi
[ -f "$SRC_INSTALL/src/userplugins/saruTranslate/index.tsx" ] || fail "--no-inject ne copie pas le plugin"
node - "$TMP/install-config/Equicord/settings.json" <<'NODE'
const fs = require("fs");
const settings = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (!settings.plugins || !settings.plugins.SaruLingo || settings.plugins.SaruLingo.enabled !== true) process.exit(1);
NODE
find "$TMP/install-state/SaruLingo/backups" -name settings-avant.json -print -quit | grep -q . || fail "--no-inject sauvegarde les réglages"
pass "installation sans injection"

# 12. Discord open must stop an unattended install.
cat > "$FAKEBIN/ps" <<'EOF'
#!/usr/bin/env bash
printf 'discord\n'
EOF
chmod +x "$FAKEBIN/ps"
set +e
OUT="$(env -u SARULINGO_INSTALL_LIB_ONLY PATH="$FAKEBIN:$PATH" XDG_CONFIG_HOME="$TMP/abort-config" XDG_STATE_HOME="$TMP/abort-state" bash "$INSTALL_SH" --no-inject --source "$SRC_INSTALL" --mod equicord --yes 2>&1)"
ABORT_STATUS=$?
set -e
[ "$ABORT_STATUS" -ne 0 ] || fail "Discord ouvert doit bloquer l'installation"
printf '%s\n' "$OUT" | grep -Fq 'Discord est ouvert' || fail "Discord ouvert affiche une erreur claire"
[ ! -f "$TMP/abort-config/Equicord/settings.json" ] || fail "Discord ouvert ne doit pas activer le plugin"
pass "blocage si Discord est ouvert"

# 13. Back up the Discord ASAR before injection.
mkdir -p "$TMP/discord/resources" "$TMP/backup-discord"
printf 'asar-data\n' > "$TMP/discord/resources/app.asar"
DISCORD_DIR="$TMP/discord"
BACKUP_DIR="$TMP/backup-discord"
DRY_RUN=0
backup_discord_asar >/dev/null
[ -f "$BACKUP_DIR/discord-app.asar" ] || fail "backup_discord_asar copie app.asar"
cmp -s "$TMP/discord/resources/app.asar" "$BACKUP_DIR/discord-app.asar" || fail "la sauvegarde ASAR est identique"
pass "sauvegarde ASAR"

# 14. Detect the app downloaded by the new Discord launcher.
mkdir -p "$TMP/home/.config/discord/app-1.0.9/resources" "$TMP/home/.config/discord/app-1.0.10/resources" "$TMP/home/.config/discord-canary/app-1.0.5/resources"
printf 'asar-data\n' > "$TMP/home/.config/discord/app-1.0.9/resources/app.asar"
printf 'asar-data\n' > "$TMP/home/.config/discord/app-1.0.10/resources/app.asar"
printf 'asar-data\n' > "$TMP/home/.config/discord-canary/app-1.0.5/resources/app.asar"
mkdir -p "$TMP/usr/share/discord" "$TMP/usr/share/discord-canary"
printf 'channel = "stable"\n' > "$TMP/usr/share/discord/launcher.conf"
printf 'channel = "canary"\n' > "$TMP/usr/share/discord-canary/launcher.conf"
cat > "$FAKEBIN/ps" <<'EOF'
#!/usr/bin/env bash
exit 0
EOF
chmod +x "$FAKEBIN/ps"
HOME="$TMP/home" XDG_CONFIG_HOME="$TMP/home/.config" discord_candidates | grep -Fq "$TMP/home/.config/discord/app-1.0.10" || fail "discord_candidates détecte le dossier app-* du lanceur"
(
    HOME="$TMP/home"
    XDG_CONFIG_HOME="$TMP/home/.config"
    PATH="$FAKEBIN:$PATH"
    DISCORD_DIR="$TMP/home/.config/discord"
    check_discord >/dev/null
    printf '%s\n' "$DISCORD_DIR"
) > "$TMP/resolved-discord" || fail "check_discord résout le dossier app-*"
assert_eq "$(cat "$TMP/resolved-discord")" "$TMP/home/.config/discord/app-1.0.10" "check_discord choisit la version la plus récente"
(
    HOME="$TMP/home"
    XDG_CONFIG_HOME="$TMP/home/.config"
    PATH="$FAKEBIN:$PATH"
    DISCORD_DIR="$TMP/usr/share/discord"
    check_discord >/dev/null
    printf '%s\n' "$DISCORD_DIR"
) > "$TMP/resolved-system" || fail "check_discord résout le lanceur système"
assert_eq "$(cat "$TMP/resolved-system")" "$TMP/home/.config/discord/app-1.0.10" "check_discord utilise la config du lanceur système"
(
    HOME="$TMP/home"
    XDG_CONFIG_HOME="$TMP/home/.config"
    PATH="$FAKEBIN:$PATH"
    DISCORD_DIR="$TMP/usr/share/discord-canary"
    check_discord >/dev/null
    printf '%s\n' "$DISCORD_DIR"
) > "$TMP/resolved-canary" || fail "check_discord résout le lanceur canary"
assert_eq "$(cat "$TMP/resolved-canary")" "$TMP/home/.config/discord-canary/app-1.0.5" "check_discord reste dans le lanceur choisi"
pass "détection du lanceur Discord"

# 15. Detect a Discord ASAR replaced by the mod loader.
MOD="equicord"
mkdir -p "$TMP/discord-patched/resources"
printf '{"files":{"index.js":{"size":20,"offset":"0"}}}require("/tmp/Equicord/dist/desktop")' > "$TMP/discord-patched/resources/app.asar"
printf 'original\n' > "$TMP/discord-patched/resources/_app.asar"
DISCORD_DIR="$TMP/discord-patched"
verify_injection || fail "verify_injection accepte un ASAR remplacé par le chargeur"
mkdir -p "$TMP/discord-plain/resources"
printf 'original\n' > "$TMP/discord-plain/resources/app.asar"
DISCORD_DIR="$TMP/discord-plain"
if verify_injection; then
    fail "verify_injection refuse un ASAR non patché"
fi
mkdir -p "$TMP/discord-foreign/resources"
printf '{"files":{}}require("/other/mod/patcher.js")' > "$TMP/discord-foreign/resources/app.asar"
printf 'original\n' > "$TMP/discord-foreign/resources/_app.asar"
DISCORD_DIR="$TMP/discord-foreign"
if verify_injection; then
    fail "verify_injection refuse un chargeur étranger"
fi
DISCORD_DIR=""
verify_injection || fail "verify_injection ignore l'absence de dossier Discord"
pass "vérification de l'injection"

# 16. Dry-run passes the Discord path to the injector.
mkdir -p "$TMP/discord-dry/resources"
OUT="$(env -u SARULINGO_INSTALL_LIB_ONLY PATH="$FAKEBIN:$PATH" XDG_STATE_HOME="$TMP/state" XDG_DATA_HOME="$TMP/data" bash "$INSTALL_SH" --dry-run --source "$SRC" --mod equicord --discord "$TMP/discord-dry" --yes 2>&1)" || fail "install.sh --dry-run --discord"
printf '%s\n' "$OUT" | grep -Fq "+ pnpm inject --location $TMP/discord-dry" || fail "dry-run passe --location à pnpm inject"
pass "chemin Discord transmis à l'injecteur"

# 17. Unattended install without Discord must fail.
set +e
(
    discord_candidates() { :; }
    ASSUME_YES=1
    DISCORD_DIR=""
    check_discord >/dev/null 2>&1
)
STATUS=$?
set -e
[ "$STATUS" -ne 0 ] || fail "--yes sans Discord doit échouer"
pass "échec sans Discord en mode --yes"

printf 'OK: %d tests\n' "$PASS"
