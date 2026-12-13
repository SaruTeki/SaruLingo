/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { copyWithToast } from "@utils/discord";
import { chooseFile, saveFile } from "@utils/web";
import { TextArea, useEffect, useRef, useState } from "@webpack/common";

import { advancedText } from "./advancedMessages";
import { CustomBackgroundControls } from "./CustomBackground";
import { glossaryForLanguage } from "./glossary";
import { GlossaryPanel } from "./GlossaryPanel";
import { useMessages } from "./i18n";
import { IgnoredPassagesPanel } from "./IgnoredPassagesPanel";
import { LanguageFlag } from "./LanguageFlag";
import { interfaceLanguages } from "./messages";
import { editingGuildId, profileSettings as settings } from "./profileSettings";
import { parseWords, splitProtected } from "./protection";
import { getTheme, orderedThemes, themeLabel, themeStyle } from "./themes";
import { unifiedText } from "./unifiedMessages";
import { checkForUpdates, UpdateResult } from "./updates";
import { cl, getLanguages, translate } from "./utils";
import { VERSION } from "./version";
import { VocabularyPanel } from "./VocabularyPanel";

const WORD_KEYS = ["glossary", "protectedWords", "ignoredPassages", "caseSensitive", "protectDiscord", "sentInput", "sentOutput", "service", "deeplApiKey", "kagiSession", "uiLanguage"] satisfies (keyof typeof settings.def)[];
const ABOUT_KEYS = ["protectedWords", "caseSensitive", "autoTranslate", "uiLanguage", "colorTheme", "compactMode"] satisfies (keyof typeof settings.def)[];

export function About({ compact = false }: { compact?: boolean; }) {
    const s = settings.use(ABOUT_KEYS);
    const t = useMessages();
    const count = parseWords(s.protectedWords, s.caseSensitive).length;
    const [update, setUpdate] = useState<UpdateResult | "checking" | "error">();
    useEffect(() => {
        let active = true;
        checkForUpdates()
            .then(value => { if (active) setUpdate(value); })
            .catch(() => { if (active) setUpdate("error"); });
        return () => { active = false; };
    }, []);
    async function runUpdateCheck() {
        setUpdate("checking");
        try { setUpdate(await checkForUpdates(true)); }
        catch { setUpdate("error"); }
    }
    let updateMessage = t.updateHint;
    if (update === "checking") updateMessage = t.updateChecking;
    else if (update === "error") updateMessage = t.updateError;
    else if (update?.status === "available") updateMessage = t.updateAvailable.replace("{version}", update.latest);
    else if (update?.status === "current") updateMessage = t.updateCurrent;
    return (
        <section className={cl("identity", { "identity-compact": compact })} lang={s.uiLanguage} style={themeStyle(s.colorTheme)} data-saru-theme={getTheme(s.colorTheme).id}>
            <div className={cl("hero")}>
                <div className={cl("hero-top")}>
                    <span className={cl("brand")}><span className={cl("monogram")} aria-hidden="true">S</span><span className={cl("brand-name")}>SaruLingo</span> <span className={cl("version")}>{VERSION}</span></span>
                    <span className={cl("saved")}><span aria-hidden="true">✓</span> {t.saved}</span>
                </div>
                <Heading tag="h2" className={cl("hero-title")}>{t.tagline}</Heading>
                <Paragraph className={cl("hero-subtitle")}>{t.subtitle}</Paragraph>
                <div className={cl("hero-bottom")}>
                    <span className={cl("signature")}>{t.by}</span>
                    <div className={cl("stats")}>
                        <span className={cl("count")}>{count} {count === 1 ? t.protectedOne : t.protectedCount}</span>
                    </div>
                </div>
            </div>
            <div className={cl("locale-row")}>
                <div><Heading tag="h5">{t.uiLanguage}</Heading><Paragraph size="xs">{t.languageNote}</Paragraph></div>
                <div className={cl("locale-picker")} role="group" aria-label={t.uiLanguage}>
                    {interfaceLanguages.map(locale => <Button key={locale.value} size="small" variant="none" title={locale.label} aria-label={locale.label} aria-pressed={s.uiLanguage === locale.value} className={cl("locale", { selected: s.uiLanguage === locale.value })} onClick={() => settings.store.uiLanguage = locale.value}><span className={cl("locale-flag")}><LanguageFlag language={locale.value} /></span><span>{locale.label}</span><span className={cl("locale-check")} aria-hidden="true">{s.uiLanguage === locale.value ? "✓" : ""}</span></Button>)}
                </div>
            </div>
            <div className={cl("update-row")}>
                <div>
                    <Heading tag="h5">SaruLingo {VERSION}</Heading>
                    <Paragraph size="xs" color={update === "error" ? "text-danger" : undefined} role={update === "error" ? "alert" : undefined}>{updateMessage}</Paragraph>
                </div>
                <Button size="small" variant="secondary" className={cl("update-button")} disabled={update === "checking"} onClick={runUpdateCheck}>{t.checkUpdates}</Button>
            </div>
        </section>
    );
}

export function MessageMode() {
    const s = settings.use(ABOUT_KEYS);
    const t = useMessages();
    return (<div className={cl("mode-row")}>
                <div><Heading tag="h5">{t.modeTitle}</Heading><Paragraph size="xs">{s.autoTranslate ? t.autoHint : t.manualHint}</Paragraph></div>
                <div className={cl("mode-picker")} role="group" aria-label={t.modeTitle}>
                    <Button size="small" variant="none" aria-pressed={!s.autoTranslate} className={cl("mode", { selected: !s.autoTranslate })} onClick={() => settings.store.autoTranslate = false}>{t.manualMode}</Button>
                    <Button size="small" variant="none" aria-pressed={s.autoTranslate} className={cl("mode", { selected: s.autoTranslate })} onClick={() => settings.store.autoTranslate = true}>{t.automaticMode}</Button>
                </div>
            </div>
    );
}

export function AppearancePanel() {
    const s = settings.use(ABOUT_KEYS);
    const t = useMessages();
    return <section className={cl("panel", "appearance-panel")}>
            <FormSwitch title={advancedText(s.uiLanguage).compact} description={advancedText(s.uiLanguage).compactHint} value={s.compactMode} onChange={value => settings.store.compactMode = value} />
            <div className={cl("theme-section")}>
                <div className={cl("theme-heading")}><Heading tag="h5">{t.themeTitle}</Heading><span>{themeLabel(getTheme(s.colorTheme), s.uiLanguage)}</span></div>
                <Paragraph size="xs">{t.themeDescription}</Paragraph>
                <div className={cl("theme-picker")} role="group" aria-label={t.themeTitle}>
                    {orderedThemes.map(theme => <Button key={theme.id} size="small" variant="none" className={cl("theme-swatch")} data-theme={theme.id} style={{ background: theme.pattern }} title={themeLabel(theme, s.uiLanguage)} aria-label={themeLabel(theme, s.uiLanguage)} aria-pressed={getTheme(s.colorTheme).id === theme.id} onClick={() => settings.store.colorTheme = theme.id}><span aria-hidden="true">{getTheme(s.colorTheme).id === theme.id ? "✓" : ""}</span></Button>)}
                </div>
            </div>
            <CustomBackgroundControls />
    </section>;
}

export function ProtectedWords() {
    const s = settings.use(WORD_KEYS);
    const t = useMessages();
    const [error, setError] = useState<"fileSize" | "listSize" | "fileError">();
    const words = parseWords(s.protectedWords, s.caseSensitive);
    async function importWords() {
        setError(undefined);
        try {
            const file = await chooseFile(".txt,text/plain");
            if (!file) return;
            if (file.size > 24000) return setError("fileSize");
            const merged = parseWords(s.protectedWords + "\n" + await file.text(), s.caseSensitive).join("\n");
            if (merged.length > 12000) return setError("listSize");
            settings.store.protectedWords = merged;
        } catch { setError("fileError"); }
    }
    return (
        <section className={cl("panel")}>
            <div className={cl("section-title")}><Heading tag="h3">{t.protectedTitle}</Heading><span className={cl("count")}>{words.length}</span></div>
            <Paragraph>{t.protectedDescription}</Paragraph>
            <Paragraph size="xs">{unifiedText(s.uiLanguage).globalWords}</Paragraph>
            <TextArea aria-label={t.wordsLabel} placeholder={"np\ngg\nSaruTeki_"} value={s.protectedWords} rows={5} maxLength={12000} onChange={v => settings.store.protectedWords = v} />
            <div className={cl("editor-footer")}><span className={cl("hint")}>{t.limitHint}</span><span className={cl("hint")}>{s.protectedWords.length.toLocaleString(s.uiLanguage)} / 12 000</span></div>
            <div className={cl("word-chips")} aria-label={t.wordsLabel}>
                {words.slice(0, 24).map(word => <span key={word} className={cl("word-chip")}>{word}</span>)}
                {words.length > 24 && <span className={cl("word-chip")}>+{words.length - 24}</span>}
                {!words.length && <span className={cl("hint")}>{t.wordsEmpty}</span>}
            </div>
            <div className={cl("actions")}>
                <Button size="small" variant="secondary" onClick={importWords}>{t.importWords}</Button>
                <Button size="small" variant="secondary" onClick={() => saveFile(new File([words.join("\n")], "SaruLingo-words.txt", { type: "text/plain;charset=utf-8" }))}>{t.exportWords}</Button>
            </div>
            {error && <Paragraph color="text-danger" role="alert">{t[error]}</Paragraph>}
            <div className={cl("options")}>
                <FormSwitch title={t.caseTitle} description={t.caseDescription} value={s.caseSensitive} onChange={v => settings.store.caseSensitive = v} hideBorder />
                <FormSwitch title={t.discordTitle} description={t.discordDescription} value={s.protectDiscord} onChange={v => settings.store.protectDiscord = v} hideBorder />
            </div>
            <IgnoredPassagesPanel />
            <GlossaryPanel />
            <VocabularyPanel />
        </section>
    );
}

export function TranslationPreview() {
    const s = settings.use(WORD_KEYS);
    const t = useMessages();
    const [sample, setSample] = useState("Très bien np");
    const [result, setResult] = useState("");
    const [error, setError] = useState(false);
    const [busy, setBusy] = useState(false);
    const requestId = useRef(0);
    useEffect(() => {
        requestId.current++;
        setResult(""); setError(false); setBusy(false);
        return () => { requestId.current++; };
    }, [sample, s.protectedWords, s.ignoredPassages, s.glossary, s.caseSensitive, s.protectDiscord, s.sentInput, s.sentOutput, s.service, s.deeplApiKey, s.kagiSession]);
    async function preview() {
        const id = ++requestId.current;
        setBusy(true); setError(false); setResult("");
        try {
            const translated = await translate("sent", sample, undefined, { editorProfile: true });
            if (requestId.current === id) setResult(translated.text);
        } catch { if (requestId.current === id) setError(true); }
        finally { if (requestId.current === id) setBusy(false); }
    }
    return (
        <section className={cl("panel")}>
            <Heading tag="h3">{t.previewTitle}</Heading>
            <Paragraph>{t.previewDescription}</Paragraph>
            <TextArea aria-label={t.sampleLabel} value={sample} rows={3} maxLength={4000} onChange={setSample} />
            <div className={cl("preview-grid")}>
                <div className={cl("preview-card")}><span className={cl("eyebrow")}>{t.previewLocal}</span>
                    <div className={cl("preview")}>
                        {splitProtected(sample, { ...s, glossary: glossaryForLanguage(s.glossary, s.sentOutput, getLanguages(), editingGuildId(), s.caseSensitive) }).map((part, index) => part.protected ? <mark className={cl("protected")} key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>)}
                    </div>
                </div>
                <div className={cl("preview-card")}><span className={cl("eyebrow")}>{t.result} · {s.sentOutput.toUpperCase()}</span>
                    <div className={cl("result", { empty: !result })} aria-live="polite" aria-busy={busy}>{busy ? t.translating : result || t.noResult}</div>
                </div>
            </div>
            <div className={cl("actions")}>
                <Button size="small" disabled={busy || !sample.trim()} onClick={preview}>{busy ? t.translating : t.runPreview}</Button>
                {result && <Button size="small" variant="secondary" onClick={() => copyWithToast(result)}>{t.copy}</Button>}
            </div>
            <Paragraph size="xs" className={cl("privacy")}>✓ {t.noSent}</Paragraph>
            {error && <Paragraph color="text-danger" role="alert">{t.translationError}</Paragraph>}
            <Paragraph size="xs">{t.splitHint}</Paragraph>
        </section>
    );
}
