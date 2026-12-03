/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { GlossaryEntry, MAX_GLOSSARY_BYTES, MAX_GLOSSARY_RULES, parseGlossary, validGlossarySize } from "./glossary";
import { parseWords } from "./protection";

export interface Vocabulary { format: "SaruLingo-vocabulary"; version: 1 | 2; protectedWords: string[]; glossary: GlossaryEntry[]; }
export const MAX_VOCABULARY_BYTES = MAX_GLOSSARY_BYTES * 3 + 100000;

export function exportVocabulary(words: string, glossary: string): Vocabulary {
    return { format: "SaruLingo-vocabulary", version: 2, protectedWords: parseWords(words, true), glossary: parseGlossary(glossary) };
}

export function readVocabulary(raw: string): Vocabulary {
    if (raw.length > MAX_VOCABULARY_BYTES) throw Error("tooLarge");
    let value: unknown;
    try { value = JSON.parse(raw); } catch { throw Error("invalidFile"); }
    if (!value || typeof value !== "object" || !("format" in value) || value.format !== "SaruLingo-vocabulary"
        || !("version" in value) || (value.version !== 1 && value.version !== 2) || !("protectedWords" in value) || !Array.isArray(value.protectedWords)
        || value.protectedWords.length > 12000 || !value.protectedWords.every(word => typeof word === "string" && !!word.trim() && !/[\r\n]/.test(word))
        || !("glossary" in value) || !Array.isArray(value.glossary) || value.glossary.length > MAX_GLOSSARY_RULES) throw Error("invalidFile");
    const glossary = parseGlossary(JSON.stringify(value.glossary));
    if (glossary.length !== value.glossary.length) throw Error("invalidFile");
    const protectedWords = parseWords(value.protectedWords.join("\n"), true);
    if (protectedWords.join("\n").length > 12000) throw Error("tooLarge");
    return { format: "SaruLingo-vocabulary", version: value.version, protectedWords, glossary };
}

export function mergeVocabulary(words: string, rawGlossary: string, incoming: Vocabulary, caseSensitive: boolean) {
    const mergedWords = parseWords(words + "\n" + incoming.protectedWords.join("\n"), caseSensitive).join("\n");
    const glossary = parseGlossary(rawGlossary);
    let conflicts = 0;
    const key = (entry: GlossaryEntry, scope: string) => JSON.stringify([caseSensitive ? entry.source : entry.source.toLowerCase(), entry.language.toLowerCase(), scope]);
    const seen = new Map(glossary.flatMap(entry => (entry.servers ?? ["global"]).map(scope => [key(entry, scope), entry] as const)));
    for (const entry of incoming.glossary) {
        const scopes = entry.servers ?? ["global"];
        const remaining = scopes.filter(scope => !seen.has(key(entry, scope)));
        if (scopes.some(scope => { const previous = seen.get(key(entry, scope)); return previous && previous.replacement !== entry.replacement; })) conflicts++;
        if (!remaining.length) continue;
        const next = { ...entry, ...(entry.servers ? { servers: remaining } : {}) };
        glossary.push(next); for (const scope of remaining) seen.set(key(next, scope), next);
    }
    if (mergedWords.length > 12000 || !validGlossarySize(glossary)) throw Error("tooLarge");
    return { protectedWords: mergedWords, glossary: JSON.stringify(glossary), conflicts };
}
