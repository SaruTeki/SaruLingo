/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { GuildStore, TextInput, useState, useStateFromStores } from "@webpack/common";

import { glossaryText } from "./glossaryMessages";
import { settings } from "./settings";
import { cl } from "./utils";

export function GlossaryScope({ value, onChange }: { value?: string[]; onChange(value: string[] | undefined): void; }) {
    const t = glossaryText(settings.use(["uiLanguage"]).uiLanguage);
    const guilds = useStateFromStores([GuildStore], () => GuildStore.getGuilds());
    const [query, setQuery] = useState("");
    const choices = [{ id: "dm", name: t.dm }, ...Object.values(guilds).sort((a, b) => a.name.localeCompare(b.name)), ...(value ?? []).filter(id => id !== "dm" && !guilds[id]).map(id => ({ id, name: `${t.server} · ${id}` }))].filter(guild => guild.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
    return <div className={cl("glossary-scope")}>
        <div className={cl("section-title")}><strong>{t.scope}</strong><div className={cl("actions")}>
            <Button size="small" variant="secondary" aria-pressed={!value} onClick={() => onChange(undefined)}>{t.everywhere}</Button>
            <Button size="small" variant="secondary" aria-pressed={!!value} onClick={() => onChange(value ?? [])}>{t.selected}{value ? ` · ${value.length}` : ""}</Button>
        </div></div>
        {value && <><TextInput aria-label={t.search} placeholder={t.search} value={query} onChange={setQuery} />
            <div className={cl("glossary-servers")} role="group" aria-label={t.selected}>
                {choices.map(guild => <Button key={guild.id} size="small" variant="secondary" aria-pressed={value.includes(guild.id)} onClick={() => onChange(value.includes(guild.id) ? value.filter(id => id !== guild.id) : [...value, guild.id])}><span aria-hidden="true">{value.includes(guild.id) ? "✓" : "+"}</span> {guild.name}</Button>)}
            </div>{!value.length && <span className={cl("hint")}>{t.empty}</span>}</>}
    </div>;
}
