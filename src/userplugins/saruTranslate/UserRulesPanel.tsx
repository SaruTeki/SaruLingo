/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Modal, openModal, RelationshipStore, SearchableSelect, showToast, TextInput, UserStore, useState, useStateFromStores } from "@webpack/common";

import { languageLabel } from "./messages";
import { peopleText } from "./peopleMessages";
import { settings } from "./settings";
import { themeStyle } from "./themes";
import { parseUserRules, UserRule } from "./userRules";
import { cl, getLanguages } from "./utils";

const keys = ["userRules", "service", "uiLanguage", "colorTheme"] satisfies (keyof typeof settings.def)[];

export function updateUserRule(id: string, patch?: UserRule) {
    if (!/^\d{1,22}$/.test(id)) return;
    const rules = parseUserRules(settings.store.userRules);
    if (patch) rules[id] = Object.fromEntries(Object.entries({ ...rules[id], ...patch }).filter(([, value]) => value !== undefined));
    else delete rules[id];
    const raw = JSON.stringify(rules);
    if (raw.length > 500000 || Object.keys(rules).length > 500) { showToast({ text: peopleText(settings.store.uiLanguage).limit, variant: "critical" }); return; }
    settings.store.userRules = raw;
}

export function UserRuleEditor({ id }: { id: string; }) {
    const s = settings.use(keys);
    const t = peopleText(s.uiLanguage);
    const rule = parseUserRules(s.userRules)[id] ?? {};
    const options = [{ value: "default", label: t.fallback }, ...Object.entries(getLanguages()).filter(([code]) => code && code !== "auto").map(([value, name]) => ({ value, label: languageLabel(value, name, s.uiLanguage) }))];
    const name = UserStore.getUser(id)?.username ?? id;
    return <section className={cl("dashboard", "panel", "person-rule")} lang={s.uiLanguage} style={themeStyle(s.colorTheme)}>
        <div className={cl("person-heading")}><span className={cl("person-avatar")} aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span><div><Heading tag="h3">{name}</Heading><Paragraph size="xs">SaruLingo</Paragraph></div></div><Paragraph size="xs">{t.description}</Paragraph>
        <FormSwitch title={t.ignore} description={t.ignoreHint} value={rule.ignored ?? false} onChange={ignored => updateUserRule(id, { ignored })} />
        <div className={cl("language-grid")}>
            {([ ["receivedOutput", t.received], ["sentOutput", t.sent] ] as const).map(([key, label]) => <label key={key}>{label}<SearchableSelect aria-label={label} options={options} value={rule[key] ?? "default"} onChange={value => updateUserRule(id, { [key]: value === "default" ? undefined : value })} /> </label>)}
        </div>
        <Button size="small" variant="secondary" onClick={() => updateUserRule(id)}>{t.remove}</Button>
    </section>;
}

export function openUserRules(id: string) {
    openModal(props => <Modal {...props} title={peopleText(settings.store.uiLanguage).context} size="md"><UserRuleEditor id={id} /></Modal>);
}

export function UserRulesPanel() {
    const s = settings.use(keys);
    const t = peopleText(s.uiLanguage);
    const [selected, setSelected] = useState("");
    const [query, setQuery] = useState("");
    const friends = useStateFromStores([RelationshipStore, UserStore], () => RelationshipStore.getFriendIDs().map(id => ({ value: id, label: UserStore.getUser(id)?.username ?? id })).sort((a, b) => a.label.localeCompare(b.label)));
    const rules = parseUserRules(s.userRules);
    const entries = Object.keys(rules).filter(id => `${UserStore.getUser(id)?.username ?? ""} ${id}`.toLowerCase().includes(query.toLowerCase()));
    return <details className={cl("people-rules")}>
        <summary>{t.title} · {Object.keys(rules).length}</summary><Paragraph size="xs">{t.description}</Paragraph>
        <div className={cl("people-add")}><SearchableSelect aria-label={t.friend} placeholder={t.friend} options={friends} value={selected} onChange={setSelected} /><Button size="small" disabled={!selected} onClick={() => openUserRules(selected)}>{t.configure}</Button></div>
        <TextInput aria-label={t.search} placeholder={t.search} value={query} onChange={setQuery} />
        {entries.map(id => { const name = UserStore.getUser(id)?.username ?? id; return <div key={id} className={cl("person-row")}><span className={cl("person-avatar")} aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span><div className={cl("person-info")}><strong>{name}</strong><small>{rules[id].ignored ? t.ignore : [rules[id].receivedOutput, rules[id].sentOutput].filter((code): code is string => typeof code === "string").map(code => languageLabel(code, code, s.uiLanguage)).join(" · ") || t.fallback}</small></div><Button size="small" onClick={() => openUserRules(id)}>{t.configure}</Button><Button size="small" variant="secondary" onClick={() => updateUserRule(id)}>{t.remove}</Button></div>; })}
        {!entries.length && <Paragraph size="xs">{t.empty}</Paragraph>}
    </details>;
}
