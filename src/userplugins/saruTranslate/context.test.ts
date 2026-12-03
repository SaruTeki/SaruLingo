/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { translateWithContext } from "./protection";
const options = { protectedWords: "np", caseSensitive: false, protectDiscord: true };
const tokenPattern = /SARUKEEP[a-f0-9]+X\d+END/g;
test("phrase entiere transmise sans envoyer les exclusions", async () => {
    let calls = 0;
    const result = await translateWithContext("Il est lourd np, il spam sans arrêt.", options, async text => {
        calls++;
        assert.ok(text.startsWith("Il est lourd "));
        assert.ok(text.endsWith(", il spam sans arrêt."));
        assert.ok(!text.includes("np"));
        return { text: `He's annoying ${text.match(tokenPattern)?.[0]}, he keeps spamming.`, sourceLanguage: "fr" };
    });
    assert.equal(calls, 1);
    assert.equal(result.text, "He's annoying np, he keeps spamming.");
});
test("marqueurs supprimes ou modifies : repli sans perte des exclusions", async () => {
    for (const response of ["marker lost", "SARUKEEPbrokenEND"]) {
        const result = await translateWithContext("bonjour np salut", options, async text => ({ text: text.includes("SARUKEEP") ? response : text.toUpperCase(), sourceLanguage: "fr" }));
        assert.equal(result.text, "BONJOUR np SALUT");
    }
});
test("marqueur duplique : repli", async () => {
    const result = await translateWithContext("bonjour np", options, async text => ({ text: text.includes("SARUKEEP") ? text + text : "HELLO", sourceLanguage: "fr" }));
    assert.equal(result.text, "HELLO np");
});
test("casse, repetitions, code et mentions restitues exactement", async () => {
    const input = "bonjour NP np <@123> `secret` salut";
    const result = await translateWithContext(input, options, async text => ({ text, sourceLanguage: "fr" }));
    assert.equal(result.text, input);
});
test("aucun appel quand tout est protege", async () => {
    assert.equal((await translateWithContext("NP np", options, async () => { throw Error("Forbidden"); })).text, "NP np");
});
test("echec reseau propage sans nouvelle requete", async () => {
    let calls = 0;
    await assert.rejects(translateWithContext("bonjour np", options, async () => { calls++; throw Error("offline"); }), /offline/);
    assert.equal(calls, 1);
});
test("ordre naturel des marqueurs autorise sans changer les mots", async () => {
    const result = await translateWithContext("bonjour np gg", { ...options, protectedWords: "np\ngg" }, async text => {
        const tokens = text.match(tokenPattern) ?? [];
        return { text: `${tokens[1]} hello ${tokens[0]}`, sourceLanguage: "fr" };
    });
    assert.equal(result.text, "gg hello np");
});
test("reponse vide refusee", async () => {
    await assert.rejects(translateWithContext("bonjour np", options, async () => ({ text: "", sourceLanguage: "fr" })), /vide/);
});
