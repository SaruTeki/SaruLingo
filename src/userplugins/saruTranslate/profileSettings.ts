/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ChannelStore, SelectedChannelStore, showToast, useMemo, useStateFromStores } from "@webpack/common";

import { getMessages } from "./messages";
import { glossaryScope, parseGlossary, validGlossarySize } from "./glossary";
import { exportBackup, isProfileKey, parseProfileDefaults, parseServerProfiles, ProfileValues, resolveProfile, ServerProfiles } from "./profiles";
import { parseWords } from "./protection";
import { settings } from "./settings";

let previousDefaults = "";
let previousProfiles = "";
let defaults: ProfileValues = {};
let profiles: ServerProfiles = {};
const hydrated = new WeakSet<object>();

function profileData() {
    const raw = settings.store;
    if (!hydrated.has(raw)) {
        for (const key of Object.keys(settings.def)) Reflect.get(raw, key);
        hydrated.add(raw);
    }
    if (raw.profileDefaults !== previousDefaults) { previousDefaults = raw.profileDefaults; defaults = parseProfileDefaults(previousDefaults); }
    if (raw.serverProfiles !== previousProfiles) { previousProfiles = raw.serverProfiles; profiles = parseServerProfiles(previousProfiles); }
    return { defaults, profiles };
}

export function channelGuildId(channelId?: string) {
    const id = channelId ?? SelectedChannelStore.getChannelId();
    return id ? ChannelStore.getChannel(id)?.guild_id : undefined;
}

export function editingGuildId() {
    const { editingProfile } = settings.store;
    return editingProfile === "current" ? channelGuildId() : editingProfile === "base" ? undefined : editingProfile;
}

export function getScopedSettings(channelId?: string) {
    const data = profileData();
    const id = channelGuildId(channelId);
    const resolved = resolveProfile(settings.store, data.defaults, data.profiles, id);
    const legacy = id ? data.profiles[id]?.glossary : undefined;
    if (typeof legacy === "string" || typeof data.defaults.glossary === "string") resolved.glossary = typeof legacy === "string" ? legacy : String(data.defaults.glossary);
    return resolved;
}

export function getEditorSettings() {
    const data = profileData();
    return resolveProfile(settings.store, data.defaults, data.profiles, editingGuildId());
}

export function profileStoreForGuild(guildId?: string) {
    return new Proxy(settings.store, {
        get: (target, key) => isProfileKey(key) ? Reflect.get(resolveProfile(target, profileData().defaults, profileData().profiles, guildId), key) : Reflect.get(target, key),
        set(target, key, value: unknown) {
            if (!isProfileKey(key)) return Reflect.set(target, key, value);
            const data = profileData();
            const id = guildId;
            const next = id ? { ...data.profiles, [id]: { ...data.profiles[id], [key]: value } } : { ...data.defaults, [key]: value };
            const encoded = JSON.stringify(next);
            if (encoded.length > 2 * 1024 * 1024 || (id && Object.keys(next).length > 500)) { showToast({ text: getMessages(settings.store.uiLanguage).profileStorageFull, variant: "critical" }); return true; }
            if (id) target.serverProfiles = encoded;
            else target.profileDefaults = encoded;
            return true;
        }
    });
}

export const profileSettings = {
    get def() { return settings.def; },
    get store() { return profileStoreForGuild(editingGuildId()); },
    use(keys: (keyof typeof settings.store)[]) {
        const filter = useMemo(() => [...keys, "serverProfiles", "profileDefaults", "editingProfile"] satisfies (keyof typeof settings.store)[], [keys.join("|")]);
        settings.use(filter);
        useStateFromStores([SelectedChannelStore, ChannelStore], () => channelGuildId());
        return getEditorSettings();
    }
};

export function useScopedSettings(keys: (keyof typeof settings.store)[], channelId?: string) {
    const filter = useMemo(() => [...keys, "serverProfiles", "profileDefaults"] satisfies (keyof typeof settings.store)[], [keys.join("|")]);
    settings.use(filter);
    useStateFromStores([SelectedChannelStore, ChannelStore], () => channelGuildId(channelId), [channelId]);
    return getScopedSettings(channelId);
}

export function setServerSetting(key: PropertyKey, value: string | boolean | number) {
    if (!isProfileKey(key)) return;
    Reflect.set(profileStoreForGuild(channelGuildId()), key, value);
}

export function migrateProtectedWords() {
    const raw = settings.store;
    const base = parseProfileDefaults(raw.profileDefaults);
    const servers = parseServerProfiles(raw.serverProfiles);
    const inherited = [base, ...Object.values(servers)].filter(profile => typeof profile.protectedWords === "string");
    if (!inherited.length) return;
    raw.protectedWords = parseWords([raw.protectedWords, ...inherited.map(profile => profile.protectedWords)].join("\n"), true).join("\n");
    for (const profile of inherited) delete profile.protectedWords;
    raw.profileDefaults = JSON.stringify(base);
    raw.serverProfiles = JSON.stringify(servers);
}

export function migrateGlossary() {
    const raw = settings.store;
    const base = parseProfileDefaults(raw.profileDefaults);
    const servers = parseServerProfiles(raw.serverProfiles);
    if (typeof base.glossary !== "string" && !Object.values(servers).some(profile => typeof profile.glossary === "string")) return true;
    const entries = parseGlossary(raw.glossary);
    for (const entry of parseGlossary(typeof base.glossary === "string" ? base.glossary : "[]")) {
        const index = entries.findIndex(item => item.source === entry.source && item.language === entry.language && glossaryScope(item) === glossaryScope(entry));
        if (index >= 0) entries[index] = entry; else entries.push(entry);
    }
    for (const [id, profile] of Object.entries(servers)) {
        for (const entry of parseGlossary(typeof profile.glossary === "string" ? profile.glossary : "[]")) {
            const existing = entries.find(item => item.servers && item.source === entry.source && item.replacement === entry.replacement && item.language === entry.language);
            if (existing) existing.servers = [...new Set([...existing.servers ?? [], id])];
            else entries.push({ ...entry, servers: [id] });
        }
    }
    if (!validGlossarySize(entries)) return false;
    raw.previousBackup = exportBackup(raw);
    raw.glossary = JSON.stringify(entries);
    delete base.glossary;
    for (const profile of Object.values(servers)) delete profile.glossary;
    raw.profileDefaults = JSON.stringify(base);
    raw.serverProfiles = JSON.stringify(servers);
    return true;
}
