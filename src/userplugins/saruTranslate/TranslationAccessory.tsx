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
import { cl, getCachedTranslation, getMessageContent, translate, TranslationValue } from "./utils";

const INCOMING_KEYS = ["userRules","glossary", "translationCache", "autoTranslateReceived", "ignoreBotMessages", "ignoredPassages", "receivedInput", "receivedOutput", "service", "deeplApiKey", "kagiSession", "protectedWords", "caseSensitive", "protectDiscord", "channelRules"] satisfies (keyof typeof settings.def)[];
interface TranslationSetter {
    messageId: string;
    content: string;
    handleTranslation(v: TranslationValue): void;
}

const TranslationSetters = new Set<TranslationSetter>();

export function handleTranslate(messageId: string, data: TranslationValue, content: string) {
    for (const setter of TranslationSetters) {
        if (setter.messageId === messageId && setter.content === content) {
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

export function TranslationAccessory({ message }: { message: Message; }) {
    const s = useScopedSettings(INCOMING_KEYS, message.channel_id);
    const content = useStateFromStores([MessageStore], () => getMessageContent(MessageStore.getMessage(message.channel_id, message.id) ?? message), [message]);
    const [manual, setManual] = useState<{ messageId: string; content: string; value: TranslationValue; revision: number; }>();
    const manualValue = manual?.messageId === message.id && manual.content === content ? manual.value : undefined;
    useEffect(() => {
        if ("vencordEmbeddedBy" in message && message.vencordEmbeddedBy) return;
        const setter: TranslationSetter = {
            messageId: message.id,
            content,
            handleTranslation: value => setManual(previous => ({ messageId: message.id, content, value, revision: (previous?.revision ?? 0) + 1 }))
        };
        TranslationSetters.add(setter);
        return () => void TranslationSetters.delete(setter);
    }, [message.id, content]);
    const rule = resolveChannelRule(s.channelRules, message.channel_id, ChannelStore.getChannel(message.channel_id)?.parent_id);
    const person = userRule(s.userRules, message.author?.id);
    const target = person?.receivedOutput ?? rule?.receivedOutput;
    const eligible = !!content.trim() && (manual?.messageId === message.id || (s.autoTranslateReceived && !rule?.ignored && !person?.ignored
        && !(s.ignoreBotMessages && (message.author?.bot || message.webhookId))
        && message.author?.id !== UserStore.getCurrentUser()?.id
        && !("vencordEmbeddedBy" in message && message.vencordEmbeddedBy)));
    const requestKey = useMemo(() => JSON.stringify([message.id, message.channel_id, content, eligible, manual?.revision, s.receivedInput, target ?? s.receivedOutput, s.service, s.deeplApiKey, s.kagiSession, s.protectedWords, s.ignoredPassages, s.glossary, s.caseSensitive, s.protectDiscord, s.translationCache]),
        [message.id, message.channel_id, content, eligible, manual?.revision, s.receivedInput, target, s.receivedOutput, s.service, s.deeplApiKey, s.kagiSession, s.protectedWords, s.ignoredPassages, s.glossary, s.caseSensitive, s.protectDiscord, s.translationCache]);
    return <IncomingTranslation key={requestKey} message={message} content={content} eligible={eligible} manualValue={manualValue} target={target} />;
}

function IncomingTranslation({ message, content, eligible, manualValue, target }: { message: Message; content: string; eligible: boolean; manualValue?: TranslationValue; target?: string; }) {
    const t = useMessages();
    const [translation, setTranslation] = useState<TranslationValue | undefined>(() => manualValue ?? (eligible ? getCachedTranslation("received", content, target, message.channel_id) : undefined));
    const [pending, setPending] = useState(eligible && !translation);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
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

    if (pending && !translation) return <span ref={host} className={cl("accessory", "accessory-pending")} role="status" aria-label={t.translating}><TranslateIcon width={12} height={12} /><span aria-hidden="true">···</span></span>;
    if (failed && !translation) return <span ref={host} className={cl("accessory", "accessory-error")}><span>{t.autoReceivedError}</span><TextButton className={cl("retry")} onClick={() => { setPending(true); setFailed(false); setAttempt(value => value + 1); }}>{t.retry}</TextButton></span>;
    if (!translation || translation.text === content) return null;

    return (
        <span ref={host} className={cl("accessory")}>
            <Tooltip text={`${t.fromLanguage} ${translation.sourceLanguage}`}>
                {props => <span {...props} className={cl("accessory-source")} aria-label={`${t.fromLanguage} ${translation.sourceLanguage}`}><TranslateIcon width={12} height={12} className={cl("accessory-icon")} /></span>}
            </Tooltip>
            <span className={cl("accessory-text")}>{Parser.parse(translation.text)}</span>
            <Dismiss onDismiss={() => setTranslation(undefined)} />
        </span>
    );
}
