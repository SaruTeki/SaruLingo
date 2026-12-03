/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface CustomMedia { name: string; blob: Blob; poster?: Blob; }
export const BACKGROUND_PRESET_KEYS = ["backgroundBrightness", "backgroundBlur", "backgroundOpacity", "backgroundFit", "backgroundX", "backgroundY", "backgroundZoom", "backgroundSpeed", "backgroundMirror", "backgroundLoopStart", "backgroundLoopEnd"] as const;
export interface BackgroundFavorite { id: string; name: string; media: CustomMedia; preferences: Record<string, string | number | boolean>; }
export const MEDIA_LIMIT = 250 * 1024 * 1024;
export const IMAGE_LIMIT = 25 * 1024 * 1024;
const types = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "video/webm"]);
export const mediaChanged = "sarulingo-special-media-changed";

export function chooseMediaFile() {
    return new Promise<File | null>((resolve, reject) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm";
        input.hidden = true;
        const finish = (file: File | null) => {
            input.onchange = null;
            input.removeEventListener("cancel", cancel);
            input.remove();
            resolve(file);
        };
        const cancel = () => finish(null);
        input.onchange = () => finish(input.files?.[0] ?? null);
        input.addEventListener("cancel", cancel, { once: true });
        document.body.appendChild(input);
        try { input.click(); }
        catch (error) { input.remove(); reject(error); }
    });
}

export function validateMedia(file: File): boolean {
    return types.has(file.type) && file.size > 0 && file.size <= (file.type.startsWith("video/") ? MEDIA_LIMIT : IMAGE_LIMIT);
}

export async function mediaStorage(action: "read" | "write" | "delete", media?: CustomMedia): Promise<CustomMedia | undefined> {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("SaruLingoSpecialMedia", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("media");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Media storage blocked"));
    });
    try {
        return await new Promise((resolve, reject) => {
            const transaction = db.transaction("media", action === "read" ? "readonly" : "readwrite");
            const store = transaction.objectStore("media");
            const request = action === "read" ? store.get("background") : action === "delete" ? store.delete("background") : store.put(media, "background");
            transaction.oncomplete = () => resolve(action === "read" ? request.result : undefined);
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });
    } finally { db.close(); }
}

export async function favoriteStorage(action: "list" | "save" | "load" | "delete", favorite?: BackgroundFavorite, id?: string): Promise<BackgroundFavorite[]> {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("SaruLingoSpecialMedia", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("media");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
    try {
        return await new Promise((resolve, reject) => {
            const transaction = db.transaction("media", action === "list" || action === "load" ? "readonly" : "readwrite");
            const store = transaction.objectStore("media");
            const request = store.getAll(IDBKeyRange.bound("favorite:", "favorite:\uffff"));
            let result: BackgroundFavorite[] = [];
            let limit = false;
            request.onsuccess = () => {
                const entries: BackgroundFavorite[] = request.result;
                if (action === "save" && favorite) {
                    const bytes = entries.reduce((sum, entry) => sum + entry.media.blob.size + (entry.media.poster?.size ?? 0), 0);
                    if (entries.length >= 8 || bytes + favorite.media.blob.size + (favorite.media.poster?.size ?? 0) > 500 * 1024 * 1024) { limit = true; transaction.abort(); return; }
                    store.put(favorite, "favorite:" + favorite.id);
                }
                if (action === "delete" && id) store.delete("favorite:" + id);
                result = action === "load" ? entries.filter(entry => entry.id === id) : entries;
            };
            transaction.oncomplete = () => resolve(result);
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(limit ? new Error("FavoritesLimit") : transaction.error);
        });
    } finally { db.close(); }
}

export function videoRange(duration: number, start: number, end: number) {
    const length = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
    const from = Math.max(0, Math.min(Number.isFinite(start) ? start : 0, length - 0.2));
    const to = Number.isFinite(end) && end > from + 0.2 ? Math.min(end, length) : length;
    return { start: from, end: to };
}
