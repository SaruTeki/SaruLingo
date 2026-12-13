/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

async function load(file) {
    const bundle = await build({ entryPoints: [`src/userplugins/saruTranslate/${file}.ts`], bundle: true, write: false, format: "esm", platform: "node" });
    return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
}

const { buildChannelIndex, matchChannelIds } = await load("channelIndex");

function catalog(channelCount, threadCount) {
    const channels = [];
    for (let index = 0; index < channelCount; index++) {
        channels.push({ id: `channel-${index}`, name: `channel ${index}`, type: 0, parent_id: null });
    }
    for (let index = 0; index < threadCount; index++) {
        const parent = channels[(index * 7) % channelCount];
        channels.push({ id: `thread-${index}`, name: `thread ${index}`, type: 11, parent_id: parent.id });
    }
    return channels;
}

function labels(index) {
    return new Map(index.ids.map(id => {
        const channel = index.getChannel(id);
        return [id, `${channel?.name ?? id} ${id} ${channel?.parent_id ?? ""}`.toLowerCase()];
    }));
}

// Same derivation as the previous panel code, kept to compare the index output.
function legacy(entries, extraIds, lookup) {
    const ids = [...new Set([...entries.map(channel => channel.id), ...extraIds, ...entries.filter(channel => [10, 11, 12].includes(channel.type) && channel.parent_id).map(channel => channel.parent_id)])];
    const isThread = id => [10, 11, 12].includes(lookup(id)?.type ?? -1);
    const children = id => ids.filter(child => isThread(child) && lookup(child)?.parent_id === id);
    const ordered = ids.filter(id => !ids.includes(lookup(id)?.parent_id)).flatMap(id => [id, ...ids.filter(child => lookup(child)?.parent_id === id)]);
    return { ids, ordered, children };
}

test("index : 5 000 salons et 5 000 fils restent ordonnés", () => {
    const entries = catalog(5000, 5000);
    const byId = new Map(entries.map(channel => [channel.id, channel]));
    let lookups = 0;
    const index = buildChannelIndex(entries, [], id => { lookups++; return byId.get(id); });

    assert.equal(lookups, 0);
    assert.equal(index.ids.length, 10000);
    assert.equal(index.ordered.length, 10000);
    assert.equal(index.threads.size, 5000);
    assert.equal([...index.children.values()].reduce((total, list) => total + list.length, 0), 5000);

    const position = new Map(index.ordered.map((id, offset) => [id, offset]));
    for (const thread of entries.filter(channel => channel.type === 11)) {
        assert.ok(position.get(thread.parent_id) < position.get(thread.id));
    }

    const map = labels(index);
    assert.equal(matchChannelIds(index, map, "").length, 10000);
    const thread = entries.find(channel => channel.id === "thread-4999");
    const match = matchChannelIds(index, map, "thread 4999");
    assert.deepEqual(match, [thread.parent_id, "thread-4999"]);
    assert.deepEqual(matchChannelIds(index, map, "absent"), []);
});

test("index : même résultat que l'ancien calcul", () => {
    const entries = catalog(200, 200);
    const byId = new Map(entries.map(channel => [channel.id, channel]));
    const lookup = id => byId.get(id);
    const index = buildChannelIndex(entries, [], lookup);
    const old = legacy(entries, [], lookup);

    assert.deepEqual(index.ids, old.ids);
    assert.deepEqual(index.ordered, old.ordered);
    assert.deepEqual(index.ids.map(id => index.children.get(id) ?? []), old.ids.map(old.children));
});

test("index : fils et salons supplémentaires, forum sans fil", () => {
    const entries = [
        { id: "forum", name: "forum", type: 15, parent_id: null },
        { id: "text", name: "text", type: 0, parent_id: null }
    ];
    const extra = { id: "rule-only", name: "rule only", type: 0, parent_id: null };
    let lookups = 0;
    const index = buildChannelIndex(entries, ["rule-only", "rule-only", "missing"], id => {
        lookups++;
        if (id === "rule-only") return extra;
        return undefined;
    });

    assert.equal(lookups, 2);
    assert.deepEqual(index.ids, ["forum", "text", "rule-only", "missing"]);
    assert.ok(index.groups.has("forum"));
    assert.ok(!index.groups.has("text"));
    assert.equal(index.threads.size, 0);
    assert.deepEqual(index.ordered, ["forum", "text", "rule-only", "missing"]);
});
