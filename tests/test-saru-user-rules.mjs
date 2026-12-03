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
const { parseUserRules, userRule, directRecipient } = await load("userRules");
const { readBackup, exportBackup } = await load("profiles");
test("personnes : regles valides, cache actualise et isolation", () => {
    const raw = '{"123":{"ignored":true,"receivedOutput":"fr","sentOutput":"de"}}';
    assert.equal(userRule(raw, "123").sentOutput, "de");
    assert.equal(userRule(raw, "456"), undefined);
    assert.equal(userRule('{"123":{"ignored":false}}', "123").ignored, false);
    assert.equal(userRule('{}', '123'), undefined);
    for (const bad of ['[]', '{"bad":{"ignored":true}}', '{"123":{"ignored":"yes"}}', '{"123":{"sentOutput":"<invalid>"}}', '{"123":{"secret":"bad"}}']) assert.deepEqual(parseUserRules(bad), {});
});
test("seuls les MP individuels ont un destinataire prioritaire", () => {
    assert.equal(directRecipient({ type: 1, recipients: ['123'] }), '123');
    assert.equal(directRecipient({ type: 3, recipients: ['123'] }), undefined);
    assert.equal(directRecipient({ type: 1, recipients: [] }), undefined);
    assert.equal(directRecipient(undefined), undefined);
});
test("sauvegardes : personnes et contexte des salons conserves", () => {
    const value = { userRules: '{"123":{"ignored":true,"sentOutput":"de"}}', channelRules: '{"456":{"guildId":null,"receivedOutput":"fr"},"789":{"guildId":"111","ignored":true}}' };
    assert.deepEqual(readBackup(exportBackup(value)), value);
    assert.throws(() => readBackup(JSON.stringify({ format: 'SaruLingo', version: 1, data: { userRules: '{"123":{"ignored":"yes"}}' } })));
});
