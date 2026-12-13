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

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { TooltipContainer } from "@components/TooltipContainer";
import { RenderModalProps } from "@vencord/discord-types";
import { Modal, openModal, SearchableSelect, TextInput, useEffect, useMemo, useRef, useState } from "@webpack/common";

import { advancedText } from "./advancedMessages";
import { ChannelRulesPanel } from "./ChannelRulesPanel";
import { CustomBackground } from "./CustomBackground";
import { useMessages } from "./i18n";
import { backgroundPreviewEvent, mediaExtras } from "./mediaExtras";
import { languageLabel } from "./messages";
import { PanelIcon } from "./PanelIcon";
import { editingGuildId, profileSettings as settings } from "./profileSettings";
import { ProfileSelector, ProfilesPanel } from "./ProfilesPanel";
import { QuickButtonsPanel } from "./QuickButtonsPanel";
import { resolveQuickLanguage } from "./quickLanguages";
import { getTheme, themeStyle } from "./themes";
import { cl, getLanguages, testKagiConnection } from "./utils";
import { About, AppearancePanel, MessageMode, ProtectedWords, TranslationPreview } from "./WordsPanel";

type LanguageKey = "receivedInput" | "receivedOutput" | "sentInput" | "sentOutput";
const CONTROL_KEYS = ["service", "uiLanguage", "deeplApiKey", "kagiSession", "autoTranslateReceived", "ignoreBotMessages", "autoTranslateEmbeds", "showAutoTranslateTooltip", "previewBeforeSend"] satisfies (keyof typeof settings.def)[];
const DASHBOARD_KEYS = ["uiLanguage", "colorTheme", "customBackgroundEnabled", "backgroundOpacity", "compactMode"] satisfies (keyof typeof settings.def)[];

function LanguageSelect({ settingsKey }: { settingsKey: LanguageKey; }) {
    const s = settings.use([settingsKey, "service", "uiLanguage"]);
    const t = useMessages();
    const includeAuto = settingsKey.endsWith("Input");
    const options = useMemo(() => Object.entries(getLanguages())
        .filter(([code]) => includeAuto || (code !== "auto" && code !== ""))
        .map(([value, name]) => ({ value, label: value === "auto" || value === "" ? t.detect : languageLabel(value, name, s.uiLanguage) })),
    [s.service, s.uiLanguage, includeAuto, t]);
    const label = includeAuto ? t.source : t.target;
    const languages = getLanguages();
    const value = includeAuto && (!s[settingsKey] || s[settingsKey] === "auto")
        ? Object.hasOwn(languages, "auto") ? "auto" : ""
        : resolveQuickLanguage(s[settingsKey], languages);
    return <div className={cl("language-field")}><Heading tag="h5">{label}</Heading>
        <SearchableSelect aria-label={label} options={options} value={value} placeholder={t.chooseLanguage} maxVisibleItems={5} closeOnSelect onChange={v => settings.store[settingsKey] = v} />
        {!options.some(option => option.value === value) && <Paragraph size="xs">{t.providerLanguageUnavailable}</Paragraph>}
    </div>;
}

function TranslationControls() {
    const s = settings.use(CONTROL_KEYS);
    const t = useMessages();
    const [checkingKagi, setCheckingKagi] = useState(false);
    const [kagiResult, setKagiResult] = useState<{ ok: boolean; message: string; }>();
    const kagiRequest = useRef(0);
    useEffect(() => {
        kagiRequest.current++;
        setKagiResult(undefined);
        setCheckingKagi(false);
        return () => { kagiRequest.current++; };
    }, [s.service, s.kagiSession]);
    const providers = [
        { value: "google", label: "Google Translate" },
        { value: "deepl", label: "DeepL Free · " + t.apiRequired },
        { value: "deepl-pro", label: "DeepL Pro · " + t.apiRequired },
        { value: "kagi", label: "Kagi Translate · " + t.sessionRequired }
    ];
    return <section className={cl("panel")}>
        <Heading tag="h3">{t.overviewTitle}</Heading><Paragraph>{t.overviewText}</Paragraph>
        <div className={cl("provider-card")}>
            <Heading tag="h5">{t.service}</Heading>
            {IS_WEB ? <Paragraph>{t.googleWeb}</Paragraph> : <SearchableSelect aria-label={t.service} options={providers} value={s.service} closeOnSelect maxVisibleItems={4} onChange={v => settings.store.service = v} />}
            <Paragraph size="xs">{t.serviceHint}</Paragraph>
            {!IS_WEB && (s.service === "deepl" || s.service === "deepl-pro") && <div className={cl("secret-field")}><Heading tag="h5">{t.deeplKey}</Heading><TextInput aria-label={t.deeplKey} type="password" value={s.deeplApiKey} onChange={v => settings.store.deeplApiKey = v} /><Paragraph size="xs">{t.secretHint}</Paragraph></div>}
            {!IS_WEB && s.service === "kagi" && <div className={cl("secret-field")}>
                <Heading tag="h5">{t.kagiKey}</Heading>
                <TextInput aria-label={t.kagiKey} type="password" value={s.kagiSession} onChange={v => settings.store.kagiSession = v} />
                <Paragraph size="xs">{t.kagiSessionHelp}</Paragraph>
                <Paragraph size="xs">{t.autoSaveHint}</Paragraph>
                <Button size="small" variant="secondary" disabled={checkingKagi || !s.kagiSession.trim()} onClick={async () => {
                    const requestId = ++kagiRequest.current;
                    setCheckingKagi(true);
                    setKagiResult(undefined);
                    try {
                        await testKagiConnection();
                        if (kagiRequest.current === requestId) setKagiResult({ ok: true, message: t.kagiTestSuccess });
                    } catch (error) {
                        if (kagiRequest.current === requestId) setKagiResult({ ok: false, message: error instanceof Error ? error.message : typeof error === "string" ? error : t.translationError });
                    } finally {
                        if (kagiRequest.current === requestId) setCheckingKagi(false);
                    }
                }}>{checkingKagi ? t.kagiTesting : t.kagiTest}</Button>
                {kagiResult && <Paragraph size="xs" role="status" className={cl("connection-result", { "connection-ok": kagiResult.ok, "connection-error": !kagiResult.ok })}>{kagiResult.message}</Paragraph>}
            </div>}
        </div>
        <div className={cl("language-grid")}>
            <LanguageCard direction="received" />
            <LanguageCard direction="sent" />
        </div>
        <div className={cl("options")}>
            <FormSwitch title={advancedText(s.uiLanguage).preview} description={advancedText(s.uiLanguage).previewHint} value={s.previewBeforeSend} onChange={value => settings.store.previewBeforeSend = value} hideBorder />
            <FormSwitch title={t.autoReceivedTitle} description={t.autoReceivedDescription} value={s.autoTranslateReceived} onChange={v => settings.store.autoTranslateReceived = v} hideBorder />
            <FormSwitch title={t.ignoreBotsTitle} description={t.ignoreBotsDescription} value={s.ignoreBotMessages} onChange={v => settings.store.ignoreBotMessages = v} hideBorder />
            <FormSwitch title={t.autoEmbedsTitle} description={t.autoEmbedsDescription} value={s.autoTranslateEmbeds} onChange={v => settings.store.autoTranslateEmbeds = v} hideBorder />
            <FormSwitch title={t.tooltipTitle} description={t.tooltipDescription} value={s.showAutoTranslateTooltip} onChange={v => settings.store.showAutoTranslateTooltip = v} hideBorder />
        </div>
    </section>;
}

function LanguageCard({ direction }: { direction: "received" | "sent"; }) {
    const input = `${direction}Input` as const;
    const output = `${direction}Output` as const;
    const s = settings.use([input, output]);
    const t = useMessages();
    const canSwap = !!s[input] && s[input] !== "auto";
    return <div className={cl("language-card")}>
        <div className={cl("language-card-top")}>
            <Heading tag="h5">{direction === "received" ? t.received : t.sent}</Heading>
            <TooltipContainer text={canSwap ? t.swapLanguages : t.swapUnavailable}>
                <Button variant="none" size="iconOnly" className={cl("swap")} aria-label={t.swapLanguages} disabled={!canSwap} onClick={() => {
                    const source = s[input];
                    const target = s[output];
                    settings.store[input] = target;
                    settings.store[output] = source;
                }}>⇄</Button>
            </TooltipContainer>
        </div>
        <LanguageSelect settingsKey={input} />
        <span className={cl("direction")} aria-hidden="true">↓</span>
        <LanguageSelect settingsKey={output} />
    </div>;
}

export function TranslateModal({ rootProps }: { rootProps: RenderModalProps; }) {
    const s = settings.use(DASHBOARD_KEYS);
    const modalScroller = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const reference: unknown = modalScroller.current;
        const scroller: unknown = reference instanceof HTMLElement ? reference
            : reference && typeof reference === "object" && "getScrollerNode" in reference && typeof reference.getScrollerNode === "function" ? reference.getScrollerNode() : null;
        if (!(scroller instanceof HTMLElement)) return;
        const className = cl("modal-scroller");
        scroller.classList.add(className);
        let panel = scroller.parentElement;
        while (panel && panel !== document.body && !panel.querySelector("." + cl("modal-brand"))) panel = panel.parentElement;
        const surface = panel && panel !== document.body ? panel : null;
        surface?.classList.add(cl("modal-surface"));
        if (surface) surface.dataset.saruCompact = String(s.compactMode);
        if (surface) {
            surface.dataset.saruTheme = getTheme(s.colorTheme).id;
            for (const [key, value] of Object.entries(themeStyle(s.colorTheme))) surface.style.setProperty(key, String(value));
        }
        return () => { scroller.classList.remove(className); surface?.classList.remove(cl("modal-surface")); if (surface) { delete surface.dataset.saruCompact; delete surface.dataset.saruTheme; } if (surface) for (const key of Object.keys(themeStyle(s.colorTheme))) surface.style.removeProperty(key); };
    }, [s.colorTheme, s.compactMode]);
    const t = useMessages();
    const extra = mediaExtras(s.uiLanguage);
    const [backgroundPreview, setBackgroundPreview] = useState(false);
    useEffect(() => {
        const show = () => setBackgroundPreview(true);
        const escape = (event: KeyboardEvent) => { if (backgroundPreview && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setBackgroundPreview(false); } };
        window.addEventListener(backgroundPreviewEvent, show);
        document.addEventListener("keydown", escape, true);
        return () => { window.removeEventListener(backgroundPreviewEvent, show); document.removeEventListener("keydown", escape, true); };
    }, [backgroundPreview]);
    const [tab, setTab] = useState<"translation" | "quick" | "channels" | "words" | "preview" | "profiles" | "appearance">("translation");
    const tabs = [{ id: "translation", label: t.tabTranslation, icon: "↔" }, { id: "quick", label: t.tabQuick, icon: "▦" }, { id: "channels", label: t.tabChannels, icon: "#" }, { id: "words", label: t.tabWords, icon: "◇" }, { id: "preview", label: t.tabPreview, icon: "▷" }] as const;
    const appearanceTab = { id: "appearance", label: t.tabAppearance, icon: "✦" } as const;
    const profileTab = { id: "profiles", label: t.tabProfiles, icon: "◈" } as const;
    return <Modal {...rootProps} title={<span className={cl("modal-brand")}><span><PanelIcon name="translation" /></span>SaruLingo</span>} size="lg" scrollerRef={modalScroller}>
        <div className={cl("dashboard", "dashboard-special")} lang={s.uiLanguage} style={{ ...themeStyle(s.colorTheme), ...{ "--saru-media-opacity": `${s.backgroundOpacity}%` } }} data-saru-theme={getTheme(s.colorTheme).id} data-compact={s.compactMode ? "true" : "false"} data-custom-background={s.customBackgroundEnabled ? "true" : "false"} data-background-preview={backgroundPreview ? "true" : "false"}>
            <CustomBackground />
            {backgroundPreview && <Button autoFocus variant="secondary" className={cl("background-preview-exit")} onClick={() => setBackgroundPreview(false)}>{extra.exit} · Esc</Button>}
            <div className={cl("unified-header")}><About compact /><ProfileSelector /></div>
            <nav className={cl("tabs")} aria-label="SaruLingo">
                {[...tabs, profileTab, appearanceTab].map(item => <Button key={item.id} variant="none" className={cl("tab", { selected: item.id === tab })} aria-pressed={item.id === tab} onClick={() => setTab(item.id)}><PanelIcon name={item.id} />{item.label}</Button>)}
            </nav>
            <div key={`${tab}:${editingGuildId() ?? "base"}`} className={cl("panel-body")}>
                {tab === "translation" && <><MessageMode /><TranslationControls /></>}
                {tab === "appearance" && <AppearancePanel />}
                {tab === "quick" && <QuickButtonsPanel />}
                {tab === "channels" && <ChannelRulesPanel />}
                {tab === "words" && <ProtectedWords />}
                {tab === "preview" && <TranslationPreview />}
                {tab === "profiles" && <ProfilesPanel onEdit={() => setTab("translation")} />}
            </div>
        </div>
    </Modal>;
}

export function openTranslateModal() {
    if (settings.store.editingProfile === "current") settings.store.editingProfile = editingGuildId() ?? "base";
    openModal(props => <TranslateModal rootProps={props} />);
}
