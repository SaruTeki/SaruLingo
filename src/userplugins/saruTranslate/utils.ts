/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { classNameFactory } from "@utils/css";
import { onlyOnce } from "@utils/onlyOnce";
import { PluginNative } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { ChannelStore, showToast } from "@webpack/common";

import { resolveChannelRule } from "./channelRules";
import { glossaryForLanguage } from "./glossary";
import { text as uiText } from "./i18n";
import { DeeplLanguages, deeplLanguageToGoogleLanguage, GoogleLanguages } from "./languages";
import { languageLabel } from "./messages";
import { channelGuildId, editingGuildId, getEditorSettings, getScopedSettings } from "./profileSettings";
import { translateWithContext } from "./protection";
import { getServiceLanguages } from "./providerLanguages";
import { resolveQuickLanguage } from "./quickLanguages";
import { settings } from "./settings";
import { cachedTranslation, peekTranslationCache, syncTranslationCache } from "./translationCache";
import { directRecipient, userRule } from "./userRules";

export const cl = classNameFactory("vc-saruteki-translate-");

const Native = VencordNative.pluginHelpers.SaruLingo as PluginNative<typeof import("./native")>;

interface GoogleData {
    translation: string;
    sourceLanguage: string;
}

interface DeeplData {
    translations: {
        detected_source_language: string;
        text: string;
    }[];
}

export interface TranslationValue {
    sourceLanguageCode?: string;
    sourceLanguage: string;
    text: string;
}

export const getLanguages = () => {
    return getServiceLanguages(settings.store.service, IS_WEB);
};

export function getMessageContent(message: Message) {
    return message.content
        || message.messageSnapshots?.[0]?.message.content
        || message.embeds?.find(embed => embed.type === "auto_moderation_message")?.rawDescription || "";
}

function translationContext(kind: "received" | "sent", text: string, targetOverride?: string, channelId?: string, editorProfile = false) {
    const scoped = editorProfile ? getEditorSettings() : getScopedSettings(channelId);
    const configuredSource = scoped[`${kind}Input`];
    const configuredTarget = scoped[`${kind}Output`];
    const rule = channelId ? resolveChannelRule(settings.store.channelRules, channelId, ChannelStore.getChannel(channelId)?.parent_id) : undefined;
    const person = kind === "sent" && channelId && !editorProfile ? userRule(settings.store.userRules, directRecipient(ChannelStore.getChannel(channelId))) : undefined;
    const temporaryTarget = targetOverride ?? person?.sentOutput ?? rule?.[`${kind}Output`];
    const languages = getLanguages();
    const source = !configuredSource || configuredSource === "auto"
        ? Object.hasOwn(languages, "auto") ? "auto" : ""
        : resolveQuickLanguage(configuredSource, languages);
    const target = resolveQuickLanguage(temporaryTarget ?? configuredTarget, languages, configuredTarget);
    if (!Object.hasOwn(languages, target) || target === "auto" || target === "") throw uiText().quickUnavailable;
    if (source !== "auto" && source !== "" && !Object.hasOwn(languages, source)) throw uiText().providerLanguageUnavailable;

    syncTranslationCache(JSON.stringify([settings.store.service, settings.store.deeplApiKey, settings.store.kagiSession, settings.store.uiLanguage, settings.store.translationCache]));
    const glossary = glossaryForLanguage(scoped.glossary, target, languages, editorProfile ? editingGuildId() : channelGuildId(channelId), scoped.caseSensitive);
    return { source, target, glossary, preferences: scoped, key: JSON.stringify([source, target, text, scoped.protectedWords, scoped.ignoredPassages, glossary, scoped.caseSensitive, scoped.protectDiscord]) };
}

export function getCachedTranslation(kind: "received" | "sent", text: string, targetOverride?: string, channelId?: string) {
    if (!settings.store.translationCache) return;
    try { return peekTranslationCache(translationContext(kind, text, targetOverride, channelId).key); }
    catch { return; }
}

export async function translate(kind: "received" | "sent", text: string, targetOverride?: string, options: { silent?: boolean; channelId?: string; editorProfile?: boolean; } = {}): Promise<TranslationValue> {
    const translate = IS_WEB ? googleTranslate : (() => {
        switch (settings.store.service) {
            case "google":
                return googleTranslate;
            case "kagi":
                return kagiTranslate;
            default:
                return deeplTranslate;
        }
    })();

    try {
        const { source, target, key, glossary, preferences } = translationContext(kind, text, targetOverride, options.channelId, options.editorProfile);
        const run = async () => {
            const result = await translateWithContext(
                text,
                {
                    protectedWords: preferences.protectedWords,
                    caseSensitive: preferences.caseSensitive,
                    protectDiscord: preferences.protectDiscord,
                    ignoredPassages: preferences.ignoredPassages,
                    glossary
                },
                fragment => translate(fragment, source, target)
            );
            return { ...result, sourceLanguage: result.sourceLanguage === "Texte protégé" ? uiText().protectedOnly : result.sourceLanguage };
        };
        return settings.store.translationCache ? await cachedTranslation(key, run) : await run();
    } catch (e) {
        const userMessage = typeof e === "string"
            ? e
            : e instanceof Error && e.message.startsWith("Trop de fragments")
                ? uiText().tooManyParts
                : uiText().translationError;

        if (!options.silent) showToast({ text: userMessage, variant: "critical" });

        throw e instanceof Error
            ? e
            : new Error(userMessage);
    }
}

async function googleTranslate(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    const url = "https://translate-pa.googleapis.com/v1/translate?" + new URLSearchParams({
        "params.client": "gtx",
        "dataTypes": "TRANSLATION",
        "key": "AIzaSyDLEeFI5OtFBwYBIoK_jj5m32rZK5CkCXA", // some google API key
        "query.sourceLanguage": sourceLang,
        "query.targetLanguage": targetLang,
        "query.text": text,
    });

    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok)
        throw new Error(
            `Google Translate (${sourceLang} -> ${targetLang})`
            + `\n${res.status} ${res.statusText}`
        );

    const { sourceLanguage, translation }: GoogleData = await res.json();

    return {
        sourceLanguageCode: sourceLanguage,
        sourceLanguage: languageLabel(sourceLanguage, GoogleLanguages[sourceLanguage] ?? sourceLanguage, settings.store.uiLanguage),
        text: translation
    };
}

function fallbackToGoogle(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    return googleTranslate(
        text,
        deeplLanguageToGoogleLanguage(sourceLang),
        deeplLanguageToGoogleLanguage(targetLang)
    );
}

const showDeeplApiQuotaToast = onlyOnce(
    () => showToast({ text: uiText().quota, variant: "critical" })
);

const showDeeplApiKeyToast = onlyOnce(
    () => showToast({ text: uiText().noKey, variant: "critical" })
);

async function deeplTranslate(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    // DeepL stays selected. Google serves this translation only.
    if (!settings.store.deeplApiKey) {
        showDeeplApiKeyToast();

        return fallbackToGoogle(text, sourceLang, targetLang);
    }

    // CORS jumpscare
    const { status, data } = await Native.makeDeeplTranslateRequest(
        settings.store.service === "deepl-pro",
        settings.store.deeplApiKey,
        JSON.stringify({
            text: [text],
            target_lang: targetLang,
            ...(sourceLang ? { source_lang: sourceLang.split("-")[0] } : {})
        })
    );

    switch (status) {
        case 200:
            break;
        case -1:
            throw uiText().connectDeepl;
        case 403:
            throw uiText().invalidDeepl;
        case 456:
            showDeeplApiQuotaToast();
            return fallbackToGoogle(text, sourceLang, targetLang);
        default:
            throw new Error(`DeepL (${sourceLang} -> ${targetLang}) : ${status}`);
    }

    const { translations }: DeeplData = JSON.parse(data);
    const src = translations[0].detected_source_language;

    return {
        sourceLanguageCode: src.toLowerCase(),
        sourceLanguage: languageLabel(src.toLowerCase(), DeeplLanguages[src] ?? src, settings.store.uiLanguage),
        text: translations[0].text
    };
}

async function kagiTranslate(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    if (!settings.store.kagiSession.trim()) throw uiText().missingKagi;
    const { status, data } = await Native.makeKagiTranslateRequest(
        settings.store.kagiSession, text, sourceLang, targetLang
    );

    switch (status) {
        case 200:
            break;
        case 401:
            throw uiText().invalidKagi;
        case 403:
            throw uiText().forbiddenKagi;
        case 429:
            throw uiText().limitKagi;
        case -1:
            throw uiText().connectKagi;
        case -2:
            throw uiText().responseKagi;
        case -3:
            throw uiText().invalidKagi;
        default:
            throw new Error(`Kagi (${sourceLang} -> ${targetLang}) : ${status}`);
    }

    if (!data || typeof data !== "object" || !("translation" in data) || typeof data.translation !== "string" || !data.translation.trim()) throw uiText().responseKagi;
    const detected = "detected_language" in data ? data.detected_language : undefined;
    const sourceLanguage = detected && typeof detected === "object" && "label" in detected && typeof detected.label === "string"
        ? detected.label : sourceLang === "auto" || !sourceLang ? uiText().detect : languageLabel(sourceLang, sourceLang, settings.store.uiLanguage);
    return {
        sourceLanguage,
        text: data.translation
    };
}

export async function detectTextLanguage(text: string, channelId?: string): Promise<string | undefined> {
    const languages = getLanguages();
    const target = resolveQuickLanguage(getScopedSettings(channelId).sentOutput, languages);
    if (!target || target === "auto" || !Object.hasOwn(languages, target)) return;
    if (settings.store.service?.startsWith("deepl") && !settings.store.deeplApiKey) return;
    const result = IS_WEB || settings.store.service === "google"
        ? await googleTranslate(text, "auto", target)
        : settings.store.service === "kagi"
            ? await kagiTranslate(text, "auto", target)
            : await deeplTranslate(text, "", target);
    if (result.sourceLanguageCode) return result.sourceLanguageCode;
    return Object.entries(languages).find(([code, label]) => code && code !== "auto" && (label.toLowerCase() === result.sourceLanguage.toLowerCase() || languageLabel(code, label, settings.store.uiLanguage).toLowerCase() === result.sourceLanguage.toLowerCase()))?.[0];
}

export async function testKagiConnection() {
    await kagiTranslate("Hello", "en_us", "de");
}
