/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface IndexedChannel {
    id: string;
    name?: string;
    type: number;
    parent_id?: string | null;
    recipients?: string[];
    guild_id?: string | null;
}

export interface ChannelIndex {
    ids: string[];
    idSet: Set<string>;
    ordered: string[];
    children: Map<string, string[]>;
    threads: Set<string>;
    groups: Set<string>;
    getChannel(id: string): IndexedChannel | undefined;
}

const THREAD_TYPES = new Set([10, 11, 12]);
const GROUP_TYPES = new Set([15, 16]);
const isThreadType = (type: number | undefined) => THREAD_TYPES.has(type ?? -1);

export function buildChannelIndex(catalog: readonly IndexedChannel[], extraIds: readonly string[], lookup: (id: string) => IndexedChannel | undefined): ChannelIndex {
    const ids: string[] = [];
    const idSet = new Set<string>();
    const channels = new Map<string, IndexedChannel | undefined>();
    const add = (id: string) => {
        if (idSet.has(id)) return;
        idSet.add(id);
        ids.push(id);
    };

    for (const channel of catalog) {
        channels.set(channel.id, channel);
        add(channel.id);
    }
    for (const id of extraIds) add(id);
    for (const channel of catalog) if (isThreadType(channel.type) && channel.parent_id) add(channel.parent_id);

    // Each id is resolved once. Missing channels stay undefined until a store update rebuilds the index.
    const getChannel = (id: string) => {
        if (!channels.has(id)) channels.set(id, lookup(id));
        return channels.get(id);
    };

    const children = new Map<string, string[]>();
    const threads = new Set<string>();
    for (const id of ids) {
        const channel = getChannel(id);
        if (!isThreadType(channel?.type)) continue;
        threads.add(id);
        const parent = channel?.parent_id;
        if (parent && idSet.has(parent)) {
            const list = children.get(parent);
            if (list) list.push(id);
            else children.set(parent, [id]);
        }
    }

    const ordered = ids
        .filter(id => {
            const parent = getChannel(id)?.parent_id;
            return !parent || !idSet.has(parent);
        })
        .flatMap(id => [id, ...(children.get(id) ?? [])]);

    const groups = new Set(ids.filter(id => GROUP_TYPES.has(getChannel(id)?.type ?? -1) || (children.get(id)?.length ?? 0) > 0));

    return { ids, idSet, ordered, children, threads, groups, getChannel };
}

export function matchChannelIds(index: ChannelIndex, labels: Map<string, string>, search: string): string[] {
    const found = new Set(index.ids.filter(id => labels.get(id)?.includes(search)));
    return index.ordered.filter(id => found.has(id) || index.children.get(id)?.some(child => found.has(child)));
}
