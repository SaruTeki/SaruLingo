/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";


export async function makeDeeplTranslateRequest(_: IpcMainInvokeEvent, pro: boolean, apiKey: string, payload: string) {
    if (typeof pro !== "boolean" || typeof apiKey !== "string" || apiKey.length > 512 || typeof payload !== "string" || payload.length > 65536)
        return { status: -1, data: "Paramètres de traduction invalides." };
    const url = pro
        ? "https://api.deepl.com/v2/translate"
        : "https://api-free.deepl.com/v2/translate";

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `DeepL-Auth-Key ${apiKey}`
            },
            body: payload,
            redirect: "error",
            signal: AbortSignal.timeout(15000)
        });

        const data = await res.text();
        return { status: res.status, data };
    } catch {
        return { status: -1, data: "Connexion à DeepL impossible ou délai dépassé." };
    }
}

export async function makeKagiTranslateRequest(_: IpcMainInvokeEvent, token: string, text: string, sourceLang: string, targetLang: string) {
    if (typeof token !== "string" || token.length > 8192 || typeof text !== "string" || text.length > 32768
        || typeof sourceLang !== "string" || sourceLang.length > 64 || typeof targetLang !== "string" || targetLang.length > 64)
        return { status: -1, data: "Paramètres de traduction invalides." };
    const session = token.trim();
    if (!session || /[\s;,\x00-\x1f\x7f-\uffff]/u.test(session) || /^https?:\/\//i.test(session)) return { status: -3, data: null };
    const url = "https://translate.kagi.com/api/translate";

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "Cookie": `kagi_session=${session}`
            },
            signal: AbortSignal.timeout(15000),
            redirect: "manual",
            body: JSON.stringify({
                text,
                from: sourceLang,
                to: targetLang,
                model: "standard"
            }),
        });

        if (res.status >= 300 && res.status < 400) return { status: 401, data: null };
        if (!res.ok) return { status: res.status, data: null };
        try {
            const data: unknown = await res.json();
            return { status: res.status, data };
        } catch {
            return { status: -2, data: null };
        }
    } catch {
        return { status: -1, data: "Connexion à Kagi impossible ou délai dépassé." };
    }
}

