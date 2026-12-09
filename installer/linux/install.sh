#!/usr/bin/env bash
# SaruLingo Linux terminal installer
# Copyright (c) 2026 SaruTeki_
# SPDX-License-Identifier: GPL-3.0-or-later

set -o pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd -P)"
PLUGIN_DIR_NAME="saruTranslate"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/SaruLingo"
BACKUP_ROOT="$STATE_DIR/backups"
LOG_DIR="$STATE_DIR/logs"
DEFAULT_SOURCE_BASE="${XDG_DATA_HOME:-$HOME/.local/share}/SaruLingo/sources"

MOD=""
SOURCE_DIR=""
CLONE_DIR=""
DISCORD_DIR=""
LANGUAGE=""
PLUGIN_DIR=""
BACKUP_DIR=""
LOG_FILE=""
ASSUME_YES=0
DRY_RUN=0
NO_INJECT=0
UNINSTALL=0
PNPM=()

log() {
    printf '%s\n' "$*"
}

warn() {
    printf 'Avertissement : %s\n' "$*" >&2
}

die() {
    printf 'Erreur : %s\n' "$*" >&2
    exit 1
}

command_exists() {
    command -v "$1" >/dev/null 2>&1
}

expand_path() {
    case "$1" in
        "~") printf '%s\n' "$HOME" ;;
        "~/"*) printf '%s\n' "$HOME/${1#~/}" ;;
        *) printf '%s\n' "$1" ;;
    esac
}

require_linux() {
    [ "$(uname -s 2>/dev/null)" = "Linux" ] || die "Ce script fonctionne sous Linux uniquement."
}

usage() {
    cat <<'EOF'
SaruLingo pour Linux — installateur en terminal

Usage : ./install.sh [options]

Options :
  --mod equicord|vencord   Choisit le mod. Sinon, détection automatique.
  --source DOSSIER         Utilise des sources Equicord/Vencord existantes.
  --clone-dir DOSSIER      Dossier où cloner les sources si elles manquent.
  --discord DOSSIER        Dossier Discord (application ou lanceur).
  --language LANGUE        Langue de l'interface : fr, en, de, es, pt-BR.
  --yes, -y                Ne pose pas de question. Prend les choix par défaut.
  --dry-run                Affiche les actions sans rien modifier.
  --no-inject              Compile seulement. Ne lance pas pnpm inject.
  --uninstall              Retire SaruLingo et désactive le plugin.
  --version, -V            Affiche la version.
  --help, -h               Affiche cette aide.

Le script copie le plugin dans src/userplugins, compile Equicord/Vencord,
lance l'installateur CLI du mod, puis active SaruLingo dans les réglages.
EOF
}

show_version() {
    local version="dev"
    if [ -d "$SCRIPT_DIR/$PLUGIN_DIR_NAME" ]; then
        version="$(plugin_version "$SCRIPT_DIR/$PLUGIN_DIR_NAME")"
    elif [ -d "$SCRIPT_DIR/../../src/userplugins/$PLUGIN_DIR_NAME" ]; then
        version="$(plugin_version "$SCRIPT_DIR/../../src/userplugins/$PLUGIN_DIR_NAME")"
    fi
    printf 'SaruLingo Linux installer %s\n' "$version"
}

plugin_version() {
    local dir="${1:-${PLUGIN_DIR:-$SCRIPT_DIR/$PLUGIN_DIR_NAME}}"
    local version=""
    if [ -f "$dir/version.ts" ]; then
        version="$(node -e 'const fs = require("fs"); const m = fs.readFileSync(process.argv[1], "utf8").match(/VERSION\s*=\s*"([^"]+)"/); if (m) process.stdout.write(m[1]);' "$dir/version.ts" 2>/dev/null || true)"
    fi
    if [ -z "$version" ]; then
        version="${SARULINGO_VERSION:-dev}"
    fi
    printf '%s\n' "$version"
}

resolve_plugin_dir() {
    if [ -d "$SCRIPT_DIR/$PLUGIN_DIR_NAME" ]; then
        PLUGIN_DIR="$SCRIPT_DIR/$PLUGIN_DIR_NAME"
    elif [ -d "$SCRIPT_DIR/../../src/userplugins/$PLUGIN_DIR_NAME" ]; then
        PLUGIN_DIR="$(cd "$SCRIPT_DIR/../../src/userplugins/$PLUGIN_DIR_NAME" && pwd -P)"
    else
        die "Le dossier du plugin ($PLUGIN_DIR_NAME) est introuvable. Utilise l'archive complète."
    fi
    [ -f "$PLUGIN_DIR/index.tsx" ] || die "Le dossier du plugin est incomplet : index.tsx est absent."
}

source_mod() {
    local dir="$1" name=""
    [ -f "$dir/package.json" ] || return 1
    name="$(node -e 'const fs = require("fs"); try { const p = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); if (typeof p.name === "string") process.stdout.write(p.name.toLowerCase()); } catch (e) {}' "$dir/package.json" 2>/dev/null || true)"
    case "$name" in
        equicord) printf 'equicord\n' ;;
        vencord) printf 'vencord\n' ;;
        *) return 1 ;;
    esac
}

validate_source() {
    local dir="$1" mod=""
    [ -d "$dir" ] || return 1
    [ -f "$dir/package.json" ] || return 1
    [ -d "$dir/src" ] || return 1
    [ -f "$dir/pnpm-lock.yaml" ] || return 1
    mod="$(source_mod "$dir" || true)"
    [ -n "$mod" ] || return 1
    if [ -n "$MOD" ] && [ "$mod" != "$MOD" ]; then
        return 1
    fi
    return 0
}

find_source_candidates() {
    local candidate
    for candidate in \
        "$HOME/Equicord" "$HOME/Vencord" \
        "$HOME/.local/share/Equicord" "$HOME/.local/share/Vencord" \
        "$HOME/src/Equicord" "$HOME/src/Vencord" \
        "$HOME/Projects/Equicord" "$HOME/Projects/Vencord" \
        "$PWD/Equicord" "$PWD/Vencord"; do
        [ -d "$candidate" ] || continue
        if validate_source "$candidate"; then
            (cd "$candidate" && pwd -P)
        fi
    done | awk '!seen[$0]++'
}

clone_source() {
    local repo="" dest=""
    [ -n "$MOD" ] || die "Mod inconnu."
    case "$MOD" in
        equicord) repo="Equicord/Equicord" ;;
        vencord) repo="Vendicated/Vencord" ;;
        *) die "Mod inconnu : $MOD" ;;
    esac
    command_exists git || die "Git est requis pour cloner les sources. Installe Git puis relance."
    dest="$(expand_path "${CLONE_DIR:-$DEFAULT_SOURCE_BASE/$MOD}")"
    if [ -e "$dest" ]; then
        validate_source "$dest" || die "Le dossier existe mais ce n'est pas une source $MOD valide : $dest"
        SOURCE_DIR="$(cd "$dest" && pwd -P)"
        MOD="$(source_mod "$SOURCE_DIR")"
        return 0
    fi
    log "Clonage de $repo dans $dest"
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] git clone --recurse-submodules https://github.com/$repo.git $dest"
        log "[dry-run] Relance avec --source pour voir les étapes suivantes."
        exit 0
    fi
    mkdir -p "$(dirname "$dest")"
    run git clone --recurse-submodules "https://github.com/$repo.git" "$dest"
    SOURCE_DIR="$(cd "$dest" && pwd -P)"
    validate_source "$SOURCE_DIR" || die "Le clone ne contient pas les sources attendues."
    MOD="$(source_mod "$SOURCE_DIR")"
}

choose_source() {
    local candidates="" count=0 choice="" dir=""
    if [ -n "$SOURCE_DIR" ]; then
        SOURCE_DIR="$(expand_path "$SOURCE_DIR")"
        validate_source "$SOURCE_DIR" || die "Ce dossier n'est pas une source Equicord/Vencord compatible : $SOURCE_DIR"
        MOD="$(source_mod "$SOURCE_DIR")"
        return 0
    fi
    candidates="$(find_source_candidates || true)"
    count="$(printf '%s\n' "$candidates" | sed '/^$/d' | wc -l | tr -d ' ')"
    if [ "$count" = "1" ]; then
        SOURCE_DIR="$candidates"
        MOD="$(source_mod "$SOURCE_DIR")"
        return 0
    fi
    if [ "$count" -gt 1 ]; then
        log "Plusieurs sources compatibles ont été trouvées :"
        printf '%s\n' "$candidates" | sed 's/^/  /'
        if [ "$ASSUME_YES" -eq 1 ]; then
            die "Choisis une source avec --source."
        fi
        printf 'Numéro de la source à utiliser : '
        read -r choice
        case "$choice" in
            ''|*[!0-9]*) die "Choix invalide." ;;
        esac
        dir="$(printf '%s\n' "$candidates" | sed -n "${choice}p")"
        [ -n "$dir" ] || die "Choix invalide."
        validate_source "$dir" || die "Source invalide : $dir"
        SOURCE_DIR="$dir"
        MOD="$(source_mod "$SOURCE_DIR")"
        return 0
    fi
    if [ -z "$MOD" ]; then
        if [ "$ASSUME_YES" -eq 1 ]; then
            MOD="equicord"
        else
            printf 'Aucune source trouvée. Quel mod veux-tu compiler ?\n  1) Equicord (recommandé)\n  2) Vencord\nChoix [1] : '
            read -r choice
            case "${choice:-1}" in
                1) MOD="equicord" ;;
                2) MOD="vencord" ;;
                *) die "Choix invalide." ;;
            esac
        fi
    fi
    clone_source
}

run() {
    printf '+'
    printf ' %q' "$@"
    printf '\n'
    if [ "$DRY_RUN" -eq 1 ]; then
        return 0
    fi
    "$@"
}

run_in_source() {
    ( cd "$SOURCE_DIR" && run "$@" )
}

check_node() {
    command_exists node || die "Node.js est requis. Installe Node.js 22 ou plus récent."
    node -e 'const major = Number(process.versions.node.split(".")[0]); if (major < 22) process.exit(1);' \
        || die "Node.js 22 ou plus récent est requis."
}

setup_pnpm() {
    PNPM=()
    if command_exists pnpm; then
        PNPM=(pnpm)
    elif command_exists corepack; then
        export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
        PNPM=(corepack pnpm)
    else
        die "pnpm est requis. Installe pnpm ou active Corepack."
    fi
    log "pnpm : $("${PNPM[@]}" --version 2>/dev/null || echo 'disponible')"
}

discord_launcher_apps_in() {
    local base="$1" candidate
    for candidate in "$base"/app-*; do
        [ -d "$candidate" ] || continue
        if [ -f "$candidate/resources/app.asar" ] || [ -f "$candidate/resources/_app.asar" ]; then
            printf '%s\n' "$candidate"
        fi
    done | sort -Vr
}

discord_config_dir_for_launcher() {
    local config="${XDG_CONFIG_HOME:-$HOME/.config}"
    case "$(basename "$1")" in
        discord-canary) printf '%s\n' "$config/discord-canary" ;;
        discord-ptb) printf '%s\n' "$config/discord-ptb" ;;
        *) printf '%s\n' "$config/discord" ;;
    esac
}

discord_launcher_apps() {
    local config="${XDG_CONFIG_HOME:-$HOME/.config}" base
    for base in "$config/discord" "$config/discord-canary" "$config/discord-ptb"; do
        [ -d "$base" ] || continue
        discord_launcher_apps_in "$base"
    done | awk '!seen[$0]++'
}

discord_candidates() {
    local candidate
    {
        for candidate in \
            "/usr/share/discord" "/opt/discord" \
            "/usr/share/discord-canary" "/opt/discord-canary" \
            "/usr/share/discord-ptb" "/opt/discord-ptb" \
            "/var/lib/flatpak/app/com.discordapp.Discord/current/active/files/discord" \
            "$HOME/.local/share/flatpak/app/com.discordapp.Discord/current/active/files/discord" \
            "/var/lib/flatpak/app/com.discordapp.DiscordCanary/current/active/files/discord" \
            "$HOME/.local/share/flatpak/app/com.discordapp.DiscordCanary/current/active/files/discord" \
            "/var/lib/flatpak/app/com.discordapp.DiscordPTB/current/active/files/discord" \
            "$HOME/.local/share/flatpak/app/com.discordapp.DiscordPTB/current/active/files/discord" \
            "/snap/discord/current/usr/share/discord"; do
            if [ -f "$candidate/resources/app.asar" ] || [ -f "$candidate/resources/_app.asar" ]; then
                printf '%s\n' "$candidate"
            fi
        done
        discord_launcher_apps
    } | awk '!seen[$0]++'
}

check_discord() {
    local found="" line="" resolved=""
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] Vérification de Discord ignorée."
        return 0
    fi
    if [ -n "$DISCORD_DIR" ]; then
        DISCORD_DIR="$(expand_path "$DISCORD_DIR")"
        if [ -f "$DISCORD_DIR/launcher.conf" ]; then
            resolved="$(discord_launcher_apps_in "$(discord_config_dir_for_launcher "$DISCORD_DIR")" | head -n 1)"
            [ -n "$resolved" ] || die "Le lanceur Discord n'a pas encore téléchargé l'application. Lance Discord une fois, ferme-le, puis relance."
            DISCORD_DIR="$resolved"
            log "Application Discord téléchargée : $DISCORD_DIR"
        fi
        if [ ! -f "$DISCORD_DIR/resources/app.asar" ] && [ ! -f "$DISCORD_DIR/resources/_app.asar" ]; then
            resolved="$(discord_launcher_apps_in "$DISCORD_DIR" | head -n 1)"
            if [ -n "$resolved" ]; then
                DISCORD_DIR="$resolved"
                log "Application Discord trouvée : $DISCORD_DIR"
            fi
        fi
        if [ ! -f "$DISCORD_DIR/resources/app.asar" ] && [ ! -f "$DISCORD_DIR/resources/_app.asar" ]; then
            die "Ce dossier ne ressemble pas à une installation Discord : $DISCORD_DIR"
        fi
    fi
    found="$(discord_candidates || true)"
    if [ -n "$found" ]; then
        log "Installations Discord détectées :"
        printf '%s\n' "$found" | sed 's/^/  /'
        if printf '%s\n' "$found" | grep -q '/snap/'; then
            warn "Discord via Snap n'est pas pris en charge par Vencord/Equicord. Utilise le paquet officiel."
        fi
        if [ -z "$DISCORD_DIR" ]; then
            DISCORD_DIR="$(printf '%s\n' "$found" | head -n 1)"
        fi
    else
        if [ -z "$DISCORD_DIR" ] && [ "$ASSUME_YES" -eq 1 ] && [ "$NO_INJECT" -eq 0 ] && [ "$UNINSTALL" -eq 0 ]; then
            die "Aucune installation Discord détectée. Installe Discord, lance-le une fois, puis relance avec --discord DOSSIER."
        fi
        warn "Aucune installation Discord standard détectée. L'installateur du mod te demandera le chemin."
    fi
    while ps -e -o comm= 2>/dev/null | grep -Eq '^(discord|Discord|discord-canary|DiscordCanary|discord-ptb|DiscordPTB)$'; do
        if [ "$ASSUME_YES" -eq 1 ]; then
            die "Discord est ouvert. Ferme-le complètement, puis relance le script."
        fi
        printf 'Discord est ouvert. Ferme-le complètement, puis appuie sur Entrée.'
        read -r line
    done
    if [ -n "$DISCORD_DIR" ] && [ ! -w "$DISCORD_DIR/resources" ]; then
        warn "Le dossier Discord n'est pas accessible en écriture. L'injecteur peut demander les droits administrateur."
    fi
}

make_backup_dir() {
    BACKUP_DIR="$BACKUP_ROOT/$(date +%Y%m%d-%H%M%S)"
    if [ -e "$BACKUP_DIR" ]; then
        BACKUP_DIR="$BACKUP_DIR-$$"
    fi
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] Sauvegarde simulée : $BACKUP_DIR"
        return 0
    fi
    mkdir -p "$BACKUP_DIR"
    log "Sauvegarde : $BACKUP_DIR"
}

backup_discord_asar() {
    local dir="${DISCORD_DIR:-}" file="" dest=""
    [ -n "$dir" ] || {
        warn "Aucun dossier Discord choisi. L'installateur upstream fera ses propres sauvegardes."
        return 0
    }
    [ "$DRY_RUN" -eq 0 ] || return 0
    for file in app.asar _app.asar; do
        if [ -f "$dir/resources/$file" ]; then
            dest="$BACKUP_DIR/discord-$file"
            if cp -a "$dir/resources/$file" "$dest" 2>/dev/null; then
                log "Sauvegarde Discord : $dest"
            else
                warn "Impossible de sauvegarder $dir/resources/$file. Continue avec prudence."
            fi
        fi
    done
}

compile_mod() {
    run_in_source "${PNPM[@]}" install --frozen-lockfile
    run_in_source "${PNPM[@]}" build
}

inject_mod() {
    if [ -n "${DISCORD_DIR:-}" ]; then
        run_in_source "${PNPM[@]}" inject --location "$DISCORD_DIR"
    else
        run_in_source "${PNPM[@]}" inject
    fi
}

injection_loader_marker() {
    case "$MOD" in
        equicord) printf '%s\n' "dist/desktop" ;;
        vencord) printf '%s\n' "dist/patcher.js" ;;
        *) return 1 ;;
    esac
}

verify_injection() {
    local asar="" size=0 marker=""
    [ "$DRY_RUN" -eq 0 ] || return 0
    [ -n "${DISCORD_DIR:-}" ] || return 0
    asar="$DISCORD_DIR/resources/app.asar"
    [ -f "$asar" ] || return 1
    [ -f "$DISCORD_DIR/resources/_app.asar" ] || return 1
    size="$(wc -c < "$asar" | tr -d ' ')"
    [ "${size:-0}" -lt 131072 ] || return 1
    grep -a -q "require(" "$asar" || return 1
    marker="$(injection_loader_marker)" || return 1
    grep -a -q -F "$marker" "$asar"
}

check_built_plugin() {
    local renderer="$SOURCE_DIR/dist/desktop/renderer.js"
    if [ ! -f "$renderer" ]; then
        warn "Le build ne contient pas dist/desktop/renderer.js. Vérifie la compilation."
        return 0
    fi
    if ! grep -Fq "SaruLingo" "$renderer"; then
        die "SaruLingo n'apparaît pas dans le build. Vérifie les erreurs de compilation."
    fi
}

start_log() {
    mkdir -p "$LOG_DIR" 2>/dev/null || {
        warn "Le dossier de journal est inaccessible. Journal désactivé."
        return 0
    }
    LOG_FILE="$LOG_DIR/install-$(date +%Y%m%d-%H%M%S).log"
    exec > >(tee -a "$LOG_FILE") 2>&1
}

apply_chat_buttons_fix() {
    local file="$SOURCE_DIR/src/plugins/_api/chatButtons.ts"
    local backup="$BACKUP_DIR/chatButtons-avant.ts"
    [ -f "$file" ] || return 0
    node - "$file" "$backup" <<'NODE'
const fs = require("fs");
const path = require("path");
const [file, backup] = process.argv.slice(2);
const oldText = "find: '\"sticker\")'";
const fixedText = "find: '\"sticker\"))'";
const text = fs.readFileSync(file, "utf8");
if (!text.includes(oldText) || text.includes(fixedText)) {
    console.log("Correctif chatButtons : rien à faire.");
    process.exit(0);
}
fs.mkdirSync(path.dirname(backup), { recursive: true });
fs.copyFileSync(file, backup, fs.constants.COPYFILE_EXCL);
fs.writeFileSync(file, text.replace(oldText, fixedText), "utf8");
console.log("Correctif chatButtons appliqué.");
NODE
}

copy_plugin() {
    local source="$1" target="$2" backup="$3" obsolete=""
    [ -f "$source/index.tsx" ] || die "Plugin incomplet : $source/index.tsx est absent."
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] Copier $source vers $target"
        return 0
    fi
    mkdir -p "$backup"
    if [ -e "$target" ]; then
        rm -rf "$backup/plugin-avant"
        cp -a "$target" "$backup/plugin-avant"
    fi
    rm -rf "$target"
    mkdir -p "$target"
    cp -a "$source/." "$target/"
    for obsolete in ImageTranslation.tsx imageMessages.ts imageOcrNative.ts; do
        rm -f "$target/$obsolete"
    done
    log "Plugin copié dans $target"
}

settings_path() {
    local mod="$1" root=""
    if [ "$mod" = "equicord" ] && [ -n "${EQUICORD_USER_DATA_DIR:-}" ]; then
        root="$EQUICORD_USER_DATA_DIR"
    elif [ "$mod" = "vencord" ] && [ -n "${VENCORD_USER_DATA_DIR:-}" ]; then
        root="$VENCORD_USER_DATA_DIR"
    else
        case "$mod" in
            equicord) root="${XDG_CONFIG_HOME:-$HOME/.config}/Equicord" ;;
            vencord) root="${XDG_CONFIG_HOME:-$HOME/.config}/Vencord" ;;
            *) return 1 ;;
        esac
    fi
    root="${root%/}"
    case "$root" in
        */settings.json) printf '%s\n' "$root" ;;
        *) printf '%s/settings.json\n' "$root" ;;
    esac
}

activate_settings() {
    local file="" backup="$BACKUP_DIR" language="${LANGUAGE:-}"
    file="$(settings_path "$MOD")" || die "Mod inconnu pour les réglages : $MOD"
    node - "$file" "$backup" "$language" <<'NODE'
const fs = require("fs");
const path = require("path");
const [file, backup, language] = process.argv.slice(2);
const exists = fs.existsSync(file);
let settings = {};
if (exists) {
    try {
        settings = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    } catch {
        throw new Error("Réglages illisibles. Le fichier original reste intact.");
    }
}
if (!settings || typeof settings !== "object" || Array.isArray(settings)) throw new Error("Réglages invalides.");
if (settings.plugins === undefined) settings.plugins = {};
if (!settings.plugins || typeof settings.plugins !== "object" || Array.isArray(settings.plugins)) throw new Error("Réglages des plugins invalides.");
const original = settings.plugins.Translate || {};
const custom = settings.plugins.SaruLingo || settings.plugins.SaruTranslate || {};
if (typeof original !== "object" || Array.isArray(original)) throw new Error("Réglages Translate invalides.");
if (typeof custom !== "object" || Array.isArray(custom)) throw new Error("Réglages SaruLingo invalides.");
const keys = ["receivedInput", "receivedOutput", "sentInput", "sentOutput", "service", "deeplApiKey", "kagiSession", "autoTranslate", "showAutoTranslateTooltip"];
for (const key of keys) if (custom[key] === undefined && original[key] !== undefined) custom[key] = original[key];
if (custom.protectedWords === undefined) custom.protectedWords = "np";
custom.enabled = true;
if (["fr", "en", "de", "es", "pt-BR"].includes(language)) custom.uiLanguage = language;
settings.plugins.SaruLingo = custom;
delete settings.plugins.SaruTranslate;
if (settings.plugins.Translate) settings.plugins.Translate.enabled = false;
fs.mkdirSync(backup, { recursive: true });
if (exists) {
    const backupFile = path.join(backup, "settings-avant.json");
    if (!fs.existsSync(backupFile)) fs.copyFileSync(file, backupFile, fs.constants.COPYFILE_EXCL);
}
fs.mkdirSync(path.dirname(file), { recursive: true });
const mode = (exists ? fs.statSync(file).mode & 0o777 : 0o600) || 0o600;
const temporary = file + ".saru-" + process.pid + ".tmp";
fs.writeFileSync(temporary, JSON.stringify(settings, null, 4), { mode });
fs.renameSync(temporary, file);
if (process.platform !== "win32") {
    try { fs.chmodSync(file, mode); } catch {}
}
console.log("SaruLingo activé dans " + file);
NODE
}

deactivate_settings() {
    local file="" backup="$BACKUP_DIR"
    file="$(settings_path "$MOD")" || die "Mod inconnu pour les réglages : $MOD"
    if [ ! -f "$file" ]; then
        log "Aucun réglage SaruLingo à désactiver."
        return 0
    fi
    node - "$file" "$backup" <<'NODE'
const fs = require("fs");
const path = require("path");
const [file, backup] = process.argv.slice(2);
let settings;
try {
    settings = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
} catch {
    throw new Error("Réglages illisibles. Le fichier original reste intact.");
}
const custom = settings && settings.plugins && settings.plugins.SaruLingo;
if (!custom || typeof custom !== "object" || Array.isArray(custom)) {
    console.log("Aucun réglage SaruLingo à désactiver.");
    process.exit(0);
}
fs.mkdirSync(backup, { recursive: true });
const backupFile = path.join(backup, "settings-avant-desinstallation.json");
if (!fs.existsSync(backupFile)) fs.copyFileSync(file, backupFile, fs.constants.COPYFILE_EXCL);
custom.enabled = false;
const mode = (fs.statSync(file).mode & 0o777) || 0o600;
const temporary = file + ".saru-" + process.pid + ".tmp";
fs.writeFileSync(temporary, JSON.stringify(settings, null, 4), { mode });
fs.renameSync(temporary, file);
if (process.platform !== "win32") {
    try { fs.chmodSync(file, mode); } catch {}
}
console.log("SaruLingo désactivé dans " + file);
NODE
}

do_install() {
    local target=""
    resolve_plugin_dir
    check_discord
    make_backup_dir
    target="$SOURCE_DIR/src/userplugins/$PLUGIN_DIR_NAME"
    log "Source : $SOURCE_DIR"
    log "Cible  : $target"
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] Correctif chatButtons ignoré."
    else
        apply_chat_buttons_fix
    fi
    copy_plugin "$PLUGIN_DIR" "$target" "$BACKUP_DIR"
    compile_mod
    check_built_plugin
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] Activation des réglages ignorée."
    else
        activate_settings
    fi
    if [ "$NO_INJECT" -eq 1 ]; then
        log "Injection ignorée (--no-inject)."
    else
        backup_discord_asar
        if ! inject_mod; then
            warn "L'injection a échoué. La source et les réglages sont prêts."
            warn "Pour réessayer : cd \"$SOURCE_DIR\" && ${PNPM[*]} inject"
            warn "Si permission refusée : cd \"$SOURCE_DIR\" && sudo ${PNPM[*]} inject"
            return 1
        fi
        if ! verify_injection; then
            warn "L'injection n'a pas remplacé app.asar par le chargeur du mod."
            warn "Discord ne chargera pas SaruLingo. Vérifie le dossier Discord, puis relance : cd \"$SOURCE_DIR\" && ${PNPM[*]} inject"
            return 1
        fi
    fi
    if [ "$DRY_RUN" -eq 1 ]; then
        log "Simulation terminée. Aucun fichier modifié."
    elif [ "$NO_INJECT" -eq 1 ]; then
        log "Compilation terminée. SaruLingo n'est pas encore chargé dans Discord."
        log "Pour terminer : cd \"$SOURCE_DIR\" && ${PNPM[*]} inject"
        log "Si permission refusée : sudo ${PNPM[*]} inject"
    else
        log "SaruLingo est installé. Redémarre Discord."
    fi
    log "Réglages : $(settings_path "$MOD")"
    log "Sauvegarde : $BACKUP_DIR"
    if [ -n "$LOG_FILE" ]; then
        log "Journal : $LOG_FILE"
    fi
    log "Mise à jour : relance ./install.sh"
    log "Désinstallation : ./install.sh --uninstall"
}

do_uninstall() {
    local target="$SOURCE_DIR/src/userplugins/$PLUGIN_DIR_NAME"
    check_discord
    make_backup_dir
    log "Source : $SOURCE_DIR"
    if [ -d "$target" ]; then
        if [ "$DRY_RUN" -eq 1 ]; then
            log "[dry-run] Sauvegarder et retirer $target"
        else
            mkdir -p "$BACKUP_DIR"
            rm -rf "$BACKUP_DIR/plugin-avant"
            cp -a "$target" "$BACKUP_DIR/plugin-avant"
            rm -rf "$target"
            log "Plugin retiré de $target"
        fi
    else
        log "Le plugin n'est pas présent dans $SOURCE_DIR."
    fi
    if [ "$DRY_RUN" -eq 1 ]; then
        log "[dry-run] Désactivation des réglages ignorée."
    else
        deactivate_settings
    fi
    compile_mod
    if [ "$NO_INJECT" -eq 1 ]; then
        log "Injection ignorée (--no-inject)."
    else
        backup_discord_asar
        if ! inject_mod; then
            warn "L'injection a échoué. La source est recompilée sans SaruLingo."
            warn "Pour réessayer : cd \"$SOURCE_DIR\" && ${PNPM[*]} inject"
            warn "Si permission refusée : cd \"$SOURCE_DIR\" && sudo ${PNPM[*]} inject"
            return 1
        fi
    fi
    if [ "$DRY_RUN" -eq 1 ]; then
        log "Simulation de désinstallation terminée. Aucun fichier modifié."
    elif [ "$NO_INJECT" -eq 1 ]; then
        log "Plugin retiré des sources. Le mod n'a pas été réinjecté."
        log "Pour terminer : cd \"$SOURCE_DIR\" && ${PNPM[*]} inject"
        log "Si permission refusée : sudo ${PNPM[*]} inject"
    else
        log "SaruLingo est retiré. Les autres plugins restent."
    fi
    log "Sauvegarde : $BACKUP_DIR"
    if [ -n "$LOG_FILE" ]; then
        log "Journal : $LOG_FILE"
    fi
}

main() {
    set -Eeuo pipefail
    while [ $# -gt 0 ]; do
        case "$1" in
            --help|-h)
                usage
                exit 0
                ;;
            --version|-V)
                show_version
                exit 0
                ;;
            --mod)
                [ $# -ge 2 ] || die "--mod demande une valeur."
                MOD="${2,,}"
                shift 2
                ;;
            --source)
                [ $# -ge 2 ] || die "--source demande un dossier."
                SOURCE_DIR="$2"
                shift 2
                ;;
            --clone-dir)
                [ $# -ge 2 ] || die "--clone-dir demande un dossier."
                CLONE_DIR="$2"
                shift 2
                ;;
            --discord)
                [ $# -ge 2 ] || die "--discord demande un dossier."
                DISCORD_DIR="$2"
                shift 2
                ;;
            --language)
                [ $# -ge 2 ] || die "--language demande une langue."
                LANGUAGE="$2"
                shift 2
                ;;
            --yes|-y)
                ASSUME_YES=1
                shift
                ;;
            --dry-run)
                DRY_RUN=1
                shift
                ;;
            --no-inject)
                NO_INJECT=1
                shift
                ;;
            --uninstall)
                UNINSTALL=1
                shift
                ;;
            *)
                die "Option inconnue : $1 (voir --help)."
                ;;
        esac
    done
    case "$MOD" in
        ""|equicord|vencord) ;;
        *) die "--mod doit être equicord ou vencord." ;;
    esac
    case "$LANGUAGE" in
        ""|fr|en|de|es|pt-BR) ;;
        *) die "Langue invalide : $LANGUAGE. Utilise fr, en, de, es ou pt-BR." ;;
    esac
    require_linux
    if [ "$DRY_RUN" -eq 0 ]; then
        start_log
    fi
    check_node
    setup_pnpm
    choose_source
    if [ "$UNINSTALL" -eq 1 ]; then
        do_uninstall
    else
        do_install
    fi
}

if [ "${SARULINGO_INSTALL_LIB_ONLY:-0}" = "1" ]; then
    return 0 2>/dev/null || exit 0
fi

main "$@"
