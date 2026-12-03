/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { getMessages } from "./messages";
import { settings } from "./settings";

const LOCALE_KEYS = ["uiLanguage"] satisfies (keyof typeof settings.def)[];
export function useMessages() {
    return getMessages(settings.use(LOCALE_KEYS).uiLanguage);
}
export function text() {
    return getMessages(settings.store.uiLanguage);
}
