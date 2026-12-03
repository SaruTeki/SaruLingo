/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ChannelRule } from "./channelRules";

export type UserRule = ChannelRule;
export function parseUserRules(raw: string | undefined): Record<string, UserRule> {
    try {
        if (!raw || raw.length > 500000) return {};
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.keys(parsed).length > 500) return {};
        return Object.fromEntries(Object.entries(parsed).filter(([id, rule]) => /^\d{1,22}$/.test(id) && rule && typeof rule === "object" && !Array.isArray(rule) && Object.entries(rule).every(([key, value]) => key === "ignored" ? typeof value === "boolean" : ["receivedOutput", "sentOutput"].includes(key) && typeof value === "string" && value.length <= 40 && /^[a-z][a-z0-9_-]*$/i.test(value))));
    } catch { return {}; }
}

let previous: string | undefined;
let cached: Record<string, UserRule> = {};
export function userRule(raw: string | undefined, id?: string): UserRule | undefined {
    if (raw !== previous) { previous = raw; cached = parseUserRules(raw); }
    return id ? cached[id] : undefined;
}

export function directRecipient(channel: { type: number; recipients: string[]; } | undefined): string | undefined {
    return channel?.type === 1 && channel.recipients?.length === 1 ? channel.recipients[0] : undefined;
}
