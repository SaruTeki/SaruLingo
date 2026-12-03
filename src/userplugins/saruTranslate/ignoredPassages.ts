/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const MAX_IGNORED_PASSAGES = 50;
export const MAX_PASSAGE_LENGTH = 4000;
export const MAX_PASSAGES_LENGTH = 24000;

export function validIgnoredPassages(passages: string[]) {
    return passages.length <= MAX_IGNORED_PASSAGES && passages.every(text => text.trim() && text.length <= MAX_PASSAGE_LENGTH)
        && passages.reduce((total, text) => total + text.length, 0) <= MAX_PASSAGES_LENGTH;
}

export function parseIgnoredPassages(raw: string | undefined): string[] {
    try {
        const value: unknown = JSON.parse(raw || "[]");
        if (!Array.isArray(value)) return [];
        const passages = [...new Set(value.filter((text): text is string => typeof text === "string" && !!text.trim()))];
        return validIgnoredPassages(passages) ? passages : [];
    } catch {
        return [];
    }
}
