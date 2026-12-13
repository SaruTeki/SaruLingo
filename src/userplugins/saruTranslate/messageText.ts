/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Message } from "@vencord/discord-types";

interface EmbedLike {
    type?: string;
    title?: string;
    description?: string;
    fields?: { name?: string; value?: string; }[];
    rawDescription?: string;
}

function embedLines(embed: EmbedLike) {
    const lines = embed.type === "auto_moderation_message"
        ? [embed.rawDescription]
        : [embed.title, embed.description, ...(embed.fields ?? []).flatMap(field => [field.name, field.value])];
    return lines.filter((line): line is string => !!line?.trim());
}

const embedText = (embeds: EmbedLike[] = []) => embeds.flatMap(embedLines).join("\n");

const snapshotOf = (message: Message) => message.messageSnapshots?.[0]?.message;

function messageText(message: Message) {
    const content = message.content || snapshotOf(message)?.content || "";
    return content.trim() ? content : "";
}

/** Text of every embed with a title, a description or fields, forwarded embeds included. */
export function getEmbedText(message: Message) {
    return embedText(message.embeds) || embedText(snapshotOf(message)?.embeds);
}

/** Message text, with the text of rich embeds when asked. */
export function getMessageContent(message: Message, includeEmbeds = false) {
    const text = messageText(message);
    if (!includeEmbeds) return text;
    return [text, getEmbedText(message)].filter(Boolean).join("\n");
}
