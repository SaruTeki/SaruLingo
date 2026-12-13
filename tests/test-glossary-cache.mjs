/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const escapeSource = "export const escapeRegExp = value => value;";

async function load() {
    const bundle = await build({
        stdin: { contents: "export * from \"./src/userplugins/saruTranslate/glossary\"; export * from \"./src/userplugins/saruTranslate/protection\";", resolveDir: process.cwd(), loader: "ts" },
        bundle: true,
        write: false,
        format: "esm",
        platform: "node",
        plugins: [{
            name: "text",
            setup(plugin) {
                plugin.onResolve({ filter: /^@utils\/text$/ }, () => ({ path: "text", namespace: "mock" }));
                plugin.onLoad({ filter: /.*/, namespace: "mock" }, () => ({ contents: escapeSource }));
            }
        }]
    });
    return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
}

const { glossaryForLanguage, splitProtected } = await load();
const languages = { en: "English", fr: "Français" };

function rules(count) {
    return Array.from({ length: count }, (_, index) => ({
        source: `mot${index}`,
        replacement: `word${index}`,
        language: index % 2 ? "en" : "fr",
        ...(index % 10 === 0 ? { servers: ["1"] } : {})
    }));
}

function split(text, glossary, extra = {}) {
    return splitProtected(text, { protectedWords: "", caseSensitive: false, protectDiscord: false, glossary, ...extra });
}

test("glossaire : 1 000 règles filtrées une seule fois", () => {
    const entries = rules(1000);
    entries[1] = { ...entries[1], servers: ["2"] };
    entries[999] = { source: "MOT3", replacement: "other", language: "en" };
    const raw = JSON.stringify(entries);

    const one = glossaryForLanguage(raw, "en", languages, "1");
    assert.equal(one.length, 498);
    assert.equal(one.some(entry => entry.source === "mot1"), false);
    assert.equal(glossaryForLanguage(raw, "en", languages, "1"), one);

    assert.equal(glossaryForLanguage(raw, "en", languages, "2").find(entry => entry.source === "mot1").replacement, "word1");
    assert.equal(glossaryForLanguage(raw, "fr", languages, "1").length, 500);
    assert.equal(glossaryForLanguage(raw, "en", languages, "1", true).length, 499);

    assert.deepEqual(one.filter(entry => entry.source.toLowerCase() === "mot3").map(entry => entry.replacement), ["other"]);
});

test("analyse : 1 000 règles compilées une fois, résultat stable", () => {
    const glossary = glossaryForLanguage(JSON.stringify(rules(1000)), "en", languages, "1");

    const parts = split("mot1, mot7 et mot999.", glossary);
    assert.equal(parts.map(part => part.text).join(""), "mot1, mot7 et mot999.");
    assert.deepEqual(parts.filter(part => part.protected).map(part => part.replacement), ["word1", "word7", "word999"]);
    assert.deepEqual(split("mot1, mot7 et mot999.", glossary), parts);

    const longest = glossaryForLanguage(JSON.stringify([
        { source: "salon", replacement: "channel", language: "en" },
        { source: "salon de jeu", replacement: "game room", language: "en" }
    ]), "en", languages);
    assert.deepEqual(split("salon de jeu", longest), [{ text: "salon de jeu", protected: true, replacement: "game room" }]);
    assert.deepEqual(split("salons de jeu", longest), [{ text: "salons de jeu", protected: false }]);
});

test("analyse : le cache suit les modifications du glossaire", () => {
    const first = glossaryForLanguage(JSON.stringify([{ source: "salon", replacement: "channel", language: "en" }]), "en", languages);
    const second = glossaryForLanguage(JSON.stringify([{ source: "salon", replacement: "room", language: "en" }]), "en", languages);
    assert.equal(split("salon", first)[0].replacement, "channel");
    assert.equal(split("salon", second)[0].replacement, "room");
    assert.deepEqual(split("salon", []), [{ text: "salon", protected: false }]);

    const upper = glossaryForLanguage(JSON.stringify([{ source: "Salon", replacement: "Upper", language: "en" }]), "en", languages);
    assert.equal(split("Salon", upper)[0].replacement, "Upper");
    assert.deepEqual(split("salon", upper, { caseSensitive: true }), [{ text: "salon", protected: false }]);
});
