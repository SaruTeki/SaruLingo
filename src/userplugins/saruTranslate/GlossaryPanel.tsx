/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { GuildStore, SearchableSelect, TextInput, useState, useStateFromStores } from "@webpack/common";

import { GlossaryEntry, MAX_GLOSSARY_RULES, parseGlossary, putGlossary } from "./glossary";
import { glossaryText } from "./glossaryMessages";
import { GlossaryScope } from "./GlossaryScope";
import { useMessages } from "./i18n";
import { languageLabel } from "./messages";
import { profileSettings as settings } from "./profileSettings";
import { settings as globalSettings } from "./settings";
import { resolveQuickLanguage } from "./quickLanguages";
import { clearTranslationCache } from "./translationCache";
import { cl, getLanguages } from "./utils";

const KEYS = ["glossary", "translationCache", "service", "uiLanguage"] satisfies (keyof typeof settings.def)[];

export function GlossaryPanel() {
    const s = settings.use(KEYS);
    const t = useMessages();
    const [source, setSource] = useState("");
    const [replacement, setReplacement] = useState("");
    const [language, setLanguage] = useState("en");
    const [cleared, setCleared] = useState(false);
    const [servers, setServers] = useState<string[]>();
    const [editing, setEditing] = useState<GlossaryEntry>();
    const [error, setError] = useState(false);
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(50);
    const u = glossaryText(s.uiLanguage);
    const guilds = useStateFromStores([GuildStore], () => GuildStore.getGuilds());
    const glossary = parseGlossary(s.glossary);
    const languages = getLanguages();
    const target = resolveQuickLanguage(language, languages);
    return <section className={cl("ignored-passages", "glossary-panel")}>
        <div className={cl("section-title")}><Heading tag="h3">{t.glossaryTitle}</Heading><span className={cl("count")}>{glossary.length} / {MAX_GLOSSARY_RULES}</span></div>
        <Paragraph>{u.hint}</Paragraph><Paragraph size="xs">{u.specificHint}</Paragraph>
        <Paragraph>{t.glossaryDescription}</Paragraph>
        <div className={cl("glossary-editor")}>
            <label>{t.glossarySource}<TextInput aria-label={t.glossarySource} value={source} maxLength={200} onChange={setSource} /></label>
            <label>{t.glossaryReplacement}<TextInput aria-label={t.glossaryReplacement} value={replacement} maxLength={200} onChange={setReplacement} /></label>
            <label>{t.glossaryLanguage}<SearchableSelect aria-label={t.glossaryLanguage} options={Object.entries(languages).filter(([code]) => code && code !== "auto").map(([value, label]) => ({ value, label: languageLabel(value, label, s.uiLanguage) }))} value={target} onChange={setLanguage} /></label>
        </div>
        <GlossaryScope value={servers} onChange={setServers} />
        <div className={cl("actions")}><Button size="small" variant="secondary" disabled={!source.trim() || !replacement.trim() || !Object.hasOwn(languages, target) || !!servers && !servers.length} onClick={() => {
            try {
                globalSettings.store.glossary = JSON.stringify(putGlossary(parseGlossary(globalSettings.store.glossary), { source: source.trim(), replacement: replacement.trim(), language: target, ...(servers ? { servers: [...servers].sort() } : {}) }, editing, s.caseSensitive));
                setSource(""); setReplacement(""); setServers(undefined); setEditing(undefined); setError(false);
            } catch { setError(true); }
        }}>{t.glossaryAdd}</Button>{editing && <Button size="small" variant="secondary" onClick={() => { setEditing(undefined); setSource(""); setReplacement(""); setServers(undefined); }}>{u.cancel}</Button>}</div>
        {error && <Paragraph role="alert" color="text-danger">{u.limit}</Paragraph>}
        {(s.profileDefaults.includes('"glossary"') || s.serverProfiles.includes('"glossary"')) && <Paragraph role="alert">{u.migration}</Paragraph>}
        <div className={cl("ignored-passages-list")}>
            <TextInput aria-label={t.glossaryTitle} placeholder={t.glossarySource} value={query} onChange={value => { setQuery(value); setLimit(50); }} />
            {glossary.filter(entry => `${entry.source} ${entry.replacement}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).slice(0, limit).map(entry => <div className={cl("glossary-rule")} key={JSON.stringify(entry)}>
                <span><strong>{entry.source}</strong> → {entry.replacement} <small>{entry.language.toUpperCase()}</small><span className={cl("glossary-scope-label")}>{entry.servers ? entry.servers.map(id => id === "dm" ? u.dm : guilds[id]?.name ?? `${u.server} · ${id}`).join(" · ") : u.everywhere}</span></span>
                <div className={cl("actions")}><Button size="small" variant="secondary" aria-label={`${u.edit} ${entry.source}`} onClick={() => { setEditing(entry); setSource(entry.source); setReplacement(entry.replacement); setLanguage(entry.language); setServers(entry.servers); }}>{u.edit}</Button><Button size="small" variant="secondary" aria-label={`${t.passageRemove} ${entry.source}`} onClick={() => globalSettings.store.glossary = JSON.stringify(parseGlossary(globalSettings.store.glossary).filter(item => JSON.stringify(item) !== JSON.stringify(entry)))}>{t.passageRemove}</Button></div>
            </div>)}
            {glossary.filter(entry => `${entry.source} ${entry.replacement}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).length > limit && <Button size="small" variant="secondary" onClick={() => setLimit(limit + 50)}>+50</Button>}
        </div>
        <section className={cl("ignored-passages")}>
            <Heading tag="h3">{t.cacheTitle}</Heading>
            <FormSwitch title={t.cacheEnabled} description={t.cacheDescription} value={s.translationCache} onChange={value => { settings.store.translationCache = value; clearTranslationCache(); setCleared(false); }} hideBorder />
            <Button size="small" variant="secondary" onClick={() => { clearTranslationCache(); setCleared(true); }}>{t.cacheClear}</Button>
            {cleared && <Paragraph size="xs" role="status">{t.cacheCleared}</Paragraph>}
        </section>
    </section>;
}
