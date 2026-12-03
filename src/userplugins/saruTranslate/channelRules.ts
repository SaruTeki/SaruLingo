/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface ChannelRule {
    ignored?: boolean;
    guildId?: string | null;
    receivedOutput?: string;
    sentOutput?: string;
}

export function parseChannelRules(value: string): Record<string, ChannelRule> {
    try {
        const parsed: unknown = JSON.parse(value);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
        return Object.fromEntries(Object.entries(parsed).flatMap(([id, rule]) => {
            if (!/^\d{1,22}$/.test(id) || !rule || typeof rule !== "object" || Array.isArray(rule)) return [];
            return [[id, {
                ...((rule.guildId === null || typeof rule.guildId === "string" && /^\d{1,22}$/.test(rule.guildId)) ? { guildId: rule.guildId } : {}),
                ...(typeof rule.ignored === "boolean" ? { ignored: rule.ignored } : {}),
                ...(typeof rule.receivedOutput === "string" ? { receivedOutput: rule.receivedOutput } : {}),
                ...(typeof rule.sentOutput === "string" ? { sentOutput: rule.sentOutput } : {})
            }]];
        }));
    } catch {
        return {};
    }
}

export function resolveChannelRule(value: string, id: string, parentId?: string): ChannelRule | undefined {
    const rules = parseChannelRules(value);
    return parentId ? { ...rules[parentId], ...rules[id] } : rules[id];
}
