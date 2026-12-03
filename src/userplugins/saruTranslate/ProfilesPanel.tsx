/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { chooseFile, saveFile } from "@utils/web";
import { GuildStore, SearchableSelect, TextInput, useState, useStateFromStores } from "@webpack/common";

import { resetDraftTranslation } from "./DraftTranslateButton";
import { useMessages } from "./i18n";
import { PanelIcon } from "./PanelIcon";
import { exportBackup, MAX_BACKUP_BYTES, parseServerProfiles, readBackup } from "./profiles";
import { editingGuildId, migrateGlossary, migrateProtectedWords, profileSettings } from "./profileSettings";
import { settings } from "./settings";
import { clearTranslationCache } from "./translationCache";
import { unifiedText } from "./unifiedMessages";
import { cl } from "./utils";

const KEYS = ["editingProfile", "serverProfiles", "profileDefaults", "previousBackup", "uiLanguage"] satisfies (keyof typeof settings.def)[];

export function ProfileSelector() {
    const s = profileSettings.use(KEYS);
    const t = useMessages();
    const guilds = useStateFromStores([GuildStore], () => GuildStore.getGuilds());
    const u = unifiedText(s.uiLanguage);
    const id = editingGuildId();
    const profiles = parseServerProfiles(s.serverProfiles);
    return <section className={cl("profile-selector")}>
        <div className={cl("section-title")}><Heading tag="h5"><PanelIcon name="gear" />{u.configure}</Heading><span className={cl("count")}>{id && Object.keys(profiles[id] ?? {}).length ? t.profileCustom : t.profileAutomatic}</span></div>
        <SearchableSelect aria-label={t.profileEditing} value={id ?? "base"} closeOnSelect options={[
            { value: "base", label: t.profileBase },
            ...Object.values(guilds).sort((a, b) => a.name.localeCompare(b.name)).map(guild => ({ value: guild.id, label: guild.name }))
        ]} onChange={value => settings.store.editingProfile = value} />
        <Paragraph size="xs">{u.hint}</Paragraph>
    </section>;
}

export function ProfilesPanel({ onEdit }: { onEdit(): void; }) {
    const s = profileSettings.use(KEYS);
    const t = useMessages();
    const guilds = useStateFromStores([GuildStore], () => GuildStore.getGuilds());
    const [query, setQuery] = useState("");
    const [candidate, setCandidate] = useState<{ name: string; data: Record<string, string | boolean | number>; }>();
    const [status, setStatus] = useState<"done" | "reset" | "error" | "exported" | undefined>();
    const [error, setError] = useState(false);
    const profiles = parseServerProfiles(s.serverProfiles);
    const sorted = Object.values(guilds).filter(guild => guild.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a, b) => a.name.localeCompare(b.name));

    function applyBackup(data: Record<string, string | boolean | number>) {
        const previous = exportBackup(settings.store);
        settings.store.previousBackup = previous;
        for (const [key, value] of Object.entries(data)) Reflect.set(settings.store, key, value);
        migrateProtectedWords();
        migrateGlossary();
        clearTranslationCache();
        resetDraftTranslation();
        setCandidate(undefined); setError(false); setStatus("done");
    }

    return <section className={cl("panel")}>
        <div className={cl("panel-heading")}><span className={cl("panel-symbol")}>◈</span><div><Heading tag="h3">{t.profileTitle}</Heading><Paragraph>{t.profileDescription}</Paragraph></div></div>
        <div className={cl("profile-base")}>
            <div><Heading tag="h5">{t.profileBase}</Heading><Paragraph size="xs">{t.profileEnglishHint}</Paragraph></div>
            <Button size="small" variant="secondary" onClick={() => { settings.store.editingProfile = "base"; onEdit(); }}>{t.profileEdit}</Button>
        </div>
        <TextInput aria-label={t.profileSearch} placeholder={t.profileSearch} value={query} onChange={setQuery} />
        <div className={cl("profiles-grid")}>
            {sorted.map(guild => {
                const custom = Object.keys(profiles[guild.id] ?? {}).length > 0;
                return <div key={guild.id} className={cl("profile-card")}>
                    <div className={cl("section-title")}><Heading tag="h5">{guild.name}</Heading><span className={cl("count")}>{custom ? t.profileCustom : t.profileAutomatic}</span></div>
                    <Paragraph size="xs">{custom ? t.profileCustomHint : t.profileAutomaticHint}</Paragraph>
                    <div className={cl("actions")}>
                        <Button size="small" variant="secondary" onClick={() => { settings.store.editingProfile = guild.id; onEdit(); }}>{t.profileEdit}</Button>
                        {custom && <Button size="small" variant="secondary" onClick={() => {
                            settings.store.previousBackup = exportBackup(settings.store);
                            const next = parseServerProfiles(settings.store.serverProfiles);
                            delete next[guild.id];
                            settings.store.serverProfiles = JSON.stringify(next);
                            clearTranslationCache(); resetDraftTranslation();
                            setError(false); setStatus("reset");
                        }}>{t.profileReset}</Button>}
                    </div>
                </div>;
            })}
        </div>
        <section className={cl("backup-card")}>
            <Heading tag="h3">{t.backupTitle}</Heading><Paragraph>{t.backupDescription}</Paragraph>
            <div className={cl("actions")}>
                <Button size="small" variant="secondary" onClick={() => {
                    try {
                        const raw = exportBackup(settings.store);
                        readBackup(raw);
                        saveFile(new File([raw], `SaruLingo-${new Date().toISOString().slice(0, 10)}.json`, { type: "application/json" }));
                        setError(false); setStatus("exported");
                    } catch { setError(true); setStatus("error"); }
                }}>{t.backupExport}</Button>
                <Button size="small" variant="secondary" onClick={async () => {
                    setCandidate(undefined); setStatus(undefined); setError(false);
                    try {
                        const file = await chooseFile(".json,application/json");
                        if (!file) return;
                        if (file.size > MAX_BACKUP_BYTES) throw Error("Too large");
                        setCandidate({ name: file.name, data: readBackup(await file.text()) });
                    } catch { setError(true); setStatus("error"); }
                }}>{t.backupImport}</Button>
                <Button size="small" variant="secondary" disabled={!s.previousBackup} onClick={() => {
                    try { applyBackup(readBackup(settings.store.previousBackup)); }
                    catch { setError(true); setStatus("error"); }
                }}>{t.backupUndo}</Button>
            </div>
            {candidate && <div className={cl("backup-preview")}>
                <Heading tag="h5">{candidate.name}</Heading>
                <Paragraph>{t.backupPreview}</Paragraph>
                <Paragraph size="xs">{Object.keys(candidate.data).length} {t.backupSettings} · {Object.keys(parseServerProfiles(typeof candidate.data.serverProfiles === "string" ? candidate.data.serverProfiles : "{}")).length} {t.backupProfiles}</Paragraph>
                <div className={cl("actions")}>
                    <Button size="small" onClick={() => { try { applyBackup(candidate.data); } catch { setError(true); setStatus("error"); } }}>{t.backupApply}</Button>
                    <Button size="small" variant="secondary" onClick={() => setCandidate(undefined)}>{t.passageCancel}</Button>
                </div>
            </div>}
        </section>
        {status && <Paragraph size="xs" role={error ? "alert" : "status"}>{{ done: t.backupDone, reset: t.profileResetDone, error: t.backupError, exported: t.backupExported }[status]}</Paragraph>}
    </section>;
}
