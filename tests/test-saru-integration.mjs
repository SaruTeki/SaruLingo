/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const state = globalThis.saruTest = {
    settings: {}, draft: "", editor: "", channelId: "channel", changes: [],
    channelGuilds: {}, originalEnabled: false, selection: "", menuGroup: [], passageDialogs: [],
    originalSettings: { autoTranslate: false },
    toasts: [],
    nativeCalls: [],
    nativeResponse: { status: 200, data: "" }
};
globalThis.VencordNative = { pluginHelpers: {
    SaruLingo: {
        makeDeeplTranslateRequest: async (...args) => { state.nativeCalls.push(["deepl", ...args]); return state.nativeResponse; },
        makeKagiTranslateRequest: async (...args) => { state.nativeCalls.push(["kagi", ...args]); return state.nativeResponse; }
    },
    get Translate() { throw new Error("Le bridge original ne doit jamais être utilisé"); }
} };

const stubs = {
    "./DraftReview": "export const reviewTranslation=async(original,translated)=>{globalThis.saruTest.reviewCalls.push([original,translated]);if(globalThis.saruTest.reviewWait)return await globalThis.saruTest.reviewWait;return globalThis.saruTest.reviewResult;};",
    "@webpack": "export const findByPropsLazy = () => ({saveDraft: (channel,text,type) => {globalThis.saruTest.changes.push([channel,text,type]);globalThis.saruTest.draft=text;}});",
    "@api/ChatButtons": "export const ChatBarButton = () => null;",
    "@api/PluginManager": "export const isPluginEnabled = name => name === 'Translate' && globalThis.saruTest.originalEnabled;",
    "@api/Settings": "export const migratePluginSettings = () => {}; export const Settings = { plugins: { Translate: globalThis.saruTest.originalSettings } };",
    "@api/ContextMenu": "export const findGroupChildrenByChildId = () => globalThis.saruTest.menuGroup;",
    "@components/Button": "export const Button = () => null;",
    "@components/TooltipContainer": "export const TooltipContainer = () => null;",
    "@components/ErrorBoundary": "export default { wrap: component => component };",
    "@utils/discord": "export const copyWithToast=()=>{}; export const insertTextIntoChatInputBox = text => { globalThis.saruTest.editor += text; };",
    "@utils/types": "export default value => value;",
    "@utils/css": "export const classNameFactory = prefix => name => prefix + name;",
    "@webpack/common": "export const Modal=()=>null;export const openModal=()=>{};export const TextArea=()=>null;export const useEffect=()=>{};export const SearchableSelect=()=>null; export const MessageStore = { getMessage: () => undefined }; export const useMemo = f => f(); export const React = { useDeferredValue: value => value }; export const ChannelStore = { getChannel: id => globalThis.saruTest.channelRecords?.[id] || ({ id, guild_id: globalThis.saruTest.channelGuilds[id] }) }; export const ReactDOM = { flushSync: callback => callback() }; export const ComponentDispatch = { dispatchToLastSubscribed: event => { if (event !== 'CLEAR_TEXT') throw new Error(event); globalThis.saruTest.editor = ''; } }; export const DraftStore = { getDraft: () => globalThis.saruTest.draft }; export const SelectedChannelStore = { getChannelId: () => globalThis.saruTest.channelId }; export const DraftActions = { saveDraft: (channel, text, type) => { globalThis.saruTest.changes.push([channel, text, type]); globalThis.saruTest.draft = text; } }; export const useStateFromStores = (_, callback) => callback(); export const useRef = () => {}; export const useState = () => {}; export const Menu = { MenuItem: () => null, MenuGroup: () => null }; export const showToast = value => globalThis.saruTest.toasts.push(value);",
    "./settings": `import { adaptServiceLanguages } from ${JSON.stringify(fileURLToPath(new URL("../src/userplugins/saruTranslate/providerLanguages.ts", import.meta.url)).replaceAll("\\", "/"))}; export const settings = { def: {}, store: globalThis.saruTest.settings }; export const syncServiceLanguages = () => Object.assign(settings.store, adaptServiceLanguages(settings.store, settings.store.service));`,
    "./TranslateIcon": "export const TranslateIcon = () => null; export const TranslateChatBarIcon = () => null; export const setShouldShowTranslateEnabledTooltip = () => {};",
    "./TranslationAccessory": "export const TranslationAccessory = () => null; export const handleTranslate = () => {};",
    "./IgnoredPassagesPanel": "export const openAddPassage = (...args) => globalThis.saruTest.passageDialogs.push(args);",
    "./UserRulesPanel": "export const openUserRules = id => {globalThis.saruTest.personRuleOpened=id;};",
    "./WordsPanel": "export const About = () => null;"
};
const result = await build({
    stdin: { contents: 'export { applyChannelBatch } from "./src/userplugins/saruTranslate/BatchChannelRules.tsx"; export { default } from "./src/userplugins/saruTranslate/index.tsx"; export { getScopedSettings, profileStoreForGuild } from "./src/userplugins/saruTranslate/profileSettings.ts"; export { detectTextLanguage } from "./src/userplugins/saruTranslate/utils.ts"; export { clearTranslationCache } from "./src/userplugins/saruTranslate/translationCache.ts"; export { translateDraft, resetDraftTranslation, undoDraftTranslation } from "./src/userplugins/saruTranslate/DraftTranslateButton.tsx";', resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node",
    define: { IS_WEB: "false" }, loader: { ".css": "empty" },
    jsx: "transform", jsxFactory: "globalThis.__jsx",
    plugins: [{ name: "discord-test-environment", setup(b) {
        b.onResolve({ filter: /.*/ }, args => Object.hasOwn(stubs, args.path) ? { path: args.path, namespace: "saru-test" } : undefined);
        b.onLoad({ filter: /.*/, namespace: "saru-test" }, args => ({ contents: stubs[args.path], loader: "js", resolveDir: process.cwd() }));
    } }]
});
const loaded = (await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`));
const { applyChannelBatch, default: plugin, getScopedSettings, profileStoreForGuild, detectTextLanguage, clearTranslationCache, translateDraft, resetDraftTranslation, undoDraftTranslation } = loaded;
globalThis.__jsx = (tag, props, ...children) => ({ tag, props: { ...props, children } });
globalThis.document = { getSelection: () => ({ toString: () => state.selection }) };
const originalFetch = globalThis.fetch;

test("profils : serveur cible utilise, meme si un autre profil est ouvert", async()=>{
    state.channelGuilds={"100":"1","200":"2"};
    Object.assign(state.settings,{profileDefaults:'{"receivedOutput":"en","sentOutput":"en"}',serverProfiles:'{"1":{"receivedInput":"de","receivedOutput":"fr"}}',editingProfile:"2"});
    globalThis.fetch=async url=>{const q=new URL(url).searchParams;assert.equal(q.get("query.sourceLanguage"),"de");assert.equal(q.get("query.targetLanguage"),"fr");return Response.json({sourceLanguage:"de",translation:"Bonjour"});};
    assert.equal((await plugin.translate("received","Guten Tag",undefined,{channelId:"100"})).text,"Bonjour");
    assert.equal(getScopedSettings("200").receivedOutput,"en");
    assert.equal(state.settings.receivedOutput,"fr");
});

test("profils : langue du salon puis bouton manuel prioritaires",async()=>{
    state.channelGuilds={"100":"1"};
    Object.assign(state.settings,{profileDefaults:'{"sentOutput":"en"}',serverProfiles:'{"1":{"sentOutput":"de"}}',channelRules:'{"100":{"sentOutput":"es"}}'});
    const targets=[];
    globalThis.fetch=async url=>{targets.push(new URL(url).searchParams.get("query.targetLanguage"));return Response.json({sourceLanguage:"fr",translation:"Translated"});};
    await plugin.translate("sent","Bonjour",undefined,{channelId:"100"});
    await plugin.translate("sent","Bonjour","it",{channelId:"100"});
    assert.deepEqual(targets,["es","it"]);
});

test("profils : mode automatique isole entre serveurs",async()=>{
    state.channelGuilds={"100":"1","200":"2"};
    state.settings.serverProfiles='{"1":{"autoTranslate":true}}';
    globalThis.fetch=async()=>Response.json({sourceLanguage:"fr",translation:"Hello"});
    const first={content:"Bonjour"},second={content:"Bonjour"};
    await plugin.onBeforeMessageSend("100",first);await plugin.onBeforeMessageSend("200",second);
    assert.equal(first.content,"Hello");assert.equal(second.content,"Bonjour");
});

test("profils : vocabulaire et cache ne fuient pas vers un autre serveur",async()=>{
    state.channelGuilds={"100":"1","200":"2"};
    state.settings.translationCache=true;
    state.settings.serverProfiles=JSON.stringify({"1":{glossary:JSON.stringify([{source:"salon",replacement:"channel",language:"en"}])}});
    globalThis.fetch=async()=>Response.json({sourceLanguage:"fr",translation:"room"});
    assert.equal((await plugin.translate("sent","salon",undefined,{channelId:"100"})).text,"channel");
    assert.equal((await plugin.translate("sent","salon",undefined,{channelId:"200"})).text,"room");
});

test("profils : ecriture ciblee et edition de la base sans modifier les autres",()=>{
    state.channelGuilds={"100":"1","200":"2"};
    profileStoreForGuild("1").sentOutput="de";
    assert.equal(getScopedSettings("100").sentOutput,"de");
    profileStoreForGuild(undefined).sentOutput="es";
    assert.equal(getScopedSettings("200").sentOutput,"es");
    assert.equal(getScopedSettings("100").sentOutput,"de");
    assert.equal(state.settings.sentOutput,"en");
});

test("detection du salon : source automatique, code brut et preferences conservees",async()=>{
    state.settings.sentInput="fr";
    state.settings.sentOutput="en";
    globalThis.fetch=async url=>{const query=new URL(url).searchParams;assert.equal(query.get("query.sourceLanguage"),"auto");return Response.json({sourceLanguage:"de",translation:"Detected text"});};
    assert.equal(await detectTextLanguage("Ein ausreichend langer Text zur Erkennung."),"de");
    assert.equal(state.settings.sentInput,"fr");assert.equal(state.settings.sentOutput,"en");
});

test("cache : phrase repetee et simultanee, une seule requete", async () => {
    state.settings.translationCache = true;
    let calls = 0;
    globalThis.fetch = async () => { calls++; return Response.json({ sourceLanguage: "fr", translation: "Hello" }); };
    const values = await Promise.all([plugin.translate("sent", "Bonjour"), plugin.translate("sent", "Bonjour")]);
    assert.equal(values[0].text, "Hello");
    await plugin.translate("sent", "Bonjour");
    assert.equal(calls, 1);
});

test("cache : destinations, source et reglages distingues, vidage effectif", async () => {
    state.settings.translationCache = true;
    let calls = 0;
    globalThis.fetch = async () => { calls++; return Response.json({ sourceLanguage: "fr", translation: "Translated" }); };
    await plugin.translate("sent", "Bonjour");
    await plugin.translate("sent", "Bonjour", "de");
    state.settings.sentInput = "fr";
    await plugin.translate("sent", "Bonjour");
    state.settings.protectedWords = "gg";
    await plugin.translate("sent", "Bonjour");
    clearTranslationCache();
    await plugin.translate("sent", "Bonjour");
    assert.equal(calls, 5);
});

test("cache : erreurs jamais memorisees et desactivation respectee", async () => {
    state.settings.translationCache = true;
    let calls = 0;
    globalThis.fetch = async () => { calls++; throw Error("network"); };
    await assert.rejects(plugin.translate("sent", "Bonjour"));
    globalThis.fetch = async () => { calls++; return Response.json({ sourceLanguage: "fr", translation: "Hello" }); };
    await plugin.translate("sent", "Bonjour");
    state.settings.translationCache = false;
    await plugin.translate("sent", "Bonjour");
    await plugin.translate("sent", "Bonjour");
    assert.equal(calls, 4);
});

test("glossaire : traduction imposee par destination et frontieres de mots", async () => {
    state.settings.glossary = JSON.stringify([{ source: "salon", replacement: "channel", language: "en" }]);
    globalThis.fetch = async url => {
        const input = new URL(url).searchParams.get("query.text");
        assert.match(input, /salons/);
        assert.doesNotMatch(input, /\bsalon\b/);
        return Response.json({ sourceLanguage: "fr", translation: input });
    };
    assert.equal((await plugin.translate("sent", "salon salons")).text, "channel salons");
    globalThis.fetch = async url => Response.json({ sourceLanguage: "fr", translation: new URL(url).searchParams.get("query.text").replace("salon", "Raum") });
    assert.equal((await plugin.translate("sent", "salon", "de")).text, "Raum");
});

test("glossaire : protections prioritaires, casse et code respectes", async () => {
    state.settings.glossary = JSON.stringify([{ source: "salon", replacement: "channel", language: "en" }]);
    state.settings.protectedWords = "salon";
    assert.equal((await plugin.translate("sent", "salon `salon`")).text, "salon `salon`");
    state.settings.protectedWords = "np";
    assert.equal((await plugin.translate("sent", "SALON `salon`")).text, "channel `salon`");
    state.settings.caseSensitive = true;
    globalThis.fetch = async url => Response.json({ sourceLanguage: "fr", translation: new URL(url).searchParams.get("query.text") });
    assert.equal((await plugin.translate("sent", "SALON")).text, "SALON");
});

test("glossaire : marqueur perdu, repli conserve la traduction imposee", async () => {
    state.settings.glossary = JSON.stringify([{ source: "salon", replacement: "channel", language: "en" }]);
    globalThis.fetch = async url => Response.json({ sourceLanguage: "fr", translation: new URL(url).searchParams.get("query.text").includes("SARUKEEP") ? "lost marker" : "Join" });
    assert.equal((await plugin.translate("sent", "Rejoins salon")).text, "Join channel");
});

test("cache : modification du glossaire appliquee sans ancienne traduction", async () => {
    state.settings.translationCache = true;
    state.settings.glossary = JSON.stringify([{ source: "salon", replacement: "channel", language: "en" }]);
    assert.equal((await plugin.translate("sent", "salon")).text, "channel");
    state.settings.glossary = JSON.stringify([{ source: "salon", replacement: "room", language: "en" }]);
    assert.equal((await plugin.translate("sent", "salon")).text, "room");
});

test("passage Markdown multiligne preserve sans transmission, reste du message traduit", async () => {
    const passage = "**Read the rules**\n> Keep this line.";
    state.settings.ignoredPassages = JSON.stringify([passage]);
    globalThis.fetch = async url => {
        const input = new URL(url).searchParams.get("query.text");
        assert.doesNotMatch(input, /Read the rules|Keep this line/);
        return Response.json({ sourceLanguage: "fr", translation: input.replace("Bonjour", "Hello") });
    };
    const result = await plugin.translate("received", `Bonjour ${passage}`);
    assert.equal(result.text, `Hello ${passage}`);
});

test("texte entier protege : aucun appel, meme dans un autre salon", async () => {
    state.settings.ignoredPassages = JSON.stringify(["Read the rules"]);
    for (const channelId of ["123", "456"]) assert.equal((await plugin.translate("received", "Read the rules", undefined, { channelId })).text, "Read the rules");
});

test("passage sur plusieurs lignes : fins de ligne Windows restituees exactement", async () => {
    state.settings.ignoredPassages = JSON.stringify(["line one\nline two"]);
    globalThis.fetch = async url => Response.json({ sourceLanguage: "fr", translation: new URL(url).searchParams.get("query.text").replace("Bonjour", "Hello") });
    assert.equal((await plugin.translate("sent", "Bonjour line one\r\nline two")).text, "Hello line one\r\nline two");
});

test("les caracteres de regex d un passage sont toujours traites comme du texte", async () => {
    state.settings.ignoredPassages = JSON.stringify(["a.*b"]);
    globalThis.fetch = async url => {
        const input = new URL(url).searchParams.get("query.text");
        assert.match(input, /a123b/);
        assert.doesNotMatch(input, /a\.\*b/);
        return Response.json({ sourceLanguage: "fr", translation: input.replace("et", "and") });
    };
    assert.equal((await plugin.translate("sent", "a123b et a.*b")).text, "a123b and a.*b");
});

test("passages modifies ou retires : changement applique immediatement", async () => {
    state.settings.ignoredPassages = JSON.stringify(["Read the rules"]);
    assert.equal((await plugin.translate("received", "Read the rules")).text, "Read the rules");
    state.settings.ignoredPassages = "[]";
    let requests = 0;
    globalThis.fetch = async () => { requests++; return Response.json({ sourceLanguage: "en", translation: "Lis les regles" }); };
    assert.equal((await plugin.translate("received", "Read the rules")).text, "Lis les regles");
    assert.equal(requests, 1);
});

test("clic droit : la selection exacte est proposee avant enregistrement", () => {
    state.selection = "Read the rules";
    plugin.contextMenus.message([], { message: { id: "1", channel_id: "123", content: "Hello Read the rules Bye" } });
    state.menuGroup.find(item => item?.props?.id === "saruteki-ignore-passage").props.action();
    assert.deepEqual(state.passageDialogs, [["Read the rules", false, "123"]]);
    assert.equal(state.settings.ignoredPassages, "[]");
});

test("clic droit Markdown : texte brut propose a verifier sans exclusion silencieuse", () => {
    state.selection = "Read the rules";
    const raw = "Read **the rules**\nAnother paragraph";
    plugin.contextMenus.message([], { message: { id: "1", channel_id: "123", content: raw } });
    state.menuGroup.find(item => item?.props?.id === "saruteki-ignore-passage").props.action();
    assert.deepEqual(state.passageDialogs, [[raw, true, "123"]]);
    assert.equal(state.settings.ignoredPassages, "[]");
});

test("repli DeepL sans cle : les destinations personnalisees sont conservees", async () => {
    Object.assign(state.settings, { service: "deepl", deeplApiKey: "", receivedInput: "", receivedOutput: "de", sentInput: "", sentOutput: "it" });
    globalThis.fetch = async url => {
        assert.equal(new URL(url).searchParams.get("query.targetLanguage"), "de");
        return Response.json({ sourceLanguage: "fr", translation: "Hallo" });
    };
    assert.equal((await plugin.translate("received", "Bonjour")).text, "Hallo");
    assert.equal(state.settings.receivedOutput, "de");
    assert.equal(state.settings.sentOutput, "it");
});

test("Kagi sans jeton : erreur claire sans requete ni modification des langues", async () => {
    Object.assign(state.settings, { service: "kagi", receivedOutput: "de", sentOutput: "it" });
    await assert.rejects(plugin.translate("received", "Bonjour"), /session/i);
    assert.equal(state.nativeCalls.length, 0);
    assert.equal(state.settings.receivedOutput, "de");
    assert.equal(state.settings.sentOutput, "it");
});

test("Kagi sans langue detectee : une traduction valide reste utilisable", async () => {
    Object.assign(state.settings, { service: "kagi", kagiSession: "test-session" });
    state.nativeResponse = { status: 200, data: { translation: "Hello" } };
    assert.equal((await plugin.translate("sent", "Bonjour")).text, "Hello");
});

for (const [status, pattern] of [[401, /invalide|expir/i], [403, /refus/i], [429, /limite/i], [-1, /connexion/i], [-2, /réponse/i]]) {
    test(`Kagi ${status} : erreur precise sans remise a zero des langues`, async () => {
        Object.assign(state.settings, { service: "kagi", kagiSession: "test-session", receivedOutput: "de" });
        state.nativeResponse = { status, data: null };
        await assert.rejects(plugin.translate("received", "Bonjour"), pattern);
        assert.equal(state.settings.receivedOutput, "de");
    });
}

test("annuler restaure exactement le brouillon sans requete supplementaire", async () => {
    state.draft = state.editor = "Très bien np";
    globalThis.fetch = async url => translatedResponse(url);
    await translateDraft("channel", 0, "en");
    globalThis.fetch = async () => { throw new Error("Undo must stay local"); };
    assert.equal(undoDraftTranslation("channel", 0), true);
    assert.equal(state.editor, "Très bien np");
    assert.equal(state.draft, state.editor);
});

test("annuler protege les modifications et les autres salons", async () => {
    state.draft = state.editor = "Très bien np";
    globalThis.fetch = async url => translatedResponse(url);
    await translateDraft("channel", 0, "en");
    state.draft = state.editor = "texte modifie";
    assert.equal(undoDraftTranslation("channel", 0), false);
    assert.equal(state.editor, "texte modifie");
    state.channelId = "other";
    assert.equal(undoDraftTranslation("other", 0), false);
    assert.equal(state.editor, "texte modifie");
});

test("plusieurs langues successives : annuler revient au texte avant la premiere traduction", async () => {
    state.draft = state.editor = "Très bien np";
    globalThis.fetch = async url => translatedResponse(url);
    await translateDraft("channel", 0, "en");
    globalThis.fetch = async url => Response.json({ sourceLanguage: "en", translation: new URL(url).searchParams.get("query.text").replace("Very good", "Sehr gut") });
    await translateDraft("channel", 0, "de");
    assert.equal(state.editor, "Sehr gut np");
    assert.equal(undoDraftTranslation("channel", 0), true);
    assert.equal(state.editor, "Très bien np");
});

test("salon ignore : aucun automatisme avant envoi, boutons manuels utilisables", async () => {
    state.settings.autoTranslate = true;
    state.settings.channelRules = JSON.stringify({ "123": { ignored: true } });
    const message = { content: "Très bien np" };
    assert.equal(await plugin.onBeforeMessageSend("123", message), undefined);
    assert.equal(message.content, "Très bien np");
    state.channelId = "123";
    state.draft = state.editor = message.content;
    globalThis.fetch = async url => translatedResponse(url);
    await translateDraft("123", 0, "en");
    assert.equal(state.editor, "Very good np");
});

test("langues par salon : priorite locale, independance reception/envoi, bouton prioritaire", async () => {
    state.settings.channelRules = JSON.stringify({ "123": { receivedOutput: "de", sentOutput: "it" } });
    const targets = [];
    globalThis.fetch = async url => { const query = new URL(url).searchParams; targets.push(query.get("query.targetLanguage")); return Response.json({ sourceLanguage: "fr", translation: query.get("query.text") }); };
    await plugin.translate("received", "Bonjour", undefined, { channelId: "123" });
    await plugin.translate("sent", "Bonjour", undefined, { channelId: "123" });
    await plugin.translate("sent", "Bonjour", "ja", { channelId: "123" });
    await plugin.translate("received", "Bonjour", undefined, { channelId: "456" });
    assert.deepEqual(targets, ["de", "it", "ja", "fr"]);
    assert.equal(state.settings.sentOutput, "en");
    assert.equal(state.settings.receivedOutput, "fr");
});

test("variante DeepL puis Google : la langue regionale est adaptee au service", async () => {
    globalThis.fetch = async url => { assert.equal(new URL(url).searchParams.get("query.targetLanguage"), "pt"); return Response.json({ sourceLanguage: "fr", translation: "Olá" }); };
    assert.equal((await plugin.translate("sent", "Bonjour", "pt-br")).text, "Olá");
});

test("langue non prise en charge : aucun appel au service et brouillon intact", async () => {
    Object.assign(state.settings, { service: "deepl", deeplApiKey: "test-key" });
    state.draft = state.editor = "Bonjour";
    await translateDraft("channel", 0, "xx-invalid");
    assert.equal(state.nativeCalls.length, 0);
    assert.equal(state.editor, "Bonjour");
    assert.equal(state.toasts.length, 1);
});

test("traduction recue automatique : une panne silencieuse ne produit pas une alerte par message", async () => {
    await assert.rejects(plugin.translate("received", "Bonjour", undefined, { silent: true }));
    assert.equal(state.toasts.length, 0);
});

function translatedResponse(url) {
    const input = new URL(url).searchParams.get("query.text");
    return Response.json({ sourceLanguage: "fr", translation: input.replace("Très bien", "Very good") });
}

for (const [language, expected] of Object.entries({ en: "Very good", de: "Sehr gut", es: "Muy bien" })) {
    test(`raccourci ${language} : bonne destination, texte visible et langue par defaut conservee`, async () => {
        state.draft = state.editor = "Très bien np";
        state.settings.sentOutput = "fr";
        globalThis.fetch = async url => {
            const query = new URL(url).searchParams;
            assert.equal(query.get("query.targetLanguage"), language);
            return Response.json({ sourceLanguage: "fr", translation: query.get("query.text").replace("Très bien", expected) });
        };
        await translateDraft("channel", 0, language);
        assert.equal(state.editor, expected + " np");
        assert.equal(state.draft, state.editor);
        assert.equal(state.settings.sentOutput, "fr");
    });
}

test("raccourci anglais DeepL : code regional correct sans changer la langue par defaut", async () => {
    Object.assign(state.settings, { service: "deepl", deeplApiKey: "test-key", sentInput: "", sentOutput: "de" });
    state.nativeResponse = { status: 200, data: JSON.stringify({ translations: [{ detected_source_language: "FR", text: "Hello" }] }) };
    assert.equal((await plugin.translate("sent", "Bonjour", "en")).text, "Hello");
    assert.equal(JSON.parse(state.nativeCalls[0][3]).target_lang, "en-us");
    assert.equal(state.settings.sentOutput, "de");
});

test("raccourci espagnol Kagi : transmet la destination temporaire", async () => {
    Object.assign(state.settings, { service: "kagi", kagiSession: "test-session", sentOutput: "en" });
    state.nativeResponse = { status: 200, data: { translation: "Hola", detected_language: { label: "French" } } };
    assert.equal((await plugin.translate("sent", "Bonjour", "es")).text, "Hola");
    assert.equal(state.nativeCalls[0][4], "es");
    assert.equal(state.settings.sentOutput, "en");
});

test("bouton brouillon : remplace le texte, conserve np et evite une seconde traduction automatique", async () => {
    state.draft = "Très bien np";
    state.settings.autoTranslate = true;
    globalThis.fetch = async url => translatedResponse(url);
    await translateDraft("channel", 0);
    assert.equal(state.draft, "Very good np");
    assert.equal(state.editor, "Very good np");
    assert.deepEqual(state.changes, [["channel", "Very good np", 0]]);
    globalThis.fetch = async () => { throw new Error("Double traduction interdite"); };
    const message = { content: state.draft };
    assert.equal(await plugin.onBeforeMessageSend("channel", message), undefined);
    assert.equal(message.content, "Very good np");
});

test("bouton brouillon : une modification pendant la requete est conservee", async () => {
    state.draft = "Très bien np";
    globalThis.fetch = async url => { state.draft = "nouveau texte"; return translatedResponse(url); };
    await translateDraft("channel", 0);
    assert.equal(state.draft, "nouveau texte");
    assert.equal(state.changes.length, 0);
});

test("bouton brouillon : changer de salon empeche le remplacement", async () => {
    state.draft = "Très bien np";
    globalThis.fetch = async url => { state.channelId = "other"; return translatedResponse(url); };
    await translateDraft("channel", 0);
    assert.equal(state.draft, "Très bien np");
    assert.equal(state.changes.length, 0);
});

test("bouton brouillon : panne reseau et texte vide ne modifient rien", async () => {
    await translateDraft("channel", 0);
    state.draft = "Très bien np";
    await translateDraft("channel", 0);
    assert.equal(state.draft, "Très bien np");
    assert.equal(state.changes.length, 0);
});

test("bouton brouillon : desactiver le plugin invalide le resultat en attente", async () => {
    state.draft = "Très bien np";
    globalThis.fetch = async url => { plugin.stop(); return translatedResponse(url); };
    await translateDraft("channel", 0);
    assert.equal(state.changes.length, 0);
});

test("bouton brouillon : deux clics pendant une requete font un seul appel", async () => {
    state.draft = "Très bien np";
    let release;
    let requests = 0;
    globalThis.fetch = url => { requests++; return new Promise(resolve => { release = () => resolve(translatedResponse(url)); }); };
    const first = translateDraft("channel", 0);
    await translateDraft("channel", 0);
    release();
    await first;
    assert.equal(requests, 1);
    assert.equal(state.changes.length, 1);
});

beforeEach(() => {
    state.channelGuilds={};
    state.reviewCalls=[];state.reviewResult=undefined;state.reviewWait=undefined;state.settings.previewBeforeSend=false;state.settings.compactMode=false;
    state.channelRecords={};
    state.settings.userRules="{}";
    state.personRuleOpened=undefined;
    clearTranslationCache();
    Object.assign(state.settings, { autoTranslate: false, translationCache: false, profileDefaults: "{}", serverProfiles: "{}", editingProfile: "current", previousBackup: "", glossary: "[]", ignoreBotMessages: false, ignoredPassages: "[]", channelRules: "{}", quickButtonCount: 3, quickLanguage1: "en", quickLanguage2: "de", quickLanguage3: "es", quickLanguage4: "fr", service: "google", protectedWords: "np", caseSensitive: false, protectDiscord: true, sentInput: "auto", sentOutput: "en", receivedInput: "auto", receivedOutput: "fr", deeplApiKey: "", kagiSession: "" });
    state.selection = ""; state.menuGroup = [{props:{id:"copy-text"}}]; state.passageDialogs.length = 0;
    resetDraftTranslation(); state.draft = ""; state.editor = ""; state.channelId = "channel"; state.changes.length = 0;
    state.originalEnabled = false;
    state.originalSettings.autoTranslate = false;
    state.toasts.length = 0;
    state.nativeCalls.length = 0;
    globalThis.fetch = async () => { throw new Error("Unexpected network request"); };
});
afterEach(() => { plugin.stop(); globalThis.fetch = originalFetch; });

test("identité du plugin et véritable identifiant Discord de SaruTeki_", () => {
    assert.equal(plugin.name, "SaruLingo");
    assert.deepEqual(plugin.authors, [{ name: "SaruTeki_", id: 282203638540009482n }]);
});

test("mode automatique désactivé : message intact et aucun réseau", async () => {
    const message = { content: "Très bien np" };
    assert.equal(await plugin.onBeforeMessageSend("channel", message), undefined);
    assert.equal(message.content, "Très bien np");
});

test("nouveau message traduit, exclusion exacte et destination configurée", async () => {
    state.settings.autoTranslate = true;
    globalThis.fetch = async url => {
        const query = new URL(url).searchParams;
        assert.equal(query.get("query.text").replace(/SARUKEEP[a-f0-9]+X\d+END/g, "").trim(), "Très bien");
        assert.equal(query.get("query.targetLanguage"), "en");
        return Response.json({ sourceLanguage: "fr", translation: "Very good" });
    };
    const message = { content: "Très bien np" };
    await plugin.onBeforeMessageSend("channel", message);
    assert.equal(message.content, "Very good np");
});

test("messages reçus : même protection avec une destination indépendante", async () => {
    globalThis.fetch = async url => {
        const query = new URL(url).searchParams;
        assert.equal(query.get("query.text").replace(/SARUKEEP[a-f0-9]+X\d+END/g, "").trim(), "Hello");
        assert.equal(query.get("query.targetLanguage"), "fr");
        return Response.json({ sourceLanguage: "en", translation: "Bonjour" });
    };
    assert.equal((await plugin.translate("received", "Hello np")).text, "Bonjour np");
});

test("double auto traduction : envoi annulé, réglages originaux inchangés", async () => {
    state.settings.autoTranslate = true;
    state.originalEnabled = true;
    state.originalSettings.autoTranslate = true;
    const message = { content: "Très bien np" };
    assert.deepEqual(await plugin.onBeforeMessageSend("channel", message), { cancel: true });
    assert.equal(message.content, "Très bien np");
    assert.equal(state.originalSettings.autoTranslate, true);
    assert.match(state.toasts[0].text, /Translate/);
});

test("erreur réseau : envoi annulé et texte original conservé", async () => {
    state.settings.autoTranslate = true;
    const message = { content: "Très bien np" };
    assert.deepEqual(await plugin.onBeforeMessageSend("channel", message), { cancel: true });
    assert.equal(message.content, "Très bien np");
});

test("DeepL utilise le bridge SaruLingo et omet source_lang en détection automatique", async () => {
    Object.assign(state.settings, { service: "deepl", deeplApiKey: "test-key", sentInput: "", sentOutput: "en-us" });
    state.nativeResponse = { status: 200, data: JSON.stringify({ translations: [{ detected_source_language: "FR", text: "Very good" }] }) };
    assert.equal((await plugin.translate("sent", "Très bien np")).text, "Very good np");
    assert.equal(state.nativeCalls[0][1], false);
    assert.deepEqual({ ...JSON.parse(state.nativeCalls[0][3]), text: JSON.parse(state.nativeCalls[0][3]).text.map(t => t.replace(/SARUKEEP[a-f0-9]+X\d+END/g, "").trim()) }, { text: ["Très bien"], target_lang: "en-us" });
});

test("DeepL Pro : sélection de l’offre et langue source explicite", async () => {
    Object.assign(state.settings, { service: "deepl-pro", deeplApiKey: "test-key", sentInput: "fr", sentOutput: "en-us" });
    state.nativeResponse = { status: 200, data: JSON.stringify({ translations: [{ detected_source_language: "FR", text: "Very good" }] }) };
    await plugin.translate("sent", "Très bien np");
    assert.equal(state.nativeCalls[0][1], true);
    assert.equal(JSON.parse(state.nativeCalls[0][3]).source_lang, "fr");
});

test("quota DeepL : protection maintenue lors du repli vers Google", async () => {
    Object.assign(state.settings, { service: "deepl", deeplApiKey: "test-key", sentInput: "", sentOutput: "en-us" });
    state.nativeResponse = { status: 456, data: "" };
    globalThis.fetch = async url => {
        const query = new URL(url).searchParams;
        assert.equal(query.get("query.text").replace(/SARUKEEP[a-f0-9]+X\d+END/g, "").trim(), "Très bien");
        assert.equal(query.get("query.targetLanguage"), "en");
        return Response.json({ sourceLanguage: "fr", translation: "Very good" });
    };
    assert.equal((await plugin.translate("sent", "Très bien np")).text, "Very good np");
});

test("Kagi reçoit uniquement la partie traduisible", async () => {
    Object.assign(state.settings, { service: "kagi", kagiSession: "test-session" });
    state.nativeResponse = { status: 200, data: { detected_language: { label: "French" }, translation: "Very good" } };
    assert.equal((await plugin.translate("sent", "Très bien np")).text, "Very good np");
    assert.deepEqual(state.nativeCalls[0].map((v,i) => i === 2 ? v.replace(/SARUKEEP[a-f0-9]+X\d+END/g, "").trim() : v), ["kagi", "test-session", "Très bien", "auto", "en"]);
});

test("message entièrement protégé : aucun fournisseur contacté", async () => {
    state.settings.service = "kagi";
    assert.equal((await plugin.translate("sent", "np NP <@123>")).text, "np NP <@123>");
    assert.equal(state.nativeCalls.length, 0);
});

test("réponse fournisseur vide : envoi annulé sans écraser le message", async () => {
    state.settings.autoTranslate = true;
    globalThis.fetch = async () => Response.json({ sourceLanguage: "fr", translation: "" });
    const message = { content: "Très bien np" };
    assert.deepEqual(await plugin.onBeforeMessageSend("channel", message), { cancel: true });
    assert.equal(message.content, "Très bien np");
});


test("personnes : destination MP, bouton manuel prioritaire et groupe independant", async () => {
    state.channelRecords={"300":{id:"300",type:1,recipients:["100"]},"301":{id:"301",type:3,recipients:["100","200"]}};
    state.settings.userRules=JSON.stringify({"100":{sentOutput:"de"}});
    const targets=[];
    globalThis.fetch=async url=>{targets.push(new URL(url).searchParams.get("query.targetLanguage"));return Response.json({sourceLanguage:"fr",translation:"Good"});};
    await plugin.translate("sent","Bonjour",undefined,{channelId:"300"});
    await plugin.translate("sent","Bonjour","es",{channelId:"300"});
    await plugin.translate("sent","Bonjour",undefined,{channelId:"301"});
    assert.deepEqual(targets,["de","es","en"]);
    Object.assign(state.settings,{autoTranslate:true,userRules:JSON.stringify({"100":{ignored:true}})});
    const message={content:"Bonjour"};
    await plugin.onBeforeMessageSend("300",message);
    assert.equal(message.content,"Bonjour");assert.equal(targets.length,3);
});

test("menus : exclusion reversible conserve les langues et reglage personne accessible",()=>{
    state.channelRecords={"300":{id:"300",guild_id:"10"}};
    state.settings.channelRules=JSON.stringify({"300":{sentOutput:"de"}});
    const children=[];plugin.contextMenus["channel-context"](children,{channel:{id:"300"}});
    children[0].props.children[0].props.action();
    assert.deepEqual(JSON.parse(state.settings.channelRules)["300"],{sentOutput:"de",ignored:true,guildId:"10"});
    children[0].props.children[0].props.action();assert.equal(JSON.parse(state.settings.channelRules)["300"].ignored,false);
    const person=[];plugin.contextMenus["user-context"](person,{user:{id:"100"}});
    person[0].props.children[0].props.action();assert.equal(state.personRuleOpened,"100");
});
test("forums : regle parent, publication prioritaire et exclusion",async()=>{
 state.channelRecords={"900":{id:"900",type:15,guild_id:"10"},"901":{id:"901",type:11,guild_id:"10",parent_id:"900"}};
 state.settings.channelRules=JSON.stringify({"900":{sentOutput:"de",ignored:true}});
 const targets=[];globalThis.fetch=async url=>{targets.push(new URL(url).searchParams.get("query.targetLanguage"));return Response.json({sourceLanguage:"fr",translation:"Good"});};
 await plugin.translate("sent","Bonjour",undefined,{channelId:"901"});assert.deepEqual(targets,["de"]);
 state.settings.autoTranslate=true;const message={content:"Bonjour"};await plugin.onBeforeMessageSend("901",message);assert.equal(message.content,"Bonjour");assert.equal(targets.length,1);
 state.settings.channelRules=JSON.stringify({"900":{sentOutput:"de",ignored:true},"901":{sentOutput:"es",ignored:false}});
 await plugin.onBeforeMessageSend("901",message);assert.equal(targets.at(-1),"es");assert.equal(message.content,"Good");
});
test("publication laterale : brouillon et annulation dans le bon editeur",async()=>{
 state.channelId="main";state.draft="Bonjour";let focused=0;const composer={isConnected:true,focus:()=>{focused++;}};
 globalThis.fetch=async()=>Response.json({sourceLanguage:"fr",translation:"Hello"});
 await translateDraft("901",0,"en",composer);assert.equal(state.editor,"Hello");assert.equal(state.changes.at(-1)[0],"901");assert.equal(focused,1);
 assert.equal(undoDraftTranslation("901",0,composer),true);assert.equal(state.editor,"Bonjour");
});
test("forum : modification du parent sans ecraser une publication personnalisee",async()=>{
 state.channelRecords={"900":{id:"900",type:15,guild_id:"10"},"901":{id:"901",type:11,guild_id:"10",parent_id:"900"},"902":{id:"902",type:11,guild_id:"10",parent_id:"900"}};
 state.settings.channelRules=JSON.stringify({"900":{sentOutput:"de"},"901":{sentOutput:"es"}});
 const targets=[];globalThis.fetch=async url=>{targets.push(new URL(url).searchParams.get("query.targetLanguage"));return Response.json({sourceLanguage:"fr",translation:"Good"});};
 await plugin.translate("sent","Bonjour",undefined,{channelId:"901"});await plugin.translate("sent","Bonjour",undefined,{channelId:"902"});
 state.settings.channelRules=JSON.stringify({"900":{sentOutput:"en"},"901":{sentOutput:"es"}});
 await plugin.translate("sent","Bonjour",undefined,{channelId:"901"});await plugin.translate("sent","Bonjour",undefined,{channelId:"902"});
 assert.deepEqual(targets,["es","de","es","en"]);
});
test("mots proteges globaux : fusion ancienne, sauvegarde et modification commune",()=>{
 state.settings.protectedWords="np";state.settings.profileDefaults='{"protectedWords":"gg","sentOutput":"de"}';state.settings.serverProfiles='{"1":{"protectedWords":"Saru","autoTranslate":false},"2":{"protectedWords":"np"}}';
 plugin.start();assert.deepEqual(new Set(state.settings.protectedWords.split('\n')),new Set(['np','gg','Saru']));
 assert.equal(JSON.parse(state.settings.serverProfiles)['1'].autoTranslate,false);
 assert.equal(JSON.parse(state.settings.serverProfiles)['1'].protectedWords,undefined);
 profileStoreForGuild('1').protectedWords='np\nglobal';
 state.channelGuilds={'100':'1','200':'2'};assert.equal(getScopedSettings('100').protectedWords,'np\nglobal');assert.equal(getScopedSettings('200').protectedWords,'np\nglobal');
 const disk=JSON.stringify(state.settings);Object.assign(state.settings,JSON.parse(disk));plugin.start();
 assert.equal(getScopedSettings('200').protectedWords,'np\nglobal');assert.equal(getScopedSettings('100').autoTranslate,false);
});
test("apercu : brouillon confirme corrige, annulation et changement pendant la relecture",async()=>{
 state.settings.previewBeforeSend=true;state.draft='Bonjour';globalThis.fetch=async()=>Response.json({sourceLanguage:'fr',translation:'Hello'});
 state.reviewResult='Hi there';await translateDraft('channel',0,'en');assert.equal(state.editor,'Hi there');assert.equal(state.reviewCalls.length,1);
 resetDraftTranslation();state.draft='Bonjour';state.editor='Bonjour';state.reviewResult=undefined;await translateDraft('channel',0,'en');assert.equal(state.editor,'Bonjour');
 let release;state.reviewWait=new Promise(resolve=>release=resolve);const request=translateDraft('channel',0,'en');await new Promise(resolve=>setImmediate(resolve));state.draft='Autre texte';release('Hi');await request;assert.equal(state.editor,'Bonjour');
});
test("apercu automatique : pas d envoi sans validation et correction conservee",async()=>{
 state.settings.autoTranslate=true;state.settings.previewBeforeSend=true;globalThis.fetch=async()=>Response.json({sourceLanguage:'fr',translation:'Hello'});
 const cancelled={content:'Bonjour'};assert.deepEqual(await plugin.onBeforeMessageSend('channel',cancelled),{cancel:true});assert.equal(cancelled.content,'Bonjour');
 state.reviewResult='Hi';const accepted={content:'Bonjour'};await plugin.onBeforeMessageSend('channel',accepted);assert.equal(accepted.content,'Hi');
});
test("lot : conserver les autres champs et sauvegarder avant application",()=>{
 state.channelRecords={'100':{id:'100',guild_id:'1'},'200':{id:'200',guild_id:'1'},'300':{id:'300',guild_id:'1'}};
 state.settings.channelRules=JSON.stringify({'100':{receivedOutput:'fr'},'300':{sentOutput:'es'}});
 assert.equal(applyChannelBatch(['100','200'],'keep','de','true'),true);
 const rules=JSON.parse(state.settings.channelRules);assert.equal(rules['100'].receivedOutput,'fr');assert.equal(rules['100'].sentOutput,'de');assert.equal(rules['200'].ignored,true);assert.deepEqual(rules['300'],{sentOutput:'es'});
 assert.equal(JSON.parse(JSON.parse(state.settings.previousBackup).data.channelRules)['100'].sentOutput,undefined);
 applyChannelBatch(['100'],'keep','default','default');assert.equal(JSON.parse(state.settings.channelRules)['100'].sentOutput,undefined);assert.equal(JSON.parse(state.settings.channelRules)['100'].receivedOutput,'fr');
});

test("image translation removed: no image menu or native request",()=>{
 assert.equal(plugin.contextMenus['image-context'],undefined);
 const children=[];plugin.contextMenus.message(children,{message:{id:'1',channel_id:'300',content:'',author:{id:'100'},attachments:[{filename:'one.png',content_type:'image/png',url:'https://cdn.discordapp.com/attachments/1/2/one.png'}]}});
 assert.equal(children.some(item=>item.props.id==='sarulingo-image-translation'),false);assert.equal(state.nativeCalls.length,0);
});
test("protected selection: global, duplicate-safe and bounded",()=>{
 state.selection='fast fetch';const children=[];plugin.contextMenus.message(children,{message:{id:'1',channel_id:'300',content:'Use fast fetch here',author:{id:'100'}}});
 const action=children.find(item=>item.props.id==='sarulingo-protect-selection');assert.ok(action);action.props.action();action.props.action();assert.equal(state.settings.protectedWords.split('\n').filter(word=>word==='fast fetch').length,1);
 state.settings.protectedWords='x'.repeat(12000);action.props.action();assert.equal(state.settings.protectedWords.length,12000);assert.equal(state.toasts.at(-1).variant,'critical');
 state.selection='not in message';const unrelated=[];plugin.contextMenus.message(unrelated,{message:{id:'1',channel_id:'300',content:'hello',author:{id:'100'}}});assert.equal(unrelated.some(item=>item.props.id==='sarulingo-protect-selection'),false);
});
test("shared glossary: migrate legacy server rules, backup and idempotence",async()=>{
 state.settings.glossary=JSON.stringify([{source:'salon',replacement:'room',language:'en'}]);
 state.settings.profileDefaults=JSON.stringify({sentOutput:'en',glossary:JSON.stringify([{source:'salon',replacement:'channel',language:'en'}])});
 state.settings.serverProfiles=JSON.stringify({'1':{sentOutput:'en',glossary:JSON.stringify([{source:'salon',replacement:'lobby',language:'en'}])},'2':{glossary:JSON.stringify([{source:'salon',replacement:'lobby',language:'en'}])}});
 plugin.start();const entries=JSON.parse(state.settings.glossary);assert.equal(entries.length,2);assert.equal(entries[0].replacement,'channel');assert.deepEqual(entries[1].servers,['1','2']);assert.equal(JSON.parse(state.settings.profileDefaults).glossary,undefined);assert.equal(JSON.parse(state.settings.serverProfiles)['1'].glossary,undefined);
 const backup=state.settings.previousBackup;assert.equal(JSON.parse(JSON.parse(backup).data.serverProfiles)['1'].sentOutput,'en');plugin.start();assert.equal(state.settings.previousBackup,backup);
 state.channelGuilds={'100':'1','200':'3'};globalThis.fetch=async url=>Response.json({sourceLanguage:'fr',translation:new URL(url).searchParams.get('query.text')});state.settings.translationCache=true;
 assert.equal((await plugin.translate('sent','salon',undefined,{channelId:'100'})).text,'lobby');assert.equal((await plugin.translate('sent','salon',undefined,{channelId:'200'})).text,'channel');assert.equal((await plugin.translate('sent','salon',undefined,{channelId:'dm'})).text,'channel');
 state.settings.editingProfile='1';profileStoreForGuild('2').glossary=JSON.stringify([{source:'salon',replacement:'shared',language:'en'}]);assert.equal(JSON.parse(state.settings.serverProfiles)['2'].glossary,undefined);assert.equal((await plugin.translate('sent','salon',undefined,{channelId:'100'})).text,'shared');
});
test("shared glossary: scope-aware cache, direct messages and protected words",async()=>{
 state.channelGuilds={'100':'1','200':'2'};state.settings.translationCache=true;state.settings.glossary=JSON.stringify([{source:'salon',replacement:'channel',language:'en'},{source:'salon',replacement:'lobby',language:'en',servers:['1']},{source:'salon',replacement:'conversation',language:'en',servers:['dm']}]);
 let calls=0;globalThis.fetch=async url=>{calls++;return Response.json({sourceLanguage:'fr',translation:new URL(url).searchParams.get('query.text')});};
 assert.equal((await plugin.translate('sent','salon ici',undefined,{channelId:'100'})).text,'lobby ici');assert.equal((await plugin.translate('sent','salon ici',undefined,{channelId:'200'})).text,'channel ici');assert.equal((await plugin.translate('sent','salon ici',undefined,{channelId:'dm'})).text,'conversation ici');assert.equal(calls,3);await plugin.translate('sent','salon ici',undefined,{channelId:'100'});assert.equal(calls,3);
 state.settings.protectedWords='salon';assert.equal((await plugin.translate('sent','salon',undefined,{channelId:'100'})).text,'salon');
});
test("shared glossary: oversized migration keeps legacy rules and data",()=>{
 state.settings.glossary=JSON.stringify(Array.from({length:1000},(_,i)=>({source:'word'+i,replacement:'value'+i,language:'en'})));state.settings.serverProfiles=JSON.stringify({'1':{glossary:JSON.stringify([{source:'legacy',replacement:'retained',language:'en'}])}});const original=state.settings.serverProfiles;plugin.start();assert.equal(state.settings.serverProfiles,original);state.channelGuilds={'100':'1'};assert.equal(JSON.parse(getScopedSettings('100').glossary)[0].replacement,'retained');
});
