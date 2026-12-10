/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ChatBarButtonFactory } from "@api/ChatButtons";
import { Button } from "@components/Button";
import { TooltipContainer } from "@components/TooltipContainer";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { findByPropsLazy } from "@webpack";
import { ComponentDispatch, DraftStore, ReactDOM, SelectedChannelStore, showToast, useRef, useState, useStateFromStores } from "@webpack/common";

import { reviewTranslation } from "./DraftReview";
import { text, useMessages } from "./i18n";
import { languageLabel } from "./messages";
import { useScopedSettings } from "./profileSettings";
import { QUICK_LANGUAGE_KEYS, quickLanguageLabel, resolveQuickLanguage } from "./quickLanguages";
import { settings } from "./settings";
import { getTheme, themeStyle } from "./themes";
import { cl, getLanguages, translate } from "./utils";

const DraftActions = findByPropsLazy("saveDraft", "clearDraft") as { saveDraft(channelId: string, content: string, type: number): void; };

let generation = 0;
let translatedDraft: { channelId: string; content: string; original: string; draftType: number; } | undefined;
const pending = new Set<string>();
const QUICK_KEYS = ["quickButtonCount", ...QUICK_LANGUAGE_KEYS, "service", "uiLanguage", "sentOutput", "colorTheme", "themeQuickButtons", "quickButtonTheme"] satisfies (keyof typeof settings.def)[];

export function resetDraftTranslation() {
    generation++;
    translatedDraft = undefined;
}

export function consumeDraftTranslation(channelId: string, content: string) {
    if (translatedDraft?.channelId !== channelId) return false;
    const matches = translatedDraft.content === content;
    translatedDraft = undefined;
    return matches;
}

function applyDraftText(channelId: string, draftType: number, content: string, composer?: HTMLElement) {
    composer?.focus();
    ReactDOM.flushSync(() => ComponentDispatch.dispatchToLastSubscribed("CLEAR_TEXT"));
    ReactDOM.flushSync(() => insertTextIntoChatInputBox(content));
    DraftActions.saveDraft(channelId, content, draftType);
}

export function undoDraftTranslation(channelId: string, draftType: number, composer?: HTMLElement) {
    if (!translatedDraft || translatedDraft.channelId !== channelId || translatedDraft.draftType !== draftType
        || (composer ? !composer.isConnected : SelectedChannelStore.getChannelId() !== channelId) || DraftStore.getDraft(channelId, draftType) !== translatedDraft.content) {
        showToast({ text: text().undoChanged });
        return false;
    }
    applyDraftText(channelId, draftType, translatedDraft.original, composer);
    translatedDraft = undefined;
    return true;
}

export async function translateDraft(channelId: string, draftType: number, target?: string, composer?: HTMLElement) {
    if (pending.has(channelId) || (composer ? !composer.isConnected : SelectedChannelStore.getChannelId() !== channelId)) return;
    const original = DraftStore.getDraft(channelId, draftType);
    if (!original?.trim()) {
        showToast({ text: text().draftEmpty });
        return;
    }
    const requestGeneration = generation;
    const undoOriginal = translatedDraft?.channelId === channelId && translatedDraft.content === original ? translatedDraft.original : original;
    pending.add(channelId);
    try {
        const result = await translate("sent", original, target, { channelId });
        if (requestGeneration !== generation) return;
        if ((composer ? !composer.isConnected : SelectedChannelStore.getChannelId() !== channelId) || DraftStore.getDraft(channelId, draftType) !== original) {
            showToast({ text: text().draftChanged });
            return;
        }
        const content = settings.store.previewBeforeSend ? await reviewTranslation(original, result.text, { channelId, target }) : result.text;
        if (content === undefined || requestGeneration !== generation) return;
        if ((composer ? !composer.isConnected : SelectedChannelStore.getChannelId() !== channelId) || DraftStore.getDraft(channelId, draftType) !== original) { showToast({ text: text().draftChanged }); return; }
        applyDraftText(channelId, draftType, content, composer);
        translatedDraft = { channelId, content, original: undoOriginal, draftType };
    } catch {
        return;
    } finally {
        pending.delete(channelId);
    }
}

export const DraftTranslateButton: ChatBarButtonFactory = ({ isMainChat, isAnyChat, channel, type }) => {
    const t = useMessages();
    const s = useScopedSettings(QUICK_KEYS, channel.id);
    const quickTheme = !s.quickButtonTheme || s.quickButtonTheme === "plugin" ? s.colorTheme : s.quickButtonTheme;
    const count = s.quickButtonCount ?? 3;
    const [busy, setBusy] = useState(false);
    const [activeLanguage, setActiveLanguage] = useState<string>();
    const working = useRef(false);
    const draft = useStateFromStores([DraftStore], () => DraftStore.getDraft(channel.id, type.drafts.type), [channel.id, type.drafts.type]);
    if (!(isMainChat || isAnyChat || [10, 11, 12].includes(channel.type)) || count === 0) return null;

    const run = async (target: string, composer?: HTMLElement) => {
        if (working.current) return;
        working.current = true;
        setActiveLanguage(target);
        setBusy(true);
        try {
            await translateDraft(channel.id, type.drafts.type, target, composer);
        } finally {
            working.current = false;
            setBusy(false);
            setActiveLanguage(undefined);
        }
    };

    return <div className={cl("quick-languages")} data-themed={s.themeQuickButtons ? "true" : "false"} data-saru-theme={s.themeQuickButtons ? getTheme(quickTheme).id : undefined} style={s.themeQuickButtons ? themeStyle(quickTheme) : undefined} role="group" aria-label={t.quickLanguages} aria-busy={busy}>
            {QUICK_LANGUAGE_KEYS.slice(0, count).map(key => {
                const languages = getLanguages();
                const code = resolveQuickLanguage(s[key], languages, s.sentOutput);
                const available = Object.hasOwn(languages, code) && code !== "auto" && code !== "";
                const label = available ? `${t.translateDraft} · ${languageLabel(code, languages[code] ?? code, s.uiLanguage)}` : t.quickUnavailable;
                return <TooltipContainer key={key} text={label}>
                    <Button variant="none" size="min" className={cl("quick-language", { busy: busy && activeLanguage === code })} aria-label={label} disabled={busy || !available} onClick={event => run(code, isMainChat ? undefined : event.currentTarget.closest("form")?.querySelector<HTMLElement>('[contenteditable="true"]') ?? undefined)}>
                        <span className={cl("quick-language-code")}>{quickLanguageLabel(s[key])}</span>
                    </Button>
                </TooltipContainer>;
            })}
        {translatedDraft?.channelId === channel.id && translatedDraft.content === draft && <TooltipContainer text={t.undoDraft}>
            <Button variant="none" size="min" className={cl("quick-undo")} aria-label={t.undoDraft} disabled={busy} onClick={event => {
                undoDraftTranslation(channel.id, type.drafts.type, event.currentTarget.closest("form")?.querySelector<HTMLElement>('[contenteditable="true"]') ?? undefined);
                setActiveLanguage(undefined);
            }}>↶</Button>
        </TooltipContainer>}
    </div>;
};
