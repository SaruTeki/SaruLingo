/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { TranslationValue } from "./utils";

export const MAX_CACHE_ENTRIES = 500;
export const MAX_CACHE_BYTES = 2 * 1024 * 1024;
const entries = new Map<string, TranslationValue>();
const pending = new Map<string, Promise<TranslationValue>>();
let bytes = 0;
let generation = 0;
let configuration = "";

const entryBytes = (key: string, value: TranslationValue) => 2 * (key.length + value.text.length + value.sourceLanguage.length) + 128;

export function clearTranslationCache() {
    entries.clear();
    pending.clear();
    bytes = 0;
    generation++;
}

export function syncTranslationCache(next: string) {
    if (configuration === next) return;
    clearTranslationCache();
    configuration = next;
}

export function peekTranslationCache(key: string): TranslationValue | undefined {
    const value = entries.get(key);
    if (!value) return;
    entries.delete(key);
    entries.set(key, value);
    return { ...value };
}

export async function cachedTranslation(key: string, run: () => Promise<TranslationValue>): Promise<TranslationValue> {
    const cached = peekTranslationCache(key);
    if (cached) return cached;
    const existing = pending.get(key);
    if (existing) return { ...await existing };
    const version = generation;
    const request = run();
    const tracked = pending.size < MAX_CACHE_ENTRIES;
    if (tracked) pending.set(key, request);
    try {
        const value = await request;
        const size = entryBytes(key, value);
        if (version === generation && size <= MAX_CACHE_BYTES) {
            const previous = entries.get(key);
            if (previous) { bytes -= entryBytes(key, previous); entries.delete(key); }
            while (entries.size && (entries.size >= MAX_CACHE_ENTRIES || bytes + size > MAX_CACHE_BYTES)) {
                const oldest = entries.entries().next().value;
                if (!oldest) break;
                bytes -= entryBytes(oldest[0], oldest[1]);
                entries.delete(oldest[0]);
            }
            entries.set(key, { ...value });
            bytes += size;
        }
        return { ...value };
    } finally {
        if (tracked && pending.get(key) === request) pending.delete(key);
    }
}
