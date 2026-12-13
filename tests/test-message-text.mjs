/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

async function load() {
    const bundle = await build({
        entryPoints: ["./src/userplugins/saruTranslate/messageText.ts"],
        bundle: true,
        write: false,
        format: "esm",
        platform: "node"
    });
    return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
}

const { getEmbedText, getMessageContent } = await load();
const rich = { type: "rich", title: "Titre", description: "Texte", fields: [{ name: "Nom", value: "Valeur" }] };
const embedOnly = { content: "", embeds: [rich] };
const withText = { content: "salut", embeds: [rich] };

test("texte du message seul", () => {
    assert.equal(getMessageContent({ content: "bonjour" }), "bonjour");
    assert.equal(getMessageContent({ content: "   " }), "");
    assert.equal(getMessageContent({}), "");
});

test("embeds ignorés par défaut", () => {
    assert.equal(getMessageContent(withText), "salut");
    assert.equal(getMessageContent(embedOnly), "");
});

test("texte des embeds, tous types, dans l'ordre", () => {
    assert.equal(getEmbedText({ content: "", embeds: [{ type: "link", title: "Lien", description: "Aperçu" }] }), "Lien\nAperçu");
    assert.equal(getEmbedText({ content: "", embeds: [{ type: "video", title: "Vidéo" }] }), "Vidéo");
    assert.equal(getEmbedText(withText), "Titre\nTexte\nNom\nValeur");
    assert.equal(getEmbedText(embedOnly), "Titre\nTexte\nNom\nValeur");
    assert.equal(getEmbedText({ content: "salut", embeds: [{ type: "image" }, { type: "rich" }] }), "");
});

test("embeds ajoutés au texte quand l'option est active", () => {
    assert.equal(getMessageContent(withText, true), "salut\nTitre\nTexte\nNom\nValeur");
    assert.equal(getMessageContent(embedOnly, true), "Titre\nTexte\nNom\nValeur");
});

test("auto-modération : rawDescription", () => {
    const message = { content: "", embeds: [{ type: "auto_moderation_message", description: "visuel", rawDescription: "raison" }] };
    assert.equal(getEmbedText(message), "raison");
    assert.equal(getMessageContent(message), "");
});

test("message transféré : texte et embeds du snapshot", () => {
    const message = { content: "", messageSnapshots: [{ message: { content: "avant", embeds: [rich] } }] };
    assert.equal(getMessageContent(message), "avant");
    assert.equal(getMessageContent(message, true), "avant\nTitre\nTexte\nNom\nValeur");
    assert.equal(getEmbedText(message), "Titre\nTexte\nNom\nValeur");
});
