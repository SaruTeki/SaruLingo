/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { ChannelStore, SearchableSelect, showToast, useState } from "@webpack/common";

import { advancedText } from "./advancedMessages";
import { parseChannelRules } from "./channelRules";
import { useMessages } from "./i18n";
import { languageLabel } from "./messages";
import { exportBackup } from "./profiles";
import { settings } from "./settings";
import { cl, getLanguages } from "./utils";

export function applyChannelBatch(ids: string[], received: string, sent: string, ignored: string) {
 const rules = parseChannelRules(settings.store.channelRules);
 for (const id of ids) {
   const channel = ChannelStore.getChannel(id);
   if (!channel) continue;
   const rule = { ...rules[id], guildId: channel.guild_id ?? null };
   if (received !== "keep") { if (received === "default") delete rule.receivedOutput; else rule.receivedOutput = received; }
   if (sent !== "keep") { if (sent === "default") delete rule.sentOutput; else rule.sentOutput = sent; }
   if (ignored !== "keep") { if (ignored === "default") delete rule.ignored; else rule.ignored = ignored === "true"; }
   rules[id] = rule;
 }
 const encoded = JSON.stringify(rules);
 if (encoded.length > 500000) { showToast({ text: "SaruLingo: 500 KB maximum.", variant: "critical" }); return false; }
 settings.store.previousBackup = exportBackup(settings.store);
 settings.store.channelRules = encoded;
 return true;
}

export function BatchChannelRules({ ids, clear }: { ids: string[]; clear(): void; }) {
 const s = settings.use(["uiLanguage", "service"]);
 const t = advancedText(s.uiLanguage);
 const messages = useMessages();
 const [received, setReceived] = useState("keep");
 const [sent, setSent] = useState("keep");
 const [ignored, setIgnored] = useState("keep");
 const options = [{ value: "keep", label: t.keep }, { value: "default", label: t.inherit }, ...Object.entries(getLanguages()).filter(([code]) => code && code !== "auto").map(([value, name]) => ({ value, label: languageLabel(value, name, s.uiLanguage) }))];
 return <div className={cl("batch-editor")}>
  <div className={cl("language-grid")}><label>{messages.received}<SearchableSelect aria-label={messages.received} options={options} value={received} onChange={setReceived} /></label><label>{messages.sent}<SearchableSelect aria-label={messages.sent} options={options} value={sent} onChange={setSent} /></label></div>
  <SearchableSelect aria-label={t.ignore} options={[{ value: "keep", label: t.keep }, { value: "default", label: t.inherit }, { value: "true", label: t.ignore }, { value: "false", label: t.resume }]} value={ignored} onChange={setIgnored} />
  <Button size="small" disabled={!ids.length || received === "keep" && sent === "keep" && ignored === "keep"} onClick={() => { if (applyChannelBatch(ids, received, sent, ignored)) clear(); }}>{t.apply} · {ids.length}</Button>
 </div>;
}
