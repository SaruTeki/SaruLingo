/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { chooseFile, saveFile } from "@utils/web";
import { useState } from "@webpack/common";

import { enhancementText } from "./enhancementMessages";
import { glossaryText } from "./glossaryMessages";
import { profileSettings } from "./profileSettings";
import { settings } from "./settings";
import { cl } from "./utils";
import { exportVocabulary, MAX_VOCABULARY_BYTES, mergeVocabulary, readVocabulary, Vocabulary } from "./vocabulary";

export function VocabularyPanel() {
    const s = profileSettings.use(["uiLanguage", "protectedWords", "glossary", "caseSensitive"]);
    const t = enhancementText(s.uiLanguage);
    const [pending, setPending] = useState<Vocabulary>();
    const [status, setStatus] = useState("");
    const [busy, setBusy] = useState(false);
    const candidate = pending;
    let conflicts = 0;
    let limit = false;
    if (candidate) {
        try { conflicts = mergeVocabulary(s.protectedWords, s.glossary, candidate, s.caseSensitive).conflicts; }
        catch { limit = true; }
    }
    return <section className={cl("ignored-passages", "vocabulary-panel")}>
        <Heading tag="h3">{t.shareTitle}</Heading><Paragraph>{glossaryText(s.uiLanguage).shared}</Paragraph>
        <div className={cl("actions")}>
            <Button size="small" variant="secondary" onClick={() => saveFile(new File([JSON.stringify(exportVocabulary(s.protectedWords, s.glossary), null, 2)], "SaruLingo-vocabulary.json", { type: "application/json" }))}>{t.exportVocabulary}</Button>
            <Button size="small" variant="secondary" disabled={busy} onClick={async () => {
                setStatus(""); setPending(undefined); setBusy(true);
                try {
                    const file = await chooseFile(".json,application/json");
                    if (!file) return;
                    if (file.size > MAX_VOCABULARY_BYTES) throw Error("tooLarge");
                    const data = readVocabulary(await file.text());
                    setPending(data);
                } catch (error) { setStatus(error instanceof Error && error.message === "tooLarge" ? t.tooLarge : t.invalidFile); }
                finally { setBusy(false); }
            }}>{t.importVocabulary}</Button>
        </div>
        {candidate && <div className={cl("vocabulary-confirm")}>
            <Paragraph>{t.importHint}</Paragraph>
            <div className={cl("stats")}><span>{t.words}: {candidate.protectedWords.length}</span><span>{t.rules}: {candidate.glossary.length}</span><span>{t.conflicts}: {conflicts}</span></div>
            {limit && <Paragraph color="text-danger" role="alert">{t.tooLarge}</Paragraph>}
            <div className={cl("actions")}><Button size="small" disabled={limit} onClick={() => {
                try {
                    const merged = mergeVocabulary(settings.store.protectedWords, settings.store.glossary, candidate, settings.store.caseSensitive);
                    settings.store.glossary = merged.glossary;
                    settings.store.protectedWords = merged.protectedWords;
                    setPending(undefined); setStatus(t.importSuccess);
                } catch { setStatus(t.tooLarge); }
            }}>{t.merge}</Button><Button size="small" variant="secondary" onClick={() => setPending(undefined)}>{t.cancel}</Button></div>
        </div>}
        {status && <Paragraph size="xs" role="status">{status}</Paragraph>}
    </section>;
}
