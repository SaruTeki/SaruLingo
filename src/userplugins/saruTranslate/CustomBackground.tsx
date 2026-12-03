/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { SearchableSelect, useEffect, useRef, useState } from "@webpack/common";
import type { CSSProperties } from "react";

import { BACKGROUND_PRESET_KEYS, BackgroundFavorite, chooseMediaFile, CustomMedia, favoriteStorage, mediaChanged, mediaStorage, validateMedia, videoRange } from "./customMedia";
import { backgroundPreviewEvent, mediaExtras } from "./mediaExtras";
import { mediaText } from "./mediaMessages";
import { settings } from "./settings";

const keys = ["backgroundEconomy", "backgroundLoopStart", "backgroundLoopEnd", "backgroundSettingsVisible", "customBackgroundEnabled", "backgroundBrightness", "backgroundBlur", "backgroundOpacity", "backgroundPlayback", "backgroundFit", "backgroundX", "backgroundY", "backgroundZoom", "backgroundSpeed", "backgroundMirror", "uiLanguage"] satisfies (keyof typeof settings.def)[];

function useMedia(enabled = true) {
    const [media, setMedia] = useState<CustomMedia>();
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let generation = 0;
        let mounted = true;
        const load = async () => {
            const request = ++generation;
            try {
                const result = enabled ? await mediaStorage("read") : undefined;
                if (mounted && request === generation) { setMedia(result); setFailed(false); }
            } catch { if (mounted && request === generation) { setMedia(undefined); setFailed(true); } }
        };
        void load();
        window.addEventListener(mediaChanged, load);
        return () => { mounted = false; window.removeEventListener(mediaChanged, load); };
    }, [enabled]);
    return { media, failed };
}

async function checkDecoding(file: File) {
    const url = URL.createObjectURL(file);
    const element = document.createElement(file.type.startsWith("video/") ? "video" : "img");
    try {
        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Unsupported media")), 15000);
            const finish = (error = false) => { clearTimeout(timer); error ? reject(new Error("Unsupported media")) : resolve(); };
            element.onerror = () => finish(true);
            if (element instanceof HTMLVideoElement) { element.muted = true; element.preload = "auto"; element.onloadeddata = () => finish(); }
            else element.onload = () => finish();
            element.src = url;
        });
        if (file.type.startsWith("video/") || file.type === "image/gif") {
            const width = element instanceof HTMLVideoElement ? element.videoWidth : element.naturalWidth;
            const height = element instanceof HTMLVideoElement ? element.videoHeight : element.naturalHeight;
            const scale = Math.min(1, 1280 / Math.max(width, height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
            const context = canvas.getContext("2d");
            if (context) {
                context.drawImage(element, 0, 0, canvas.width, canvas.height);
                return await new Promise<Blob | undefined>(resolve => canvas.toBlob(blob => resolve(blob ?? undefined), "image/png"));
            }
        }
        return undefined;
    } finally {
        if (element instanceof HTMLVideoElement) element.pause();
        element.removeAttribute("src");
        if (element instanceof HTMLVideoElement) element.load();
        URL.revokeObjectURL(url);
    }
}

function PlacementPreview({ media }: { media: CustomMedia; }) {
    const s = settings.use(keys);
    const extra = mediaExtras(s.uiLanguage);
    const [url, setUrl] = useState<string>();
    const [position, setPosition] = useState({ x: s.backgroundX, y: s.backgroundY });
    const dragging = useRef(false);
    useEffect(() => { setPosition({ x: s.backgroundX, y: s.backgroundY }); }, [s.backgroundX, s.backgroundY]);
    useEffect(() => {
        const blob = media.poster ?? (!media.blob.type.startsWith("video/") ? media.blob : undefined);
        if (!blob) { setUrl(undefined); return; }
        const next = URL.createObjectURL(blob); setUrl(next);
        return () => URL.revokeObjectURL(next);
    }, [media]);
    const clamp = (value: number) => Math.round(Math.max(0, Math.min(100, value)));
    const point = (x: number, y: number, element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return { x: clamp((x - rect.left) / rect.width * 100), y: clamp((y - rect.top) / rect.height * 100) };
    };
    const commit = (value: { x: number; y: number; }) => { setPosition(value); settings.store.backgroundX = value.x; settings.store.backgroundY = value.y; };
    return <div><Paragraph size="xs">{extra.drag}</Paragraph><div className="vc-saruteki-translate-media-placement" role="group" tabIndex={0} aria-label={extra.drag}
        onPointerDown={event => { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); setPosition(point(event.clientX, event.clientY, event.currentTarget)); }}
        onPointerMove={event => { if (dragging.current) setPosition(point(event.clientX, event.clientY, event.currentTarget)); }}
        onPointerUp={event => { if (dragging.current) { dragging.current = false; commit(point(event.clientX, event.clientY, event.currentTarget)); } }}
        onPointerCancel={() => { dragging.current = false; setPosition({ x: s.backgroundX, y: s.backgroundY }); }}
        onKeyDown={event => { const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]; if (delta) { event.preventDefault(); commit({ x: clamp(position.x + delta[0]), y: clamp(position.y + delta[1]) }); } }}>
        {url && <img src={url} alt="" draggable={false} style={{ objectFit: s.backgroundFit === "contain" ? "contain" : s.backgroundFit === "fill" ? "fill" : "cover", objectPosition: `${position.x}% ${position.y}%`, transform: `scale(${s.backgroundZoom / 100}) scaleX(${s.backgroundMirror ? -1 : 1})` }} />}
        <span className="vc-saruteki-translate-media-marker" style={{ left: `${position.x}%`, top: `${position.y}%` }} aria-hidden="true">+</span>
    </div></div>;
}

export function CustomBackgroundControls() {
    const s = settings.use(keys);
    const t = mediaText(s.uiLanguage);
    const extra = mediaExtras(s.uiLanguage);
    const { media, failed } = useMedia();
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<"" | "saved" | "removed" | "invalid" | "error" | "favoriteSaved" | "favoriteLimit">("");
    const statusText = status === "favoriteSaved" ? extra.saved : status === "favoriteLimit" ? extra.limit : status ? t[status] : failed ? t.error : "";
    const [favorites, setFavorites] = useState<BackgroundFavorite[]>([]);
    const [favoriteName, setFavoriteName] = useState("");
    const [layoutOpen, setLayoutOpen] = useState(false);
    useEffect(() => {
        let mounted = true;
        const load = () => { void favoriteStorage("list").then(list => { if (mounted) setFavorites(list); }).catch(() => { if (mounted) setStatus("error"); }); };
        load(); window.addEventListener(mediaChanged, load);
        return () => { mounted = false; window.removeEventListener(mediaChanged, load); };
    }, [t.error]);
    const ensurePoster = async () => {
        if (!media || media.poster || (!media.blob.type.startsWith("video/") && media.blob.type !== "image/gif")) return;
        const poster = await checkDecoding(new File([media.blob], media.name, { type: media.blob.type }));
        if (poster) { await mediaStorage("write", { ...media, poster }); window.dispatchEvent(new Event(mediaChanged)); }
    };
    const favoriteAction = async (action: "save" | "use" | "delete", favorite?: BackgroundFavorite) => {
        setBusy(true); setStatus("");
        try {
            if (action === "save" && media) {
                const preferences: BackgroundFavorite["preferences"] = {};
                for (const key of BACKGROUND_PRESET_KEYS) { const value = settings.store[key]; if (value !== undefined) preferences[key] = value; }
                await favoriteStorage("save", { id: crypto.randomUUID(), name: (favoriteName.trim() || media.name).slice(0, 80), media, preferences });
                setFavoriteName(""); setStatus("favoriteSaved");
            }
            if (action === "use" && favorite) {
                await mediaStorage("write", favorite.media);
                for (const key of BACKGROUND_PRESET_KEYS) if (favorite.preferences[key] !== undefined) Reflect.set(settings.store, key, favorite.preferences[key]);
                settings.store.customBackgroundEnabled = true;
            }
            if (action === "delete" && favorite) await favoriteStorage("delete", undefined, favorite.id);
            window.dispatchEvent(new Event(mediaChanged));
        } catch (error) { setStatus(error instanceof Error && error.message === "FavoritesLimit" ? "favoriteLimit" : "error"); }
        finally { setBusy(false); }
    };
    const change = async (remove = false) => {
        setBusy(true); setStatus("");
        try {
            if (remove) { await mediaStorage("delete"); settings.store.customBackgroundEnabled = false; setStatus("removed"); }
            else {
                const file = await chooseMediaFile();
                if (!file) return;
                if (!validateMedia(file)) { setStatus("invalid"); return; }
                const poster = await checkDecoding(file);
                await mediaStorage("write", { name: file.name, blob: file, poster });
                settings.store.customBackgroundEnabled = true;
                setStatus("saved");
            }
            window.dispatchEvent(new Event(mediaChanged));
        } catch { setStatus("error"); }
        finally { setBusy(false); }
    };
    return <details className="vc-saruteki-translate-media-settings" open={s.backgroundSettingsVisible} onToggle={event => { if (settings.store.backgroundSettingsVisible !== event.currentTarget.open) settings.store.backgroundSettingsVisible = event.currentTarget.open; }}>
        <summary>{t.customize}</summary>
        <Heading tag="h5">{t.title}</Heading><Paragraph size="xs">{t.description}</Paragraph>
        <div className="vc-saruteki-translate-media-actions"><Button size="small" disabled={busy} onClick={() => void change()}><span className="vc-saruteki-translate-media-button-icon" aria-hidden="true">↑</span>{busy ? t.importing : t.importLabel}</Button><Button size="small" variant="secondary" disabled={busy || !media} onClick={() => void change(true)}><span className="vc-saruteki-translate-media-button-icon" aria-hidden="true">×</span>{t.remove}</Button></div>
        <div className="vc-saruteki-translate-media-file-card">
            <Paragraph className="vc-saruteki-translate-media-filename" size="xs">{media?.name ?? t.empty}</Paragraph>
            <div className="vc-saruteki-translate-media-file-footer">
                <Button size="small" variant="secondary" disabled={!media || !s.customBackgroundEnabled} onClick={() => window.dispatchEvent(new Event(backgroundPreviewEvent))}><span className="vc-saruteki-translate-media-button-icon" aria-hidden="true">▷</span>{extra.preview}</Button>
                {statusText && <div className="vc-saruteki-translate-media-status" role="status">{statusText}</div>}
            </div>
        </div>
        <div className="vc-saruteki-translate-media-toggle-stack">
        <FormSwitch title={t.enabled} description={t.scope} value={s.customBackgroundEnabled} disabled={!media} onChange={value => settings.store.customBackgroundEnabled = value} />
        <FormSwitch title={t.playback} description={t.playbackHint} value={s.backgroundPlayback} onChange={value => settings.store.backgroundPlayback = value} />
        <FormSwitch title={extra.economy} description={extra.economyHint} value={s.backgroundEconomy} disabled={busy} onChange={value => {
            if (!value) { settings.store.backgroundEconomy = false; return; }
            setBusy(true); void ensurePoster().then(() => { settings.store.backgroundEconomy = true; }).catch(() => setStatus("error")).finally(() => setBusy(false));
        }} />
        </div>
        <div className="vc-saruteki-translate-media-loop">
            {([ ["backgroundLoopStart", extra.start], ["backgroundLoopEnd", extra.end] ] as const).map(([key, label]) => <label key={key}>{label}<input type="number" aria-label={label} min={0} max={86400} step={0.1} value={s[key]} onChange={event => settings.store[key] = Math.max(0, Math.min(86400, Number(event.target.value) || 0))} /></label>)}
        </div>
        <Paragraph size="xs">{extra.loopHint}</Paragraph>
        {s.backgroundLoopEnd > 0 && s.backgroundLoopEnd <= s.backgroundLoopStart + 0.2 && <div role="alert">{extra.invalidRange}</div>}
        {([ ["backgroundBrightness", t.brightness, 20, 100, "%"], ["backgroundBlur", t.blur, 0, 20, "px"], ["backgroundOpacity", t.opacity, 40, 100, "%"] ] as const).map(([key, label, min, max, unit]) => <label key={key} className="vc-saruteki-translate-media-range"><span>{label}<span>{s[key]} {unit}</span></span><input type="range" aria-label={label} min={min} max={max} value={s[key]} onChange={event => settings.store[key] = Number(event.target.value)} /></label>)}
        <details className="vc-saruteki-translate-media-layout" open={layoutOpen} onToggle={event => {
            const { open } = event.currentTarget; setLayoutOpen(open);
            if (open) void ensurePoster().catch(() => setStatus("error"));
        }}>
            <summary>{t.framing}</summary><Paragraph size="xs">{t.layoutHint}</Paragraph>
            <SearchableSelect aria-label={t.framing} value={s.backgroundFit} options={[{ value: "cover", label: t.cover }, { value: "contain", label: t.contain }, { value: "fill", label: t.fill }]} onChange={value => settings.store.backgroundFit = value} />
            {layoutOpen && media && <PlacementPreview media={media} />}
            <div className="vc-saruteki-translate-media-anchors" role="group" aria-label={t.framing}>
                {t.anchors.map((label, index) => <Button key={label} variant="none" size="small" aria-label={label} title={label} aria-pressed={s.backgroundX === (index % 3) * 50 && s.backgroundY === Math.floor(index / 3) * 50} onClick={() => { settings.store.backgroundX = (index % 3) * 50; settings.store.backgroundY = Math.floor(index / 3) * 50; }}>{["↖", "↑", "↗", "←", "•", "→", "↙", "↓", "↘"][index]}</Button>)}
            </div>
            {([ ["backgroundX", t.horizontal, 0, 100, 1, "%"], ["backgroundY", t.vertical, 0, 100, 1, "%"], ["backgroundZoom", t.zoom, 100, 250, 1, "%"], ["backgroundSpeed", t.speed, 0.25, 2, 0.25, "×"] ] as const).map(([key, label, min, max, step, unit]) => <label key={key} className="vc-saruteki-translate-media-range"><span>{label}<span>{s[key]} {unit}</span></span><input type="range" aria-label={label} min={min} max={max} step={step} value={s[key]} onChange={event => settings.store[key] = Number(event.target.value)} /></label>)}
            <FormSwitch title={t.mirror} description={t.mirrorHint} value={s.backgroundMirror} onChange={value => settings.store.backgroundMirror = value} />
            <Button size="small" variant="secondary" onClick={() => { settings.store.backgroundFit = "cover"; settings.store.backgroundX = 50; settings.store.backgroundY = 50; settings.store.backgroundZoom = 100; settings.store.backgroundMirror = false; }}>{t.reset}</Button>
        </details>
        <details className="vc-saruteki-translate-media-favorites"><summary>{extra.favorites} · {favorites.length}/8</summary><Paragraph size="xs">{extra.limits}</Paragraph>
            <label>{extra.name}<input aria-label={extra.name} type="text" maxLength={80} value={favoriteName} onChange={event => setFavoriteName(event.target.value)} /></label>
            <Button size="small" disabled={busy || !media} onClick={() => void favoriteAction("save")}>{extra.save}</Button>
            {!favorites.length && <Paragraph size="xs">{extra.empty}</Paragraph>}
            {favorites.map(favorite => <div key={favorite.id} className="vc-saruteki-translate-favorite-row"><span>{favorite.name}</span><Button size="small" disabled={busy} onClick={() => void favoriteAction("use", favorite)}>{extra.use}</Button><Button size="small" variant="secondary" disabled={busy} onClick={() => void favoriteAction("delete", favorite)}>{extra.remove}</Button></div>)}
        </details>
    </details>;
}

export function CustomBackground() {
    const s = settings.use(keys);
    const { media } = useMedia(s.customBackgroundEnabled);
    const [source, setSource] = useState<{ media: CustomMedia; url: string; economy: boolean; }>();
    const [visible, setVisible] = useState(!document.hidden);
    const [failed, setFailed] = useState(false);
    const video = useRef<HTMLVideoElement>(null);
    const url = source && source.media === media && source.economy === s.backgroundEconomy ? source.url : undefined;
    const currentUrl = useRef<string | undefined>(undefined);
    currentUrl.current = url;
    useEffect(() => {
        setFailed(false);
        if (!media) { setSource(undefined); return; }
        const next = URL.createObjectURL(s.backgroundEconomy && media.poster ? media.poster : media.blob);
        setSource({ media, url: next, economy: s.backgroundEconomy });
        return () => URL.revokeObjectURL(next);
    }, [media, s.backgroundEconomy]);
    useEffect(() => {
        const update = () => setVisible(!document.hidden);
        document.addEventListener("visibilitychange", update);
        return () => document.removeEventListener("visibilitychange", update);
    }, []);
    useEffect(() => {
        const player = video.current;
        if (!player) return;
        player.playbackRate = s.backgroundSpeed;
        const range = videoRange(player.duration, s.backgroundLoopStart, s.backgroundLoopEnd);
        if (player.readyState && (player.currentTime < range.start || player.currentTime >= range.end)) player.currentTime = range.start;
        if (s.backgroundPlayback && visible && !s.backgroundEconomy) void player.play().catch(() => {});
        else player.pause();
        return () => player.pause();
    }, [url, s.backgroundPlayback, s.backgroundSpeed, s.backgroundLoopStart, s.backgroundLoopEnd, s.backgroundEconomy, visible]);
    if (!url || !media || !s.customBackgroundEnabled || failed) return null;
    const style = { filter: `brightness(${s.backgroundBrightness}%) blur(${s.backgroundBlur}px)` };
    const mediaStyle: CSSProperties = { objectFit: s.backgroundFit === "contain" ? "contain" : s.backgroundFit === "fill" ? "fill" : "cover", objectPosition: `${s.backgroundX}% ${s.backgroundY}%`, transformOrigin: "center", transform: `scale(${s.backgroundZoom / 100}) scaleX(${s.backgroundMirror ? -1 : 1})` };
    const enforceRange = (player: HTMLVideoElement) => { const range = videoRange(player.duration, s.backgroundLoopStart, s.backgroundLoopEnd); if (player.currentTime < range.start || player.currentTime >= range.end) player.currentTime = range.start; };
    const isVideo = media.blob.type.startsWith("video/") && !(s.backgroundEconomy && media.poster);
    if (s.backgroundEconomy && media.blob.type === "image/gif" && !media.poster) return null;
    return <div className="vc-saruteki-translate-custom-background" aria-hidden="true" style={style}>
        {isVideo ? <video key={url} ref={video} src={url} style={mediaStyle} muted loop playsInline preload="metadata" onLoadedMetadata={event => enforceRange(event.currentTarget)} onTimeUpdate={event => enforceRange(event.currentTarget)} onError={event => { if (event.currentTarget.src === currentUrl.current) setFailed(true); }} /> : visible && <img key={url} src={url} style={mediaStyle} alt="" onError={event => { if (event.currentTarget.src === currentUrl.current) setFailed(true); }} />}
    </div>;
}
