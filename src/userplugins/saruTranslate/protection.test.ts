/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { parseWords, ProtectionOptions, splitProtected, translateProtected } from "./protection";

const defaults: ProtectionOptions = { protectedWords: "np", caseSensitive: false, protectDiscord: true };
const protectedText = (text: string, options: ProtectionOptions = defaults) => splitProtected(text, options).filter(p => p.protected).map(p => p.text);

test("Très bien np : seul le texte non protégé est envoyé au traducteur", async () => {
    const calls: string[] = [];
    const result = await translateProtected("Très bien np", defaults, async text => {
        calls.push(text);
        return { text: "Very good", sourceLanguage: "French" };
    });
    assert.deepEqual(calls, ["Très bien"]);
    assert.equal(result.text, "Very good np");
});

test("casse originale conservée, occurrences multiples et ponctuation", () => {
    assert.deepEqual(protectedText("np, NP! (Np) np?"), ["np", "NP", "Np", "np"]);
});

test("aucune correspondance au milieu d’un mot Unicode, nombre ou identifiant", () => {
    assert.deepEqual(protectedText("npcs anp np2 np_ énp npé 日本np np日本 np\u0301"), []);
});

test("mode sensible à la casse", () => {
    assert.deepEqual(protectedText("np NP Np", { ...defaults, caseSensitive: true }), ["np"]);
});

test("expressions, doublons, CRLF et lignes vides", () => {
    assert.deepEqual(parseWords("  np \r\nNP\r\n\r\nSaruTeki_\r\ntrès bien"), ["SaruTeki_", "très bien", "np"]);
    assert.deepEqual(protectedText("très bien np", { ...defaults, protectedWords: "très\ntrès bien\nnp" }), ["très bien", "np"]);
});

test("caractères de regex interprétés littéralement", () => {
    assert.deepEqual(protectedText("c++ a.b [ok] cZZ aXb", { ...defaults, protectedWords: "c++\na.b\n[ok]" }), ["c++", "a.b", "[ok]"]);
});

test("mentions, salons, rôles, emojis et timestamps", () => {
    const values = ["<@123>", "<@!123>", "<@&123>", "<#123>", "<:hello:123>", "<a:dance:123>", "<t:123:F>", "@everyone", "@here"];
    assert.deepEqual(protectedText(values.join(" bonjour ")), values);
});

test("liens et code contenant des mots exclus ne sont pas découpés", () => {
    const values = ["https://example.com/np?q=1", "`np = hello`", "```js\nconst np = 1;\n```"];
    assert.deepEqual(protectedText(values.join(" bonjour ")), values);
});

test("code non fermé conservé jusqu’à la fin", () => {
    assert.deepEqual(protectedText("bonjour ```js\nnp"), ["```js\nnp"]);
    assert.deepEqual(protectedText("bonjour `np"), ["`np"]);
    assert.deepEqual(protectedText("bonjour `hello\nnp"), ["`hello", "np"]);
});

test("code inline à deux accents graves et accent grave interne", () => {
    assert.deepEqual(protectedText("bonjour ``hello ` np`` salut"), ["``hello ` np``"]);
});

test("protection Discord désactivable et liste vide", () => {
    assert.deepEqual(protectedText("bonjour <@123> np", { ...defaults, protectDiscord: false }), ["np"]);
    assert.deepEqual(protectedText("bonjour np", { ...defaults, protectedWords: "", protectDiscord: false }), []);
});

test("espaces et sauts de ligne autour des exclusions conservés", async () => {
    const result = await translateProtected("  bonjour \nnp\t salut  ", defaults, async text => ({ text: text === "bonjour" ? "hello" : "hi", sourceLanguage: "fr" }));
    assert.equal(result.text, "  hello \nnp\t hi  ");
});

test("aucun appel pour un texte entièrement protégé, vide ou ponctué", async () => {
    for (const text of ["", "np", "np NP!", "...  ", "<@123> `hello`", "https://example.com"]) {
        const result = await translateProtected(text, defaults, async () => { throw new Error("Appel interdit"); });
        assert.equal(result.text, text);
    }
});

test("ordre conservé malgré des réponses asynchrones dans un autre ordre", async () => {
    const input = "un np deux np trois";
    const result = await translateProtected(input, defaults, async text => {
        await new Promise(resolve => setTimeout(resolve, text === "un" ? 20 : 1));
        return { text: text.toUpperCase(), sourceLanguage: "fr" };
    });
    assert.equal(result.text, "UN np DEUX np TROIS");
});

test("maximum de trois appels simultanés", async () => {
    let active = 0;
    let maximum = 0;
    await translateProtected("un np deux np trois np quatre np cinq", defaults, async text => {
        active++;
        maximum = Math.max(maximum, active);
        await new Promise(resolve => setTimeout(resolve, 2));
        active--;
        return { text, sourceLanguage: "fr" };
    });
    assert.equal(maximum, 3);
});

test("échec réseau propagé, aucune traduction partielle retournée", async () => {
    await assert.rejects(translateProtected("bonjour np salut", defaults, async () => { throw new Error("Offline"); }), /Offline/);
});

test("réponse vide refusée", async () => {
    await assert.rejects(translateProtected("bonjour np", defaults, async () => ({ text: " ", sourceLanguage: "fr" })), /vide/);
});

test("limite de fragments vérifiée avant tout appel réseau", async () => {
    await assert.rejects(translateProtected(Array(62).fill("bonjour").join(" np "), defaults, async () => { throw new Error("Appel interdit"); }), /Trop de fragments/);
});

test("les fragments ne peuvent jamais modifier les octets des exclusions", async () => {
    const options = { ...defaults, protectedWords: "np\nSaruTeki_\ntrès bien\nc++" };
    for (const term of ["np", "NP", "SaruTeki_", "très bien", "c++"]) {
        for (const template of [`bonjour ${term}`, `${term} bonjour`, `bonjour ${term} salut`, ` ${term}! ${term}? `]) {
            const protectedBefore = protectedText(template, options);
            const result = await translateProtected(template, options, async text => ({ text: text.toUpperCase(), sourceLanguage: "fr" }));
            assert.deepEqual(protectedText(result.text, options), protectedBefore);
        }
    }
});
