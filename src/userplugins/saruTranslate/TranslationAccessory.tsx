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

import { TextButton } from "@components/Button";
import { Message } from "@vencord/discord-types";
import { ChannelStore, MessageStore, Parser, SelectedChannelStore, Tooltip, useEffect, UserStore, useMemo, useRef, useState, useStateFromStores } from "@webpack/common";

import { resolveChannelRule } from "./channelRules";
import { useMessages } from "./i18n";
import { queueIncomingTranslation, watchIncomingVisibility } from "./incomingQueue";
import { useScopedSettings } from "./profileSettings";
import { settings } from "./settings";
import { TranslateIcon } from "./TranslateIcon";
import { userRule } from "./userRules";
import { cl, getCachedTranslation, getEmbedText, getMessageContent, translate, TranslationValue } from "./utils";

const INCOMING_KEYS = ["userRules", "glossary", "translationCache", "autoTranslateReceived", "autoTranslateEmbeds", "ignoreBotMessages", "ignoredPassages", "receivedInput", "receivedOutput", "service", "deeplApiKey", "kagiSession", "protectedWords", "caseSensitive", "protectDiscord", "channelRules"] satisfies (keyof typeof settings.def)[];
interface TranslationSetter {
    messageId: string;
    source: string;
    handleTranslation(v: TranslationValue): void;
}

const setters = new Set<TranslationSetter>();

export function handleTranslate(messageId: string, data: TranslationValue, source: string) {
    for (const setter of setters) {
        if (setter.messageId === messageId && setter.source === source) {
            setter.handleTranslation(data);
        }
    }
}

function Dismiss({ onDismiss }: { onDismiss: () => void; }) {
    const t = useMessages();
    return (
        <TextButton
            onClick={onDismiss}
            className={cl("dismiss")}
            aria-label={t.dismiss}
            title={t.dismiss}
        >
            ×
        </TextButton>
    );
}

function Line({ value, embed = false, onDismiss }: { value: TranslationValue; embed?: boolean; onDismiss(): void; }) {
    const t = useMessages();
    const tooltip = embed ? `${t.embedFrom} ${value.sourceLanguage}` : `${t.fromLanguage} ${value.sourceLanguage}`;
    return (
        <span className={cl("accessory")}>
            <Tooltip text={tooltip}>
                {props => <span {...props} className={cl("accessory-source")} aria-label={tooltip}><TranslateIcon width={12} height={12} className={cl("accessory-icon")} /></span>}
            </Tooltip>
            {embed && <span className={cl("accessory-label")}>{t.embedTranslation}</span>}
            <span className={cl("accessory-text")}>{Parser.parse(value.text)}</span>
            <Dismiss onDismiss={onDismiss} />
        </span>
    );
}

export function TranslationAccessory({ message }: { message: Message; }) {
    const s = useScopedSettings(INCOMING_KEYS, message.channel_id);
    const latest = useStateFromStores([MessageStore], () => MessageStore.getMessage(message.channel_id, message.id) ?? message, [message]);
    const content = useMemo(() => getMessageContent(latest, s.autoTranslateEmbeds), [latest, s.autoTranslateEmbeds]);
    const embeds = useMemo(() => getEmbedText(latest), [latest]);
    const embedded = "vencordEmbeddedBy" in message && !!message.vencordEmbeddedBy;
    const [manual, setManual] = useState<{ messageId: string; content: string; value: TranslationValue; revision: number; }>();
    const [manualEmbeds, setManualEmbeds] = useState<{ messageId: string; embeds: string; value: TranslationValue; }>();
    const manualValue = manual?.messageId === message.id && manual.content === content ? manual.value : undefined;
    const embedValue = manualEmbeds?.messageId === message.id && manualEmbeds.embeds === embeds ? manualEmbeds.value : undefined;
    useEffect(() => {
        if (embedded) return;
        const setter: TranslationSetter = {
            messageId: message.id,
            source: content,
            handleTranslation: value => setManual(previous => ({ messageId: message.id, content, value, revision: (previous?.revision ?? 0) + 1 }))
        };
        setters.add(setter);
        return () => void setters.delete(setter);
    }, [message.id, content, embedded]);
    useEffect(() => {
        if (embedded || !embeds) return;
        const setter: TranslationSetter = {
            messageId: message.id,
            source: embeds,
            handleTranslation: value => setManualEmbeds({ messageId: message.id, embeds, value })
        };
        setters.add(setter);
        return () => void setters.delete(setter);
    }, [message.id, embeds, embedded]);
    const rule = resolveChannelRule(s.channelRules, message.channel_id, ChannelStore.getChannel(message.channel_id)?.parent_id);
    const person = userRule(s.userRules, message.author?.id);
    const target = person?.receivedOutput ?? rule?.receivedOutput;
    const eligible = !!content.trim() && !embedded && (manual?.messageId === message.id || (s.autoTranslateReceived && !rule?.ignored && !person?.ignored
        && !(s.ignoreBotMessages && (message.author?.bot || message.webhookId))
        && message.author?.id !== UserStore.getCurrentUser()?.id));
    const requestKey = useMemo(() => JSON.stringify([message.id, message.channel_id, content, embeds, eligible, manual?.revision, s.receivedInput, target ?? s.receivedOutput, s.service, s.deeplApiKey, s.kagiSession, s.protectedWords, s.ignoredPassages, s.glossary, s.caseSensitive, s.protectDiscord, s.translationCache]),
        [message.id, message.channel_id, content, embeds, eligible, manual?.revision, s.receivedInput, target, s.receivedOutput, s.service, s.deeplApiKey, s.kagiSession, s.protectedWords, s.ignoredPassages, s.glossary, s.caseSensitive, s.protectDiscord, s.translationCache]);
    return <IncomingTranslation key={requestKey} message={message} content={content} embeds={embeds} eligible={eligible} manualValue={manualValue} embedValue={embedValue} target={target} />;
}

function IncomingTranslation({ message, content, embeds, eligible, manualValue, embedValue, target }: { message: Message; content: string; embeds: string; eligible: boolean; manualValue?: TranslationValue; embedValue?: TranslationValue; target?: string; }) {
    const t = useMessages();
    const [translation, setTranslation] = useState<TranslationValue | undefined>(() => manualValue ?? (eligible ? getCachedTranslation("received", content, target, message.channel_id) : undefined));
    const [pending, setPending] = useState(eligible && !translation);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [dismissed, setDismissed] = useState<TranslationValue>();
    const host = useRef<HTMLSpanElement>(null);
    const selectedChannel = useStateFromStores([SelectedChannelStore], () => SelectedChannelStore.getChannelId());

    useEffect(() => {
        if (!eligible || (translation && !attempt)) return;
        let cancelled = false;
        let started = false;
        let remove: (() => void) | undefined;
        setPending(true);
        setFailed(false);
        const run = async () => {
            if (cancelled) return;
            started = true;
            try {
                const result = await translate("received", content, target, { silent: true, channelId: message.channel_id });
                if (!cancelled) setTranslation(result);
            } catch {
                if (!cancelled) setFailed(true);
            } finally {
                if (!cancelled) setPending(false);
            }
        };
        const element = host.current;
        if (!element) return;
        const unwatch = watchIncomingVisibility(element, visible => {
            if (visible && !started && !remove) remove = queueIncomingTranslation(run, () => Math.abs(element.getBoundingClientRect().top - window.innerHeight / 2));
            else if (!visible && !started) { remove?.(); remove = undefined; }
        });
        return () => { cancelled = true; remove?.(); unwatch(); };
    }, [attempt, selectedChannel]);

    const contentLine = translation && translation.text !== content ? translation : undefined;
    const embedLine = embedValue && embedValue.text !== embeds && embedValue !== dismissed ? embedValue : undefined;
    if (!contentLine && !embedLine) {
        if (pending) return <span ref={host} className={cl("accessory", "accessory-pending")} role="status" aria-label={t.translating}><TranslateIcon width={12} height={12} /><span aria-hidden="true">···</span></span>;
        if (failed) return <span ref={host} className={cl("accessory", "accessory-error")}><span>{t.autoReceivedError}</span><TextButton className={cl("retry")} onClick={() => { setPending(true); setFailed(false); setAttempt(value => value + 1); }}>{t.retry}</TextButton></span>;
        return null;
    }

    return (
        <span ref={host} className={cl("accessory-stack")}>
            {contentLine && <Line value={contentLine} onDismiss={() => setTranslation(undefined)} />}
            {embedLine && <Line value={embedLine} embed onDismiss={() => setDismissed(embedLine)} />}
        </span>
    );
}
