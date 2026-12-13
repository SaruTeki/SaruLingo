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

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { OptionType } from "@utils/types";

import { useMessages } from "./i18n";
import { adaptServiceLanguages } from "./providerLanguages";
import { openTranslateModal } from "./TranslateModal";

function ManageSettings() {
    const t = useMessages();
    return <Button className="vc-saruteki-translate-open" onClick={openTranslateModal}>{t.openSettings} ↗</Button>;
}

export const settings = definePluginSettings({
    compactMode: { type: OptionType.BOOLEAN, description: "Use compact settings cards and spacing.", default: false, hidden: true },
    previewBeforeSend: { type: OptionType.BOOLEAN, description: "Review translations before applying or sending them.", default: false, hidden: true },
    userRules: { type: OptionType.STRING, description: "Global translation preferences per person.", default: "{}", hidden: true },
    backgroundEconomy: { type: OptionType.BOOLEAN, description: "Show a still image instead of animated backgrounds.", default: false, hidden: true },
    backgroundLoopStart: { type: OptionType.NUMBER, description: "Video loop start in seconds.", default: 0, hidden: true },
    backgroundLoopEnd: { type: OptionType.NUMBER, description: "Video loop end in seconds, or zero for full duration.", default: 0, hidden: true },
    backgroundSettingsVisible: { type: OptionType.BOOLEAN, description: "Expand optional custom background settings.", default: false, hidden: true },
    backgroundFit: { type: OptionType.STRING, description: "Custom background fit: cover, contain or fill.", default: "cover", hidden: true },
    backgroundX: { type: OptionType.NUMBER, description: "Horizontal background position percentage.", default: 50, hidden: true },
    backgroundY: { type: OptionType.NUMBER, description: "Vertical background position percentage.", default: 50, hidden: true },
    backgroundZoom: { type: OptionType.NUMBER, description: "Custom background zoom percentage.", default: 100, hidden: true },
    backgroundSpeed: { type: OptionType.NUMBER, description: "Background video playback speed.", default: 1, hidden: true },
    backgroundMirror: { type: OptionType.BOOLEAN, description: "Mirror the custom background horizontally.", default: false, hidden: true },
    customBackgroundEnabled: { type: OptionType.BOOLEAN, description: "Show the local custom background in SaruLingo.", default: false, hidden: true },
    backgroundPlayback: { type: OptionType.BOOLEAN, description: "Play background videos while the SaruLingo panel is visible.", default: true, hidden: true },
    backgroundBrightness: { type: OptionType.NUMBER, description: "Background brightness percentage.", default: 50, hidden: true },
    backgroundBlur: { type: OptionType.NUMBER, description: "Background blur in pixels.", default: 0, hidden: true },
    backgroundOpacity: { type: OptionType.NUMBER, description: "Card opacity percentage.", default: 85, hidden: true },
    quickButtonTheme: { type: OptionType.STRING, description: "Visual theme for quick language buttons, or plugin to follow the main theme.", default: "plugin", hidden: true },
    themeQuickButtons: { type: OptionType.BOOLEAN, description: "Apply the plugin theme to quick language buttons.", default: false, hidden: true },
    colorTheme: { type: OptionType.STRING, description: "SaruLingo visual theme.", default: "cyberpunk", hidden: true },
    profileDefaults: { type: OptionType.STRING, description: "Default settings for server profiles.", default: '{"receivedOutput":"en","sentOutput":"en"}', hidden: true },
    serverProfiles: { type: OptionType.STRING, description: "Custom settings for each server.", default: "{}", hidden: true },
    editingProfile: { type: OptionType.STRING, description: "Profile currently being edited.", default: "current", hidden: true },
    previousBackup: { type: OptionType.STRING, description: "Previous settings before restoring a backup.", default: "", hidden: true },
    updateCheckedAt: { type: OptionType.STRING, description: "Last SaruLingo update check time.", default: "", hidden: true },
    updateLatestVersion: { type: OptionType.STRING, description: "Last SaruLingo version reported by GitHub.", default: "", hidden: true },
    updateNotifiedVersion: { type: OptionType.STRING, description: "Last SaruLingo update version already announced.", default: "", hidden: true },
    glossary: { type: OptionType.STRING, description: "Preferred translations by target language.", default: "[]", hidden: true },
    translationCache: { type: OptionType.BOOLEAN, description: "Remember up to 500 translations temporarily.", default: true, hidden: true },
    autoTranslateEmbeds: { type: OptionType.BOOLEAN, description: "Include the text of rich embeds in automatic translation.", default: false, hidden: true },
    ignoreBotMessages: {
        type: OptionType.BOOLEAN,
        description: "Skip bot and webhook messages during automatic translation.",
        default: false,
        hidden: true
    },
    ignoredPassages: {
        type: OptionType.STRING,
        description: "Selected passages to preserve during translation.",
        default: "[]",
        hidden: true
    },
    channelRules: {
        type: OptionType.STRING,
        description: "Per-channel translation preferences.",
        default: "{}",
        hidden: true
    },
    quickButtonCount: {
        type: OptionType.SELECT,
        description: "Number of quick translation buttons.",
        hidden: true,
        options: [
            { label: "0", value: 0 },
            { label: "1", value: 1 },
            { label: "2", value: 2 },
            { label: "3", value: 3, default: true },
            { label: "4", value: 4 }
        ] as const
    },
    quickLanguage1: { type: OptionType.STRING, description: "First quick translation language.", default: "en", hidden: true },
    quickLanguage2: { type: OptionType.STRING, description: "Second quick translation language.", default: "de", hidden: true },
    quickLanguage3: { type: OptionType.STRING, description: "Third quick translation language.", default: "es", hidden: true },
    quickLanguage4: { type: OptionType.STRING, description: "Fourth quick translation language.", default: "fr", hidden: true },
    autoTranslateReceived: {
        type: OptionType.BOOLEAN,
        description: "Automatically translate incoming messages displayed in chat.",
        default: true,
        hidden: true
    },
    uiLanguage: {
        type: OptionType.SELECT,
        description: "SaruLingo interface language.",
        hidden: true,
        options: [
            { label: "Français", value: "fr", default: true },
            { label: "English", value: "en" },
            { label: "Deutsch", value: "de" },
            { label: "Español", value: "es" },
            { label: "Português (Brasil)", value: "pt-BR" }
        ] as const
    },
    receivedInput: {
        type: OptionType.STRING,
        description: "Langue source des messages reçus",
        default: "auto",
        hidden: true
    },
    receivedOutput: {
        type: OptionType.STRING,
        description: "Traduire les messages reçus en",
        default: "fr",
        hidden: true
    },
    sentInput: {
        type: OptionType.STRING,
        description: "Langue source de tes messages",
        default: "auto",
        hidden: true
    },
    sentOutput: {
        type: OptionType.STRING,
        description: "Traduire tes messages en",
        default: "en",
        hidden: true
    },
    service: {
        type: OptionType.SELECT,
        displayName: "Service de traduction",
        description: IS_WEB ? "Google Translate est utilisé sur le Web." : "Choisis ton service de traduction.",
        hidden: true,
        options: [
            { label: "Google Translate", value: "google", default: true },
            { label: "DeepL Free · clé API nécessaire", value: "deepl" },
            { label: "DeepL Pro · clé API nécessaire", value: "deepl-pro" },
            { label: "Kagi Translate · jeton nécessaire", value: "kagi" }
        ] as const,
        onChange: syncServiceLanguages
    },
    deeplApiKey: {
        hidden: true,
        type: OptionType.STRING,
        displayName: "Clé API DeepL",
        description: "Clé personnelle depuis deepl.com/your-account.",
        default: "",
        componentProps: { type: "password" }
    },
    kagiSession: {
        hidden: true,
        type: OptionType.STRING,
        displayName: "Jeton de session Kagi",
        description: "Jeton personnel depuis kagi.com/settings?p=user_details.",
        default: "",
        componentProps: { type: "password" }
    },
    autoTranslate: {
        hidden: true,
        type: OptionType.BOOLEAN,
        displayName: "Traduction automatique avant envoi",
        description: "Traduit tes messages avant envoi. Maj + clic ou clic droit sur le bouton pour basculer.",
        default: false
    },
    showAutoTranslateTooltip: {
        hidden: true,
        type: OptionType.BOOLEAN,
        displayName: "Confirmation de traduction",
        description: "Affiche une info-bulle après une traduction automatique.",
        default: true
    },
    protectedWords: {
        type: OptionType.STRING,
        description: "Un mot ou une expression par ligne.",
        default: "np",
        hidden: true
    },
    caseSensitive: {
        type: OptionType.BOOLEAN,
        description: "Respecter la casse des mots protégés.",
        default: false,
        hidden: true
    },
    protectDiscord: {
        type: OptionType.BOOLEAN,
        description: "Préserver les mentions, emojis personnalisés, liens et code.",
        default: true,
        hidden: true
    },
    manageTranslateSettings: {
        type: OptionType.COMPONENT,
        component: ManageSettings
    }
}).withPrivateSettings<{
    dismissedAutoTranslateAlert?: boolean;
}>();

export function syncServiceLanguages() {
    Object.assign(settings.store, adaptServiceLanguages(settings.store, settings.store.service, IS_WEB));
}
