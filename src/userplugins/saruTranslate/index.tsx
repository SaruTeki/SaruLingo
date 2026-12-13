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

import "./styles.css";

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { isPluginEnabled } from "@api/PluginManager";
import { migratePluginSettings, Settings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import definePlugin from "@utils/types";
import { Message } from "@vencord/discord-types";
import { ChannelStore, Menu, showToast } from "@webpack/common";

import { parseChannelRules, resolveChannelRule } from "./channelRules";
import { reviewTranslation } from "./DraftReview";
import { consumeDraftTranslation, resetDraftTranslation } from "./DraftTranslateButton";
import { enhancementText } from "./enhancementMessages";
import { text } from "./i18n";
import { Creator } from "./identity";
import { openAddPassage } from "./IgnoredPassagesPanel";
import { peopleText } from "./peopleMessages";
import { getScopedSettings, migrateGlossary, migrateProtectedWords } from "./profileSettings";
import { parseWords } from "./protection";
import { settings } from "./settings";
import { setShouldShowTranslateEnabledTooltip, TranslateChatBarIcon, TranslateIcon } from "./TranslateIcon";
import { handleTranslate, TranslationAccessory } from "./TranslationAccessory";
import { clearTranslationCache } from "./translationCache";
import { directRecipient, userRule } from "./userRules";
import { checkForUpdates } from "./updates";
import { openUserRules } from "./UserRulesPanel";
import { getEmbedText, getMessageContent, translate } from "./utils";
import { About } from "./WordsPanel";

migratePluginSettings("SaruLingo", "SaruTranslate");

function appendRuleActions(children: Parameters<NavContextMenuPatchCallback>[0], channelId?: string, userId?: string) {
    const t = peopleText(settings.store.uiLanguage);
    if (channelId) children.push(<Menu.MenuGroup><Menu.MenuItem id="sarulingo-ignore-channel" label={resolveChannelRule(settings.store.channelRules, channelId, ChannelStore.getChannel(channelId)?.parent_id)?.ignored ? t.resumeChannel : t.ignoreChannel} action={() => {
        const rules = parseChannelRules(settings.store.channelRules);
        rules[channelId] = { ...rules[channelId], ignored: !resolveChannelRule(settings.store.channelRules, channelId, ChannelStore.getChannel(channelId)?.parent_id)?.ignored, guildId: ChannelStore.getChannel(channelId)?.guild_id ?? rules[channelId]?.guildId ?? null };
        settings.store.channelRules = JSON.stringify(rules);
    }} /></Menu.MenuGroup>);
    if (userId) children.push(<Menu.MenuGroup><Menu.MenuItem id="sarulingo-person-rules" label={t.context} action={() => openUserRules(userId)} /></Menu.MenuGroup>);
}

const messageCtxPatch: NavContextMenuPatchCallback = (children, { message }: { message: Message; }) => {
    appendRuleActions(children, message.channel_id, message.author?.id);
    const selected = document.getSelection()?.toString() || "";
    const scoped = getScopedSettings(message.channel_id);
    const fullContent = getMessageContent(message);
    const embeds = getEmbedText(message);
    const translationText = getMessageContent(message, scoped.autoTranslateEmbeds);
    if (selected.trim() && !/[\r\n]/.test(selected) && fullContent.includes(selected)) {
        children.push(<Menu.MenuItem id="sarulingo-protect-selection" label={enhancementText(settings.store.uiLanguage).protectSelection} action={() => {
            const t = enhancementText(settings.store.uiLanguage);
            const words = parseWords(settings.store.protectedWords + "\n" + selected, settings.store.caseSensitive).join("\n");
            if (words.length > 12000) { showToast({ text: t.protectionFull, variant: "critical" }); return; }
            settings.store.protectedWords = words;
            showToast({ text: t.protectedAdded });
        }} />);
    }
    if (!translationText && !embeds) return;

    const items = [
        translationText ? (
            <Menu.MenuItem
                id="saruteki-translate-message"
                label={text().contextTranslate}
                icon={TranslateIcon}
                leadingAccessory={{ type: "icon", icon: TranslateIcon }}
                action={async () => {
                    await translateMessage(message.id, translationText, message.channel_id, translationText, message.author?.id);
                }}
            />
        ) : null,
        embeds ? (
            <Menu.MenuItem
                id="saruteki-translate-embeds"
                label={text().contextTranslateEmbeds}
                icon={TranslateIcon}
                leadingAccessory={{ type: "icon", icon: TranslateIcon }}
                action={async () => { try { handleTranslate(message.id, await translate("received", embeds, userRule(settings.store.userRules, message.author?.id)?.receivedOutput, { channelId: message.channel_id }), embeds); } catch { /* translate already displays the error to the user. */ } }}
            />
        ) : null,
        fullContent.trim() ? (
            <Menu.MenuItem
                id="saruteki-ignore-passage"
                key="saruteki-ignore-passage"
                label={selected ? text().passageIgnoreSelection : text().passageIgnoreMessage}
                action={() => openAddPassage(selected && fullContent.includes(selected) ? selected : fullContent, !!selected && !fullContent.includes(selected), message.channel_id)}
            />
        ) : null
    ];

    const group = findGroupChildrenByChildId("copy-text", children) ?? findGroupChildrenByChildId("copy-link", children);
    if (!group) {
        children.push(<Menu.MenuGroup>{items}</Menu.MenuGroup>);
        return;
    }

    const anchor = group.findIndex(c => c?.props?.id === "copy-text" || c?.props?.id === "copy-link");
    group.splice(anchor + 1, 0, ...items);
};

async function translateMessage(messageId: string, content: string, channelId: string, originalContent = content, authorId?: string) {
    try {
        handleTranslate(messageId, await translate("received", content, userRule(settings.store.userRules, authorId)?.receivedOutput, { channelId }), originalContent);
    } catch {
        // translate already displays the error to the user.
    }
}

let tooltipTimeout: ReturnType<typeof setTimeout>;
const SafeTranslationAccessory = ErrorBoundary.wrap(TranslationAccessory, { noop: true });
const SafeTranslateChatBarIcon = ErrorBoundary.wrap(TranslateChatBarIcon, { noop: true });

export default definePlugin({
    name: "SaruLingo",
    description: "Translate conversations and preserve your words. By SaruTeki_.",
    dependencies: ["ChatInputButtonAPI", "MessageAccessoriesAPI", "MessagePopoverAPI"],
    tags: ["Chat", "Utility"],
    authors: [Creator],
    settings,
    settingsAboutComponent: About,
    contextMenus: {
        "message": messageCtxPatch,
        "channel-context": (children, { channel }) => appendRuleActions(children, channel?.id),
        "user-context": (children, { user }) => appendRuleActions(children, undefined, user?.id)
    },
    // not used, just here in case some other plugin wants it or w/e
    translate,

    renderMessageAccessory: props =>
        !props.isMessageSnapshot
            ? <SafeTranslationAccessory message={props.message} />
            : null,

    chatBarButton: {
        icon: TranslateIcon,
        render: props => <SafeTranslateChatBarIcon {...props} />
    },

    messagePopoverButton: {
        icon: TranslateIcon,
        render(message: Message) {
            const content = getMessageContent(message, getScopedSettings(message.channel_id).autoTranslateEmbeds);
            if (!content) return null;

            return {
                label: text().contextTranslate,
                icon: TranslateIcon,
                onClick: async () => {
                    await translateMessage(message.id, content, message.channel_id, content, message.author?.id);
                }
            };
        }
    },

    start() {
        migrateProtectedWords();
        migrateGlossary();
        // Release checks only run in the Discord renderer, never during Node tests.
        if (typeof window !== "undefined") checkForUpdates(false, true).catch(() => { });
    },

    stop() {
        clearTranslationCache();
        resetDraftTranslation();
        clearTimeout(tooltipTimeout);
        setShouldShowTranslateEnabledTooltip?.(false);
    },

    async onBeforeMessageSend(channelId, message) {
        const alreadyTranslated = consumeDraftTranslation(channelId, message.content);
        if (!getScopedSettings(channelId).autoTranslate || !message.content || alreadyTranslated || resolveChannelRule(settings.store.channelRules, channelId, ChannelStore.getChannel(channelId)?.parent_id)?.ignored || userRule(settings.store.userRules, directRecipient(ChannelStore.getChannel(channelId)))?.ignored) return;

        if (isPluginEnabled("Translate") && Settings.plugins.Translate.autoTranslate) {
            showToast({ text: text().conflictError, variant: "critical" });
            return { cancel: true };
        }

        try {
            const trans = await translate("sent", message.content, undefined, { channelId });
            const content = settings.store.previewBeforeSend ? await reviewTranslation(message.content, trans.text, { channelId }) : trans.text;
            if (content === undefined) return { cancel: true };
            message.content = content;
            setShouldShowTranslateEnabledTooltip?.(true);
            clearTimeout(tooltipTimeout);
            tooltipTimeout = setTimeout(() => setShouldShowTranslateEnabledTooltip?.(false), 2000);
        } catch {
            showToast({ text: text().sendError, variant: "critical" });
            return { cancel: true };
        }
    }
});
