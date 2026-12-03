/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const paths = {
    thread: "M4 4h16v12H9l-5 4V4m4 4h8m-8 4h5",
 translation: "M4 5h12M10 3v2c0 7-3 10-7 12m3-9c1 4 4 7 8 9m0 4 5-13 5 13m-8-4h6",
 quick: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
 channels: "M9 3 6 21M18 3l-3 18M3 9h19M2 15h19",
 words: "m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z",
 preview: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12m13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0",
 profiles: "M4 21v-3c0-5 16-5 16 0v3zM16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0",
 appearance: "M12 3a9 9 0 1 0 0 18h2c3 0 3-4 0-4-2 0-2-3 1-3h3c5 0 3-11-6-11M7 8h.01M12 6h.01M17 8h.01M6 13h.01",
 gear: "m9 3-.7 3-2 .8L3.6 6 2 9l2.4 2v2L2 15l1.6 3 2.7-.8 2 .8.7 3h6l.7-3 2-.8 2.7.8 1.6-3-2.4-2v-2L22 9l-1.6-3-2.7.8-2-.8L15 3zM16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0",
 globe: "M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18",
 search: "M15 15l6 6M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0",
 up: "m5 15 7-7 7 7"
};
export function PanelIcon({ name }: { name: keyof typeof paths; }) {
 return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
