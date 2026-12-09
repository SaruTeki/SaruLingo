/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { showToast } from "@webpack/common";

import { text } from "./i18n";
import { settings } from "./settings";
import { RELEASES_API, VERSION } from "./version";

const CHECK_INTERVAL = 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT = 10_000;

export type UpdateResult = {
    status: "available" | "current";
    version: string;
    latest: string;
};

let pending: Promise<UpdateResult> | null = null;

export function compareVersions(a: string, b: string): number {
    const left = a.split(".").map(Number);
    const right = b.split(".").map(Number);
    for (let index = 0; index < 3; index++) {
        const difference = (left[index] || 0) - (right[index] || 0);
        if (difference) return difference;
    }
    return 0;
}

function normalizeVersion(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const match = value.match(/(\d+)\.(\d+)\.(\d+)/);
    return match ? `${match[1]}.${match[2]}.${match[3]}` : null;
}

function resultFor(latest: string): UpdateResult {
    return {
        status: compareVersions(latest, VERSION) > 0 ? "available" : "current",
        version: VERSION,
        latest
    };
}

export async function checkForUpdates(force = false, notify = false): Promise<UpdateResult> {
    const checkedAt = Number(settings.store.updateCheckedAt) || 0;
    const cached = normalizeVersion(settings.store.updateLatestVersion);
    if (!force && cached && Date.now() - checkedAt < CHECK_INTERVAL) return resultFor(cached);
    if (pending) return pending;

    pending = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
        try {
            const response = await fetch(RELEASES_API, {
                headers: { Accept: "application/vnd.github+json" },
                signal: controller.signal
            });
            if (!response.ok) throw new Error(`GitHub release check failed: ${response.status}`);
            const release = await response.json() as { tag_name?: string; name?: string; };
            const latest = normalizeVersion(release.tag_name) ?? normalizeVersion(release.name);
            if (!latest) throw new Error("No valid release version");
            settings.store.updateCheckedAt = String(Date.now());
            settings.store.updateLatestVersion = latest;
            if (notify && settings.store.updateNotifiedVersion !== latest && compareVersions(latest, VERSION) > 0) {
                settings.store.updateNotifiedVersion = latest;
                showToast({ text: text().updateAvailable.replace("{version}", latest) });
            }
            return resultFor(latest);
        } finally {
            clearTimeout(timer);
        }
    })().finally(() => { pending = null; });

    return pending;
}
