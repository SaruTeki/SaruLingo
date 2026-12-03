/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { ChannelStore, Modal, openModal, TextArea, TextInput, useEffect, useRef, useState } from "@webpack/common";

import { advancedText } from "./advancedMessages";
import { resolveChannelRule } from "./channelRules";
import { enhancementText } from "./enhancementMessages";
import { parseGlossary, putGlossary } from "./glossary";
import { glossaryText } from "./glossaryMessages";
import { GlossaryScope } from "./GlossaryScope";
import { useMessages } from "./i18n";
import { languageLabel } from "./messages";
import { getScopedSettings } from "./profileSettings";
import { resolveQuickLanguage } from "./quickLanguages";
import { settings } from "./settings";
import { themeStyle } from "./themes";
import { cl, getLanguages, translate } from "./utils";

type ReviewContext = { channelId?: string; target?: string; };

function DraftReview({ original, translated, context, apply, cancel }: { original: string; translated: string; context: ReviewContext; apply(value: string): void; cancel(): void; }) {
 const s = settings.use(["uiLanguage", "colorTheme", "compactMode"]);
 const t = advancedText(s.uiLanguage);
 const e = enhancementText(s.uiLanguage);
 const labels = useMessages();
 const [value, setValue] = useState(translated);
 const [editing, setEditing] = useState(false);
 const [source, setSource] = useState("");
 const [replacement, setReplacement] = useState("");
 const [servers, setServers] = useState<string[]>();
 const [busy, setBusy] = useState(false);
 const [status, setStatus] = useState("");
 const mounted = useRef(true);
 useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
 const [scope] = useState(() => {
   const scoped = getScopedSettings(context.channelId);
   const rule = context.channelId ? resolveChannelRule(scoped.channelRules, context.channelId, ChannelStore.getChannel(context.channelId)?.parent_id) : undefined;
   return { target: resolveQuickLanguage(context.target ?? rule?.sentOutput ?? scoped.sentOutput, getLanguages(), scoped.sentOutput), caseSensitive: scoped.caseSensitive };
 });
 return <section className={cl("dashboard", "draft-review")} data-compact={s.compactMode ? "true" : "false"} style={themeStyle(s.colorTheme)}>
   <p className={cl("hint")}>{e.reviewHint}</p>
   <div className={cl("review-grid")}><label>{t.original}<TextArea aria-label={t.original} value={original} onChange={() => undefined} readOnly rows={6} /></label><label>{t.translation}<TextArea aria-label={t.translation} value={value} onChange={setValue} disabled={busy} rows={6} /></label></div>
   <div className={cl("actions")}><Button disabled={busy || !value.trim()} onClick={() => apply(value)}>{t.use}</Button><Button variant="secondary" onClick={cancel}>{t.cancel}</Button><Button variant="secondary" aria-expanded={editing} onClick={() => setEditing(!editing)}>{e.correctGlossary}</Button></div>
   {editing && <div className={cl("review-glossary")}>
     <p className={cl("hint")}>{labels.glossaryDescription} · {languageLabel(scope.target, scope.target, s.uiLanguage)}</p>
     <div className={cl("review-grid")}><label>{e.sourceTerm}<TextInput aria-label={e.sourceTerm} value={source} maxLength={200} onChange={setSource} disabled={busy} /></label><label>{e.replacement}<TextInput aria-label={e.replacement} value={replacement} maxLength={200} onChange={setReplacement} disabled={busy} /></label></div>
     {!busy && <GlossaryScope value={servers} onChange={setServers} />}
     <Button size="small" variant="secondary" disabled={busy || !source.trim() || !replacement.trim() || !!servers && !servers.length} onClick={async () => {
       try { settings.store.glossary = JSON.stringify(putGlossary(parseGlossary(settings.store.glossary), { source: source.trim(), replacement: replacement.trim(), language: scope.target, ...(servers ? { servers } : {}) }, undefined, scope.caseSensitive)); }
       catch { setStatus(e.tooLarge); return; }
       setBusy(true); setStatus(glossaryText(s.uiLanguage).reviewSaved);
       try { const result = await translate("sent", original, scope.target, { channelId: context.channelId, silent: true }); if (mounted.current) setValue(result.text); }
       catch { if (mounted.current) setStatus(e.reviewError); }
       finally { if (mounted.current) setBusy(false); }
     }}>{e.saveRetranslate}</Button>
     {status && <p className={cl("hint")} role="status">{status}</p>}
   </div>}
 </section>;
}

export function reviewTranslation(original: string, translated: string, context: ReviewContext = {}): Promise<string | undefined> {
 return new Promise(resolve => {
   openModal(props => {
     const cancel = () => { resolve(undefined); props.onClose(); };
     return <Modal {...props} title={advancedText(settings.store.uiLanguage).preview} size="lg" onClose={cancel}><DraftReview original={original} translated={translated} context={context} cancel={cancel} apply={value => { resolve(value); props.onClose(); }} /></Modal>;
   }, { onCloseCallback: () => resolve(undefined) });
 });
}
