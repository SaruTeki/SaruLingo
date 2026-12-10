/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { SearchableSelect } from "@webpack/common";

import { useMessages } from "./i18n";
import { languageLabel } from "./messages";
import { profileSettings as settings } from "./profileSettings";
import { QUICK_COUNTS, QUICK_LANGUAGE_KEYS, quickLanguageLabel, resolveQuickLanguage } from "./quickLanguages";
import { getTheme, orderedThemes, themeLabel, themeStyle } from "./themes";
import { cl, getLanguages } from "./utils";

const QUICK_KEYS = ["quickButtonCount", ...QUICK_LANGUAGE_KEYS, "service", "uiLanguage", "sentOutput", "colorTheme", "themeQuickButtons", "quickButtonTheme"] satisfies (keyof typeof settings.def)[];

export function QuickButtonsPanel() {
    const s = settings.use(QUICK_KEYS);
    const quickTheme = !s.quickButtonTheme || s.quickButtonTheme === "plugin" ? s.colorTheme : s.quickButtonTheme;
    const count = s.quickButtonCount ?? 3;
    const t = useMessages();
    const languages = getLanguages();
    const options = Object.entries(languages)
        .filter(([code]) => code !== "auto" && code !== "")
        .map(([value, name]) => ({ value, label: languageLabel(value, name, s.uiLanguage) }));
    return <section className={cl("panel", "quick-panel")}>
        <div className={cl("panel-heading")}>
            <span className={cl("panel-symbol")} aria-hidden="true">▦</span>
            <div><Heading tag="h3">{t.quickTitle}</Heading><Paragraph>{t.quickDescription}</Paragraph></div>
        </div>
        <div className={cl("quick-count-card")}>
            <div><Heading tag="h5">{t.quickCount}</Heading><Paragraph size="xs">{t.quickKeepLanguages}</Paragraph></div>
            <div className={cl("quick-count-picker")} role="group" aria-label={t.quickCount}>
                {QUICK_COUNTS.map(value => <Button key={value} variant="none" size="small" className={cl("quick-count", { selected: count === value })} aria-label={`${t.quickCount}: ${value}`} aria-pressed={count === value} onClick={() => settings.store.quickButtonCount = value}>{value}</Button>)}
            </div>
        </div>
        <FormSwitch title={t.quickThemeTitle} description={s.themeQuickButtons ? t.quickThemeOn : t.quickThemeOff} value={s.themeQuickButtons ?? false} onChange={value => settings.store.themeQuickButtons = value} />
        {s.themeQuickButtons && <div className={cl("quick-count-card")}><Heading tag="h5">{t.quickThemeChoice}</Heading><SearchableSelect aria-label={t.quickThemeChoice} options={[{ value: "plugin", label: t.quickThemeFollow }, ...orderedThemes.map(theme => ({ value: theme.id, label: themeLabel(theme, s.uiLanguage) }))]} value={s.quickButtonTheme ?? "plugin"} onChange={value => settings.store.quickButtonTheme = value} /></div>}
        <div className={cl("quick-preview")}>
            <span className={cl("eyebrow")}>{t.quickPreview}</span>
            <div className={cl("quick-preview-composer")}>
                <span className={cl("quick-preview-placeholder")}>{t.quickPreviewPlaceholder}</span>
                <div className={cl("quick-preview-tools")}>
                    {count > 0 && <div className={cl("quick-languages")} data-themed={s.themeQuickButtons ? "true" : "false"} data-saru-theme={s.themeQuickButtons ? getTheme(quickTheme).id : undefined} style={s.themeQuickButtons ? themeStyle(quickTheme) : undefined}>
                        {QUICK_LANGUAGE_KEYS.slice(0, count).map(key => <span key={key} className={cl("quick-preview-chip")}>{quickLanguageLabel(s[key]) || "—"}</span>)}
                    </div>}
                    <span aria-hidden="true">⚙</span>
                </div>
            </div>
        </div>
        {count === 0
            ? <div className={cl("quick-empty")}><span aria-hidden="true">◇</span><Heading tag="h4">{t.quickHidden}</Heading><Paragraph>{t.quickHiddenHint}</Paragraph></div>
            : <div className={cl("quick-grid")}>
                {QUICK_LANGUAGE_KEYS.slice(0, count).map((key, index) => {
                    const code = resolveQuickLanguage(s[key], languages, s.sentOutput);
                    const available = Object.hasOwn(languages, code) && code !== "auto" && code !== "";
                    const label = `${t.quickButton} ${index + 1}`;
                    return <div key={key} className={cl("quick-slot")}>
                        <div className={cl("quick-slot-top")}><span className={cl("quick-slot-number")}>0{index + 1}</span><div className={cl("quick-slot-actions")}>
                            {([-1, 1] as const).map(offset => <Button key={offset} variant="none" size="iconOnly" className={cl("quick-move")} aria-label={`${offset === -1 ? t.quickMoveLeft : t.quickMoveRight} · ${label}`} disabled={index + offset < 0 || index + offset >= count} onClick={() => {
                                const otherKey = QUICK_LANGUAGE_KEYS[index + offset];
                                const current = settings.store[key];
                                const other = settings.store[otherKey];
                                settings.store[key] = other;
                                settings.store[otherKey] = current;
                            }}>{offset === -1 ? "←" : "→"}</Button>)}
                        </div></div>
                        <Heading tag="h5">{label}</Heading>
                        <SearchableSelect aria-label={label} value={available ? code : undefined} options={options} placeholder={t.chooseLanguage} maxVisibleItems={6} closeOnSelect onChange={value => settings.store[key] = value} />
                        {!available && <Paragraph className={cl("quick-warning")} size="xs" role="status">{t.quickUnavailable}</Paragraph>}
                    </div>;
                })}
            </div>}
        <Paragraph className={cl("quick-footnote")} size="xs">{t.quickServiceHint}</Paragraph>
    </section>;
}
