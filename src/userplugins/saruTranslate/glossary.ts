/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { resolveQuickLanguage } from "./quickLanguages";

export const MAX_GLOSSARY_RULES = 1000;
export const MAX_GLOSSARY_BYTES = 600000;
export interface GlossaryEntry { source: string; replacement: string; language: string; servers?: string[]; }
export const glossaryScope = (entry: GlossaryEntry) => [...entry.servers ?? []].sort().join(",");
export const validGlossarySize = (entries: GlossaryEntry[]) => entries.length <= MAX_GLOSSARY_RULES && JSON.stringify(entries).length <= MAX_GLOSSARY_BYTES;

let parsedRaw: string | undefined;
let parsedEntries: GlossaryEntry[] = [];

/** Read-only cached parse: message rendering calls this for every visible message. */
export function parseGlossary(raw: string | undefined): GlossaryEntry[] {
    const key = raw ?? "";
    if (key === parsedRaw) return parsedEntries;
    parsedRaw = key;
    parsedEntries = [];
    try {
        const value: unknown = JSON.parse(key || "[]");
        if (!Array.isArray(value) || value.length > MAX_GLOSSARY_RULES || key.length > MAX_GLOSSARY_BYTES) return parsedEntries;
        parsedEntries = value.filter((entry): entry is GlossaryEntry => entry && typeof entry === "object"
            && typeof entry.source === "string" && !!entry.source.trim() && entry.source.length <= 200
            && typeof entry.replacement === "string" && !!entry.replacement.trim() && entry.replacement.length <= 200
            && typeof entry.language === "string" && !!entry.language && entry.language.length <= 40
            && (entry.servers === undefined || Array.isArray(entry.servers) && entry.servers.length > 0 && entry.servers.length <= 500 && entry.servers.every((id: unknown) => typeof id === "string" && /^(?:dm|\d{1,22})$/.test(id))))
            .map(entry => ({ source: entry.source, replacement: entry.replacement, language: entry.language, ...(entry.servers ? { servers: [...new Set(entry.servers)].sort() } : {}) }));
        return parsedEntries;
    } catch { return parsedEntries; }
}

const filtered = new WeakMap<GlossaryEntry[], WeakMap<Record<string, string>, Map<string, GlossaryEntry[]>>>();

/** Every message asks for the same list: filter and dedupe once per parsed glossary, language list and context. */
export function glossaryForLanguage(raw: string | undefined, target: string, languages: Record<string, string>, guildId?: string, caseSensitive = false) {
    const entries = parseGlossary(raw);
    let byLanguages = filtered.get(entries);
    if (!byLanguages) filtered.set(entries, byLanguages = new WeakMap());
    let cache = byLanguages.get(languages);
    if (!cache) byLanguages.set(languages, cache = new Map());
    const scope = guildId ?? "dm";
    const key = `${target}\u0000${scope}\u0000${caseSensitive}`;
    const cached = cache.get(key);
    if (cached) return cached;
    const matches = entries.filter(entry => resolveQuickLanguage(entry.language, languages) === target && (!entry.servers || entry.servers.includes(scope)));
    const resolved = new Map<string, GlossaryEntry>();
    for (const entry of matches.sort((a, b) => Number(!!a.servers) - Number(!!b.servers))) resolved.set(caseSensitive ? entry.source : entry.source.toLowerCase(), entry);
    const result = [...resolved.values()];
    cache.set(key, result);
    return result;
}

export function putGlossary(entries: GlossaryEntry[], entry: GlossaryEntry, original?: GlossaryEntry, caseSensitive = false) {
    const same = (item: GlossaryEntry) => (caseSensitive ? item.source === entry.source : item.source.toLowerCase() === entry.source.toLowerCase()) && item.language.toLowerCase() === entry.language.toLowerCase();
    const next = entries.flatMap(item => {
        if (original && JSON.stringify(item) === JSON.stringify(original)) return [];
        if (!same(item) || !!item.servers !== !!entry.servers) return [item];
        if (!entry.servers) return [];
        const remaining = item.servers?.filter(id => !entry.servers?.includes(id)) ?? [];
        return remaining.length ? [{ ...item, servers: remaining }] : [];
    });
    next.push(entry);
    if (!validGlossarySize(next)) throw Error("limit");
    return next;
}
