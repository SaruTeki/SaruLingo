/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { escapeRegExp } from "@utils/text";

import { GlossaryEntry } from "./glossary";
import { parseIgnoredPassages } from "./ignoredPassages";

export interface ProtectionOptions {
    protectedWords: string;
    caseSensitive: boolean;
    protectDiscord: boolean;
    ignoredPassages?: string;
    glossary?: GlossaryEntry[];
}

export interface TextPart {
    text: string;
    protected: boolean;
    replacement?: string;
}

export async function translateWithContext<T extends { text: string; sourceLanguage: string; }>(
    text: string, options: ProtectionOptions, translator: (text: string) => Promise<T>
): Promise<{ text: string; sourceLanguage: string; }> {
    const parts = splitProtected(text, options);
    if (!parts.some(p => p.protected) || !parts.some(p => !p.protected && /[\p{L}\p{N}]/u.test(p.text)))
        return translateProtected(text, options, translator);
    const nonce = Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(16)).join("");
    const prefix = `SARUKEEP${nonce}X`;
    if (text.includes(prefix)) return translateProtected(text, options, translator);
    const entries: { token: string; original: string; }[] = [];
    const masked = parts.map(part => {
        if (!part.protected) return part.text;
        const token = `${prefix}${entries.length}END`;
        entries.push({ token, original: part.replacement ?? part.text });
        return token;
    }).join("");
    const result = await translator(masked);
    if (typeof result.text !== "string" || !result.text.trim()) throw new Error("Le service a renvoyé une traduction vide.");
    let restored = result.text;
    for (const entry of entries) {
        if (restored.split(entry.token).length !== 2) return translateProtected(text, options, translator);
    }
    for (const entry of entries) restored = restored.replace(entry.token, () => entry.original);
    if (restored.includes(prefix)) return translateProtected(text, options, translator);
    return { text: restored, sourceLanguage: result.sourceLanguage };
}

export function parseWords(raw: string, caseSensitive = false): string[] {
    const seen = new Set<string>();
    return raw.split(/\r?\n/u).map(w => w.trim()).filter(word => {
        const key = caseSensitive ? word : word.toLowerCase();
        if (!word || seen.has(key)) return false;
        seen.add(key);
        return true;
    }).sort((a, b) => b.length - a.length);
}

export function splitProtected(text: string, options: ProtectionOptions): TextPart[] {
    const words = parseWords(options.protectedWords, options.caseSensitive);
    const alternatives: string[] = [];
    const passages = parseIgnoredPassages(options.ignoredPassages).sort((a, b) => b.length - a.length);
    if (passages.length) alternatives.push(...passages.map(passage => escapeRegExp(passage).replace(/\r?\n/gu, "\\r?\\n")));
    if (options.protectDiscord) {
        alternatives.push("```[\\s\\S]*?(?:```|$)", "(?<ticks>`{1,2})[^\\n]*?(?:\\k<ticks>|(?=\\n|$))", "https?://[^\\s<>]+", "<(?:(?:@!?|@&|#)\\d+|a?:\\w+:\\d+|t:\\d+(?::[tTdDfFR])?)>", "@everyone\\b", "@here\\b");
    }
    if (words.length) {
        alternatives.push(`(?<![\\p{L}\\p{N}\\p{M}_])(?:${words.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}\\p{M}_])`);
    }
    if (!alternatives.length) return applyGlossary([{ text, protected: false }], options);

    const pattern = new RegExp(alternatives.join("|"), options.caseSensitive ? "gu" : "giu");
    const parts: TextPart[] = [];
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
        if (match.index > cursor) parts.push({ text: text.slice(cursor, match.index), protected: false });
        parts.push({ text: match[0], protected: true });
        cursor = match.index + match[0].length;
    }
    if (cursor < text.length) parts.push({ text: text.slice(cursor), protected: false });
    return applyGlossary(parts, options);
}

function applyGlossary(parts: TextPart[], options: ProtectionOptions): TextPart[] {
    const glossary = [...options.glossary ?? []].sort((a, b) => b.source.length - a.source.length);
    if (!glossary.length) return parts;
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}\\p{M}_])(?:${glossary.map(entry => escapeRegExp(entry.source)).join("|")})(?![\\p{L}\\p{N}\\p{M}_])`, options.caseSensitive ? "gu" : "giu");
    return parts.flatMap(part => {
        if (part.protected) return [part];
        const result: TextPart[] = [];
        let cursor = 0;
        for (const match of part.text.matchAll(pattern)) {
            if (match.index > cursor) result.push({ text: part.text.slice(cursor, match.index), protected: false });
            const entry = glossary.find(entry => options.caseSensitive ? entry.source === match[0] : entry.source.toLowerCase() === match[0].toLowerCase());
            result.push({ text: match[0], protected: true, replacement: entry?.replacement });
            cursor = match.index + match[0].length;
        }
        if (cursor < part.text.length) result.push({ text: part.text.slice(cursor), protected: false });
        return result;
    });
}

export async function translateProtected<T extends { text: string; sourceLanguage: string; }>(
    text: string,
    options: ProtectionOptions,
    translator: (text: string) => Promise<T>
): Promise<{ text: string; sourceLanguage: string; }> {
    const parts = splitProtected(text, options);
    const jobs = parts.filter(p => !p.protected && /[\p{L}\p{N}]/u.test(p.text));
    if (jobs.length > 60) throw new Error("Trop de fragments à traduire dans ce message. Réduis sa longueur.");

    let sourceLanguage = "Texte protégé";
    let next = 0;
    let failed = false;
    async function worker() {
        while (!failed && next < jobs.length) {
            const part = jobs[next++];
            const leading = part.text.match(/^\s*/u)?.[0] ?? "";
            const trailing = part.text.match(/\s*$/u)?.[0] ?? "";
            const result = await translator(part.text.trim()).catch(error => {
                failed = true;
                throw error;
            });
            if (typeof result.text !== "string" || !result.text.trim()) {
                failed = true;
                throw new Error("Le service a renvoyé une traduction vide.");
            }
            part.text = leading + result.text.trim() + trailing;
            sourceLanguage = result.sourceLanguage;
        }
    }
    await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, () => worker()));
    return { text: parts.map(p => p.replacement ?? p.text).join(""), sourceLanguage };
}
