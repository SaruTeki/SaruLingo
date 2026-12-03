/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const QUICK_LANGUAGE_KEYS = ["quickLanguage1", "quickLanguage2", "quickLanguage3", "quickLanguage4"] as const;
export const QUICK_COUNTS = [0, 1, 2, 3, 4] as const;

export function resolveQuickLanguage(code: string, languages: Record<string, string>, preferredEnglish?: string) {
    if (Object.hasOwn(languages, code) && code !== "auto" && code !== "") return code;
    const normalize = (value: string) => value.replaceAll("_", "-").toLowerCase();
    const keys = Object.keys(languages).filter(key => key !== "auto" && key !== "");
    const find = (value: string) => keys.find(key => normalize(key) === value);
    const normalized = normalize(code);
    const exact = find(normalized);
    if (exact) return exact;
    if (normalized === "en") return (preferredEnglish && normalize(preferredEnglish).startsWith("en-") ? find(normalize(preferredEnglish)) : undefined) ?? find("en-us") ?? find("en-gb") ?? code;
    if (normalized === "pt") return find("pt-pt") ?? find("pt-br") ?? code;
    if (normalized === "zh") return find("zh-cn") ?? find("zh-hans") ?? code;
    const alias = {
        "zh-cn": "zh-hans", "zh-hans": "zh-cn", "zh-tw": "zh-hant", "zh-hant": "zh-tw",
        iw: "he", he: "iw", jw: "jv", jv: "jw", ku: "kmr", kmr: "ku", gom: "kok", kok: "gom",
        fil: "tl", tl: "fil", tw: "ak", ak: "tw", no: "nb", nb: "no"
    }[normalized];
    if (alias) {
        const aliased = find(alias);
        if (aliased) return aliased;
    }
    return find(normalized.split("-")[0]) ?? code;
}

export const quickLanguageLabel = (code: string) => code.replaceAll("_", "-").toUpperCase();
