/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DeeplLanguages, GoogleLanguages, KagiLanguages } from "./languages";
import { resolveQuickLanguage } from "./quickLanguages";

export interface TranslationLanguages {
    receivedInput: string;
    receivedOutput: string;
    sentInput: string;
    sentOutput: string;
}

export function getServiceLanguages(service: string | undefined, web = false) {
    return web || service === "google" ? GoogleLanguages : service === "kagi" ? KagiLanguages : DeeplLanguages;
}

export function adaptServiceLanguages(current: TranslationLanguages, service: string | undefined, web = false): TranslationLanguages {
    const languages = getServiceLanguages(service, web);
    const auto = !web && (service === "deepl" || service === "deepl-pro") ? "" : "auto";
    const source = (code: string) => !code || code === "auto" ? auto : resolveQuickLanguage(code, languages);
    return {
        receivedInput: source(current.receivedInput),
        receivedOutput: resolveQuickLanguage(current.receivedOutput, languages),
        sentInput: source(current.sentInput),
        sentOutput: resolveQuickLanguage(current.sentOutput, languages)
    };
}
