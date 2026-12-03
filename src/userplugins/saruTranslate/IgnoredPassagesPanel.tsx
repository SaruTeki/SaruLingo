/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { RenderModalProps } from "@vencord/discord-types";
import { Modal, openModal, TextArea, useState } from "@webpack/common";

import { useMessages } from "./i18n";
import { MAX_PASSAGE_LENGTH, parseIgnoredPassages, validIgnoredPassages } from "./ignoredPassages";
import { channelGuildId, editingGuildId, profileSettings as settings, profileStoreForGuild } from "./profileSettings";
import { cl } from "./utils";

function AddPassageModal({ rootProps, initialText, reviewFormatting, guildId }: { rootProps: RenderModalProps; initialText: string; reviewFormatting: boolean; guildId?: string; }) {
    const store = profileStoreForGuild(guildId);
    const t = useMessages();
    const [value, setValue] = useState(initialText);
    const [error, setError] = useState(false);
    return <Modal {...rootProps} title={t.passageAdd} size="md">
        <div className={cl("dashboard")}>
            <Paragraph>{reviewFormatting ? t.passageFormatting : t.passagesDescription}</Paragraph>
            <TextArea aria-label={t.passageText} value={value} rows={6} maxLength={MAX_PASSAGE_LENGTH} onChange={text => { setValue(text); setError(false); }} />
            <div className={cl("actions")}>
                <Button size="small" disabled={!value.trim()} onClick={() => {
                    const next = [...new Set([...parseIgnoredPassages(store.ignoredPassages), value])];
                    if (!validIgnoredPassages(next)) { setError(true); return; }
                    store.ignoredPassages = JSON.stringify(next);
                    rootProps.onClose();
                }}>{t.passageSave}</Button>
                <Button size="small" variant="secondary" onClick={rootProps.onClose}>{t.passageCancel}</Button>
            </div>
            {error && <Paragraph role="alert">{t.passagesLimit}</Paragraph>}
        </div>
    </Modal>;
}

export function openAddPassage(initialText = "", reviewFormatting = false, channelId?: string) {
    const guildId = channelId ? channelGuildId(channelId) : editingGuildId();
    openModal(rootProps => <AddPassageModal guildId={guildId} rootProps={rootProps} initialText={initialText} reviewFormatting={reviewFormatting} />);
}

function PassageCard({ passage }: { passage: string; }) {
    const t = useMessages();
    const [value, setValue] = useState(passage);
    const [error, setError] = useState(false);
    return <details className={cl("ignored-passage")}>
        <summary>{passage.replace(/\s+/gu, " ").slice(0, 100)}{passage.length > 100 ? "…" : ""}</summary>
        <TextArea aria-label={t.passageText} value={value} rows={3} maxLength={MAX_PASSAGE_LENGTH} onChange={text => { setValue(text); setError(false); }} />
        <div className={cl("actions")}>
            <Button size="small" variant="secondary" disabled={!value.trim() || value === passage} onClick={() => {
                const next = [...new Set(parseIgnoredPassages(settings.store.ignoredPassages).map(item => item === passage ? value : item))];
                if (!validIgnoredPassages(next)) { setError(true); return; }
                settings.store.ignoredPassages = JSON.stringify(next);
            }}>{t.passageSave}</Button>
            <Button size="small" variant="dangerSecondary" onClick={() => settings.store.ignoredPassages = JSON.stringify(parseIgnoredPassages(settings.store.ignoredPassages).filter(item => item !== passage))}>{t.passageRemove}</Button>
        </div>
        {error && <Paragraph role="alert">{t.passagesLimit}</Paragraph>}
    </details>;
}

export function IgnoredPassagesPanel() {
    const s = settings.use(["ignoredPassages"]);
    const t = useMessages();
    const passages = parseIgnoredPassages(s.ignoredPassages);
    return <section className={cl("ignored-passages")}>
        <div className={cl("section-title")}><Heading tag="h3">{t.passagesTitle}</Heading><span className={cl("count")}>{passages.length}</span></div>
        <Paragraph>{t.passagesDescription}</Paragraph>
        <Button size="small" variant="secondary" onClick={() => openAddPassage()}>{t.passageAdd}</Button>
        <div className={cl("ignored-passages-list")}>
            {passages.map(passage => <PassageCard key={passage} passage={passage} />)}
        </div>
        {!passages.length && <Paragraph size="xs">{t.passagesEmpty}</Paragraph>}
        <Paragraph size="xs">{t.passagesLimit}</Paragraph>
    </section>;
}
