/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button, TextButton } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { ChannelStore, GuildChannelStore, GuildStore, MessageStore, SearchableSelect, SelectedChannelStore, TextInput, useEffect, useRef, UserStore, useState, useStateFromStores } from "@webpack/common";

import { advancedText } from "./advancedMessages";
import { BatchChannelRules } from "./BatchChannelRules";
import { inferChannelLanguage } from "./channelLanguage";
import { ChannelRule, parseChannelRules, resolveChannelRule } from "./channelRules";
import { useMessages } from "./i18n";
import { languageLabel } from "./messages";
import { PanelIcon } from "./PanelIcon";
import { peopleText } from "./peopleMessages";
import { editingGuildId, profileSettings as settings } from "./profileSettings";
import { splitProtected } from "./protection";
import { resolveQuickLanguage } from "./quickLanguages";
import { unifiedText } from "./unifiedMessages";
import { UserRulesPanel } from "./UserRulesPanel";
import { cl, detectTextLanguage, getLanguages, getMessageContent } from "./utils";

const CHANNEL_KEYS = ["channelRules", "service", "uiLanguage", "sentOutput"] satisfies (keyof typeof settings.def)[];

export function ChannelRulesPanel() {
    const s = settings.use(CHANNEL_KEYS);
    const t = useMessages();
    const people = peopleText(s.uiLanguage);
    const u = unifiedText(s.uiLanguage);
    const a = advancedText(s.uiLanguage);
    const [selecting, setSelecting] = useState(false);
    const [selected, setSelected] = useState<string[]>([]);
    const [expanded, setExpanded] = useState<string>();
    const [openGroups, setOpenGroups] = useState<string[]>([]);
    const guilds = useStateFromStores([GuildStore], () => GuildStore.getGuilds());
    const currentId = useStateFromStores([SelectedChannelStore], () => SelectedChannelStore.getChannelId());
    const requestId = useRef(0);
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState("");
    useEffect(() => () => { requestId.current++; }, []);
    const rules = parseChannelRules(s.channelRules);
    const guildId = editingGuildId();
    const belongs = (id: string) => {
        const channel = ChannelStore.getChannel(id);
        if (channel) return (channel.guild_id || undefined) === guildId;
        const scope = rules[id]?.guildId;
        return scope === undefined ? !guildId && Object.hasOwn(rules, id) : (scope ?? undefined) === guildId;
    };
    const visibleRules = Object.entries(rules).filter(([id]) => belongs(id));
    const catalog = useStateFromStores([GuildChannelStore, ChannelStore], () => {
        if (!guildId) return ChannelStore.getSortedPrivateChannels().filter(channel => [1, 3].includes(channel.type));
        const groups = GuildChannelStore.getChannels(guildId);
        return [...new Map([...Object.values(groups).flat().map(entry => entry.channel), ...ChannelStore.getAllThreadsForGuild(guildId)].filter(channel => channel && channel.guild_id === guildId && [0, 5, 10, 11, 12, 15, 16].includes(channel.type)).map(channel => [channel.id, channel])).values()];
    }, [guildId]);
    const channelName = (channel: typeof catalog[number]) => channel.name || channel.recipients?.map(id => UserStore.getUser(id)?.username ?? id).join(", ") || channel.id;
    const ruleName = (id: string) => { const channel = ChannelStore.getChannel(id); return channel ? channelName(channel) : t.channelLabel; };
    const isThread = (id: string) => [10, 11, 12].includes(ChannelStore.getChannel(id)?.type);
    const ids = [...new Set([...catalog.map(channel => channel.id), ...visibleRules.map(([id]) => id), ...catalog.filter(channel => [10, 11, 12].includes(channel.type) && channel.parent_id).map(channel => channel.parent_id)])];
    const children = (id: string) => ids.filter(child => isThread(child) && ChannelStore.getChannel(child)?.parent_id === id);
    const isGroup = (id: string) => [15, 16].includes(ChannelStore.getChannel(id)?.type) || children(id).length > 0;
    const ordered = ids.filter(id => !ids.includes(ChannelStore.getChannel(id)?.parent_id)).flatMap(id => [id, ...ids.filter(child => ChannelStore.getChannel(child)?.parent_id === id)]);
    const search = query.trim().toLocaleLowerCase();
    const found = ids.filter(id => `${ruleName(id)} ${id} ${ChannelStore.getChannel(id)?.parent_id ? ruleName(ChannelStore.getChannel(id).parent_id) : ""}`.toLocaleLowerCase().includes(search));
    const matches = ordered.filter(id => found.includes(id) || found.some(child => ChannelStore.getChannel(child)?.parent_id === id));
    const canAdd = !!currentId && belongs(currentId);
    const languages = getLanguages();
    const options = [{ value: "default", label: t.channelDefault }, ...Object.entries(languages)
        .filter(([code]) => code !== "auto" && code !== "")
        .map(([value, name]) => ({ value, label: languageLabel(value, name, s.uiLanguage) }))];

    function updateRule(id: string, patch: ChannelRule) {
        if (Object.hasOwn(patch, "sentOutput")) { requestId.current++; setBusy(false); setStatus(""); }
        const next = parseChannelRules(settings.store.channelRules);
        const channel = ChannelStore.getChannel(id);
        next[id] = { ...next[id], ...patch, ...(channel ? { guildId: channel.guild_id ?? null } : {}) };
        settings.store.channelRules = JSON.stringify(next);
    }

    async function addChannel(id: string) {
        if (!belongs(id) || Object.hasOwn(parseChannelRules(settings.store.channelRules), id) || busy) return;
        const token = ++requestId.current;
        const { service } = s;
        updateRule(id, {});
        setBusy(true); setStatus(t.channelDetecting);
        const preferences = settings.store;
        const samples = (MessageStore.getMessages(id)?._array ?? []).slice(-30).reverse()
            .filter(message => !message.author?.bot && !message.webhookId && message.author?.id !== UserStore.getCurrentUser()?.id)
            .map(message => splitProtected(getMessageContent(message), { protectedWords: preferences.protectedWords, ignoredPassages: preferences.ignoredPassages, caseSensitive: preferences.caseSensitive, protectDiscord: true }).filter(part => !part.protected).map(part => part.text).join(" "));
        const valid = () => token === requestId.current && service === settings.store.service && Object.hasOwn(parseChannelRules(settings.store.channelRules), id);
        try {
            const result = await inferChannelLanguage(ChannelStore.getChannel(id)?.name ?? "", samples, languages, text => valid() ? detectTextLanguage(text, id) : Promise.resolve(undefined));
            if (!valid()) { if (token === requestId.current) setStatus(t.channelDetectionUnknown); return; }
            if (result) {
                updateRule(id, { sentOutput: result.code });
                setStatus(`${result.from === "name" ? t.channelDetectedName : t.channelDetectedMessages} ${languageLabel(result.code, languages[result.code], settings.store.uiLanguage)}. ${t.channelCanEdit}`);
            } else setStatus(t.channelDetectionUnknown);
        } catch {
            if (valid()) setStatus(t.channelDetectionError);
        } finally {
            if (token === requestId.current) setBusy(false);
        }
    }

    function removeRule(id: string) {
        requestId.current++; setBusy(false); setStatus("");
        const next = parseChannelRules(settings.store.channelRules); delete next[id]; settings.store.channelRules = JSON.stringify(next);
    }
    return <section className={cl("panel", "unified-channels")}>
        <div className={cl("channel-page-heading")}><div><Heading tag="h3"><PanelIcon name="channels" />{guildId ? u.channels + " " + (guilds[guildId]?.name ?? guildId) : people.privateChannels}</Heading><Paragraph>{u.description}</Paragraph></div><span className={cl("channel-default")}><PanelIcon name="globe" />{u.defaultTarget} {languageLabel(s.sentOutput, languages[s.sentOutput] ?? s.sentOutput, s.uiLanguage)}</span></div>
        <TextInput aria-label={t.channelSearch} placeholder={t.channelSearch} value={query} onChange={setQuery} />
        <div className={cl("actions", "batch-actions")}><Button variant="secondary" size="small" onClick={() => { setSelecting(!selecting); setSelected([]); }}>{selecting ? a.exit : a.bulk}</Button>{selecting && <><Button variant="secondary" size="small" onClick={() => setSelected(matches.filter(id => !isThread(id) || !!search || openGroups.includes(ChannelStore.getChannel(id)?.parent_id)))}>{a.selectAll}</Button><Button variant="secondary" size="small" onClick={() => setSelected([])}>{a.clear}</Button></>}</div>
        {selecting && <BatchChannelRules ids={selected} clear={() => setSelected([])} />}
        <div className={cl("channel-list")}>
            {matches.map(id => { const rule = resolveChannelRule(s.channelRules, id, ChannelStore.getChannel(id)?.parent_id); const ownRule = rules[id]; const open = expanded === id; const origin = (key: "receivedOutput" | "sentOutput" | "ignored") => ownRule?.[key] !== undefined ? a.custom : rules[ChannelStore.getChannel(id)?.parent_id]?.[key] !== undefined ? a.inherited + " " + ruleName(ChannelStore.getChannel(id).parent_id) : a.server; return <div key={id} hidden={!search && isThread(id) && ids.includes(ChannelStore.getChannel(id)?.parent_id) && !openGroups.includes(ChannelStore.getChannel(id).parent_id)} data-channel-id={id} data-thread={isThread(id)} data-forum={ [15, 16].includes(ChannelStore.getChannel(id)?.type) } data-forum-child={!!ChannelStore.getChannel(id)?.parent_id && [15, 16].includes(ChannelStore.getChannel(ChannelStore.getChannel(id).parent_id)?.type)} className={cl("channel-tile", { expanded: open })}>
                <div className={cl("channel-tile-top")}>{selecting && <input type="checkbox" aria-label={a.select + ": " + ruleName(id)} checked={selected.includes(id)} onChange={event => { const { checked } = event.currentTarget; setSelected(previous => checked ? [...previous, id] : previous.filter(value => value !== id)); }} />}{isGroup(id) && <Button variant="none" size="iconOnly" className={cl("forum-toggle")} aria-label={t.tabChannels + ": " + ruleName(id)} aria-expanded={openGroups.includes(id) || !!search} onClick={() => setOpenGroups(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id])}><PanelIcon name="up" /></Button>}<span className={cl("channel-hash")} aria-hidden="true">{[15, 16].includes(ChannelStore.getChannel(id)?.type) ? <PanelIcon name="quick" /> : isThread(id) ? <PanelIcon name="thread" /> : "#"}</span><div><Heading tag="h4">{ruleName(id)}{isGroup(id) && <span className={cl("forum-count")} aria-label={t.tabChannels}>{children(id).length}</span>}</Heading><Paragraph size="xs"><span className={cl("rule-origin")}>{["receivedOutput", "sentOutput", "ignored"].some(key => ownRule && Reflect.get(ownRule, key) !== undefined) ? a.custom : ["receivedOutput", "sentOutput", "ignored"].some(key => Reflect.get(rules[ChannelStore.getChannel(id)?.parent_id] ?? {}, key) !== undefined) ? a.inherited + " " + ruleName(ChannelStore.getChannel(id).parent_id) : a.server}</span>{" · "}{rule?.ignored ? u.ignored : rule?.sentOutput || rule?.receivedOutput ? [rule.receivedOutput ? u.received + " " + languageLabel(rule.receivedOutput, rule.receivedOutput, s.uiLanguage) : "", rule.sentOutput ? u.sent + " " + languageLabel(rule.sentOutput, rule.sentOutput, s.uiLanguage) : ""].filter(Boolean).join(" · ") : u.inherited}</Paragraph></div><Button variant="secondary" size="iconOnly" aria-label={u.open + ": " + ruleName(id)} aria-expanded={open} onClick={() => setExpanded(open ? undefined : id)}><PanelIcon name={open ? "up" : "gear"} /></Button></div>
                {open && <div className={cl("channel-tile-settings")}>
                    <FormSwitch title={t.channelIgnore} description={t.channelIgnoreHint + " · " + origin("ignored")} value={rule?.ignored === true} onChange={ignored => updateRule(id, { ignored })} hideBorder />
                    <div className={cl("language-grid")}>
                        {(["receivedOutput", "sentOutput"] as const).map(key => <div key={key}><Heading tag="h5">{key === "receivedOutput" ? t.received : t.sent}</Heading><Paragraph size="xs">{origin(key)}</Paragraph><SearchableSelect aria-label={id + ": " + (key === "receivedOutput" ? t.received : t.sent)} options={options.map(option => option.value === "default" && ChannelStore.getChannel(id)?.parent_id && [15, 16].includes(ChannelStore.getChannel(ChannelStore.getChannel(id).parent_id)?.type) ? { ...option, label: option.label + " · " + ruleName(ChannelStore.getChannel(id).parent_id) } : option)} value={ownRule?.[key] ? resolveQuickLanguage(ownRule[key], languages, s.sentOutput) : "default"} closeOnSelect maxVisibleItems={6} onChange={value => updateRule(id, { [key]: value === "default" ? undefined : value })} /></div>)}
                    </div>
                    <div className={cl("channel-tile-actions")}>{ownRule && <TextButton variant="secondary" onClick={() => removeRule(id)}>{t.channelRemove}</TextButton>}<Button size="small" variant="secondary" disabled={busy || !!ownRule} onClick={() => void addChannel(id)}>{busy ? t.channelDetecting : t.channelAdd}</Button></div>
                </div>}
            </div>; })}
            {!matches.length && <div className={cl("quick-empty")}><Paragraph>{t.channelNoMatches}</Paragraph></div>}
        </div>
        {status && <Paragraph size="xs" role="status">{status}</Paragraph>}
        {canAdd && currentId && !ids.includes(currentId) && <Button size="small" variant="secondary" onClick={() => void addChannel(currentId)}>{t.channelAddCurrent}</Button>}
        <details className={cl("channel-help")}><summary>{t.channelCanEdit}</summary><Paragraph size="xs">{t.channelDetectionHint}</Paragraph></details>
        {!guildId && <UserRulesPanel />}
        <Paragraph size="xs" className={cl("channel-saved")}>✓ {u.saved}</Paragraph>
    </section>;
}
