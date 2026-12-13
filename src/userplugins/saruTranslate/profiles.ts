/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { MAX_GLOSSARY_BYTES, parseGlossary } from "./glossary";
import { validIgnoredPassages } from "./ignoredPassages";
import { themes } from "./themes";
import { parseUserRules } from "./userRules";

export const PROFILE_KEYS = ["receivedInput", "receivedOutput", "sentInput", "sentOutput", "autoTranslate", "autoTranslateReceived", "ignoreBotMessages", "autoTranslateEmbeds", "quickButtonCount", "quickLanguage1", "quickLanguage2", "quickLanguage3", "quickLanguage4", "protectedWords", "ignoredPassages", "glossary", "caseSensitive", "protectDiscord", "showAutoTranslateTooltip"] as const;
export const BACKUP_KEYS = [...PROFILE_KEYS, "compactMode", "previewBeforeSend", "userRules", "channelRules", "translationCache", "uiLanguage", "colorTheme", "customBackgroundEnabled", "backgroundSettingsVisible", "backgroundEconomy", "backgroundLoopStart", "backgroundLoopEnd", "backgroundPlayback", "backgroundBrightness", "backgroundBlur", "backgroundOpacity", "backgroundFit", "backgroundX", "backgroundY", "backgroundZoom", "backgroundSpeed", "backgroundMirror", "themeQuickButtons", "quickButtonTheme", "service", "profileDefaults", "serverProfiles"] as const;
export const MAX_BACKUP_BYTES = 3 * 1024 * 1024;
export type ProfileKey = typeof PROFILE_KEYS[number];
export type ProfileValues = Partial<Record<ProfileKey, string | boolean | number>>;
export type ServerProfiles = Record<string, ProfileValues>;
export const isProfileKey = (key: PropertyKey): key is ProfileKey => key !== "protectedWords" && key !== "glossary" && PROFILE_KEYS.some(value => value === key);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const booleans = new Set(["compactMode", "previewBeforeSend", "autoTranslate", "autoTranslateReceived", "ignoreBotMessages", "autoTranslateEmbeds", "caseSensitive", "protectDiscord", "showAutoTranslateTooltip", "translationCache", "themeQuickButtons", "customBackgroundEnabled", "backgroundPlayback", "backgroundMirror", "backgroundSettingsVisible", "backgroundEconomy"]);

function validValue(key: string, value: unknown): boolean {
    if (key === "backgroundLoopStart" || key === "backgroundLoopEnd") return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 86400;
    if (key === "backgroundFit") return value === "cover" || value === "contain" || value === "fill";
    if (key === "backgroundX" || key === "backgroundY") return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
    if (key === "backgroundZoom") return typeof value === "number" && Number.isFinite(value) && value >= 100 && value <= 250;
    if (key === "backgroundSpeed") return typeof value === "number" && Number.isFinite(value) && value >= 0.25 && value <= 2;
    if (["backgroundBrightness", "backgroundBlur", "backgroundOpacity"].includes(key)) return typeof value === "number" && Number.isFinite(value) && (key === "backgroundBlur" ? value >= 0 && value <= 20 : key === "backgroundBrightness" ? value >= 20 && value <= 100 : value >= 40 && value <= 100);
    if (booleans.has(key)) return typeof value === "boolean";
    if (key === "quickButtonCount") return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 4;
    if (typeof value !== "string") return false;
    if (key === "protectedWords") return value.length <= 12000;
    if (key === "uiLanguage") return ["fr", "en", "de", "es", "pt-BR"].includes(value);
    if (key === "quickButtonTheme") return value === "plugin" || themes.some(theme => theme.id === value);
    if (key === "colorTheme") return themes.some(theme => theme.id === value);
    if (key === "service") return ["google", "deepl", "deepl-pro", "kagi"].includes(value);
    if (key === "ignoredPassages" || key === "glossary") {
        try {
            const items: unknown = JSON.parse(value);
            return Array.isArray(items) && (key === "ignoredPassages"
                ? items.every(item => typeof item === "string") && validIgnoredPassages(items)
                : items.length === parseGlossary(value).length && value.length <= MAX_GLOSSARY_BYTES);
        } catch { return false; }
    }
    return value.length <= 40 && (value === "" || /^[a-z][a-z0-9_-]*$/iu.test(value));
}

export function validateProfile(value: unknown): ProfileValues {
    if (!object(value) || Object.entries(value).some(([key, entry]) => !PROFILE_KEYS.some(value => value === key) || !validValue(key, entry))) throw Error("Invalid profile");
    return Object.fromEntries(Object.entries(value));
}

export function parseServerProfiles(raw: string): ServerProfiles {
    try {
        if (raw.length > 2 * 1024 * 1024) return {};
        const parsed: unknown = JSON.parse(raw);
        if (!object(parsed) || Object.keys(parsed).length > 500) return {};
        return Object.fromEntries(Object.entries(parsed).map(([id, value]) => {
            if (!/^\d{1,22}$/u.test(id)) throw Error("Invalid server");
            return [id, validateProfile(value)];
        }));
    } catch { return {}; }
}

export function parseProfileDefaults(raw: string): ProfileValues {
    try { return validateProfile(JSON.parse(raw)); } catch { return {}; }
}

export function resolveProfile<T extends object>(base: T, defaults: ProfileValues, profiles: ServerProfiles, guildId?: string): T {
    const resolved = Object.assign({}, base, defaults, guildId ? profiles[guildId] : undefined);
    Reflect.set(resolved, "protectedWords", Reflect.get(base, "protectedWords"));
    Reflect.set(resolved, "glossary", Reflect.get(base, "glossary"));
    return resolved;
}

export function exportBackup(base: object): string {
    const data = Object.fromEntries(BACKUP_KEYS.flatMap(key => {
        const value: unknown = Reflect.get(base, key);
        return value === undefined ? [] : [[key, value]];
    }));
    return JSON.stringify({ format: "SaruLingo", version: 1, data }, null, 2);
}

export function readBackup(raw: string): Record<string, string | boolean | number> {
    if (raw.length > MAX_BACKUP_BYTES || new TextEncoder().encode(raw).byteLength > MAX_BACKUP_BYTES) throw Error("Backup too large");
    const parsed: unknown = JSON.parse(raw);
    if (!object(parsed) || parsed.format !== "SaruLingo" || parsed.version !== 1 || !object(parsed.data)) throw Error("Invalid backup");
    for (const [key, value] of Object.entries(parsed.data)) {
        if (!BACKUP_KEYS.some(allowed => allowed === key)) throw Error("Unknown setting");
        if (key === "serverProfiles") {
            if (typeof value !== "string") throw Error("Invalid profiles");
            const entries: unknown = JSON.parse(value);
            if (!object(entries) || JSON.stringify(parseServerProfiles(value)) !== JSON.stringify(entries)) throw Error("Invalid profiles");
        } else if (key === "profileDefaults") {
            if (typeof value !== "string") throw Error("Invalid defaults");
            validateProfile(JSON.parse(value));
        } else if (key === "userRules") {
            if (typeof value !== "string" || JSON.stringify(parseUserRules(value)) !== JSON.stringify(JSON.parse(value))) throw Error("Invalid people rules");
        } else if (key === "channelRules") {
            if (typeof value !== "string" || value.length > 500000) throw Error("Invalid channels");
            const rules: unknown = JSON.parse(value);
            if (!object(rules) || Object.entries(rules).some(([id, rule]) => !/^\d{1,22}$/u.test(id) || !object(rule) || Object.entries(rule).some(([field, v]) => field === "guildId" ? v !== null && (typeof v !== "string" || !/^\d{1,22}$/.test(v)) : field === "ignored" ? typeof v !== "boolean" : !["receivedOutput", "sentOutput"].includes(field) || !validValue(field, v)))) throw Error("Invalid channels");
        } else if (!validValue(key, value)) throw Error("Invalid setting");
    }
    return Object.fromEntries(Object.entries(parsed.data).flatMap(([key, value]) => typeof value === "string" || typeof value === "boolean" || typeof value === "number" ? [[key, value]] : []));
}
