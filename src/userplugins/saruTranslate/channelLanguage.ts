/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { resolveQuickLanguage } from "./quickLanguages";

const flags: Record<string, string> = { "🇫🇷": "fr", "🇩🇪": "de", "🇬🇧": "en", "🇺🇸": "en", "🇪🇸": "es", "🇮🇹": "it", "🇵🇹": "pt", "🇧🇷": "pt", "🇯🇵": "ja", "🇰🇷": "ko", "🇷🇺": "ru", "🇵🇱": "pl", "🇳🇱": "nl", "🇹🇷": "tr", "🇺🇦": "uk" };
const displayNames = ["fr", "en", "de", "es"].map(locale => new Intl.DisplayNames(locale, { type: "language" }));
const normalize = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function channelLanguageFromName(name: string, languages: Record<string, string>): string | undefined {
    const candidates = new Set<string>();
    const add = (code: string) => {
        const resolved = resolveQuickLanguage(code, languages);
        if (resolved && resolved !== "auto" && Object.hasOwn(languages, resolved)) candidates.add(resolved);
    };
    for (const [flag, code] of Object.entries(flags)) if (name.includes(flag)) add(code);
    const normalized = ` ${normalize(name)} `;
    for (const [code, label] of Object.entries(languages)) {
        if (!code || code === "auto") continue;
        const names = [label];
        for (const display of displayNames) {
            try { names.push(display.of(code.replaceAll("_", "-")) ?? label); } catch { continue; }
        }
        try { names.push(new Intl.DisplayNames(code.replaceAll("_", "-"), { type: "language" }).of(code.replaceAll("_", "-")) ?? label); } catch { names.push(label); }
        if (names.some(label => normalize(label).length >= 2 && normalize(label) !== normalize(code) && normalized.includes(` ${normalize(label)} `))) add(code);
    }
    if (!candidates.size) {
        const prefix = normalize(name).split(" ")[0];
        if (["fr", "en", "de", "es"].includes(prefix)) add(prefix);
    }
    return candidates.size === 1 ? [...candidates][0] : undefined;
}

export async function inferChannelLanguage(name: string, samples: string[], languages: Record<string, string>, detect: (text: string) => Promise<string | undefined>) {
    const named = channelLanguageFromName(name, languages);
    if (named) return { code: named, from: "name" as const };
    const texts = [...new Set(samples.map(text => text.slice(0, 500)).filter(text => (text.match(/\p{L}/gu)?.length ?? 0) >= 30))].slice(0, 3);
    if (texts.length < 2) return;
    const votes = new Map<string, number>();
    for (const text of texts) {
        const detected = await detect(text);
        const code = detected ? resolveQuickLanguage(detected, languages) : undefined;
        if (!code || code === "auto" || !Object.hasOwn(languages, code)) continue;
        votes.set(code, (votes.get(code) ?? 0) + 1);
        if (votes.get(code) === 2) return { code, from: "messages" as const };
    }
}
