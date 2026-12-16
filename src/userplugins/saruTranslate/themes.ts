/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { CSSProperties } from "react";


export const themes = [
    { id: "cyberpunk", names: ["Cyberpunk", "Cyberpunk", "Cyberpunk", "Cyberpunk", "Cyberpunk"], colors: ["#ae5bff", "#7357fa", "#ff49c5", "#35dfef"], surface: "#13101f", radius: "12px", pattern: "linear-gradient(130deg, #281052, #40123a 55%, #06343b)", glow: "18px" },
    { id: "aurora", names: ["Aurore boréale", "Aurora", "Polarlicht", "Aurora boreal", "Aurora boreal"], colors: ["#59e6c5", "#317e92", "#a78bfa", "#8bf1e0"], surface: "#0d1f24", radius: "20px", pattern: "radial-gradient(ellipse at 10% 0%, #205953, transparent 65%), linear-gradient(145deg, #122b34, #31204a)", glow: "14px" },
    { id: "ocean", names: ["Océan", "Ocean", "Ozean", "Océano", "Oceano"], colors: ["#49baff", "#126ca7", "#37dacd", "#7de7ff"], surface: "#0b2030", radius: "16px", pattern: "repeating-radial-gradient(ellipse at 100% 160%, transparent 0 30px, #77dfff12 31px 32px), linear-gradient(150deg, #0d4671, #093539)", glow: "8px" },
    { id: "forest", names: ["Forêt", "Forest", "Wald", "Bosque", "Floresta"], colors: ["#91c478", "#3e7545", "#d0ba7a", "#b5d7a1"], surface: "#172119", radius: "14px", pattern: "radial-gradient(ellipse at 90% 10%, #435a2e, transparent 70%), linear-gradient(120deg, #1a3024, #252b1b)", glow: "0px" },
    { id: "sunset", names: ["Coucher de soleil", "Sunset", "Sonnenuntergang", "Atardecer", "Pôr do sol"], colors: ["#ffa66b", "#bc584e", "#ef7baf", "#ffd38f"], surface: "#281923", radius: "18px", pattern: "linear-gradient(170deg, #4b285b, #a74655 68%, #b77443)", glow: "9px" },
    { id: "volcano", names: ["Volcan", "Volcano", "Vulkan", "Volcán", "Vulcão"], colors: ["#ff735c", "#9c302a", "#ffbd59", "#ffd084"], surface: "#241312", radius: "8px", pattern: "repeating-linear-gradient(125deg, transparent 0 30px, #ff8c2910 31px 32px), linear-gradient(120deg, #351212, #6c2614)", glow: "16px" },
    { id: "midnight", names: ["Minuit", "Midnight", "Mitternacht", "Medianoche", "Meia-noite"], colors: ["#99a9ff", "#47598d", "#b5a3df", "#c6d0ff"], surface: "#111623", radius: "12px", pattern: "radial-gradient(circle at 85% 25%, #cbd5ff66 0 1px, transparent 2px), radial-gradient(circle at 70% 65%, #cbd5ff55 0 1px, transparent 2px), linear-gradient(140deg, #141b35, #24203c)", glow: "5px" },
    { id: "hollowknight", names: ["Hollow Knight", "Hollow Knight", "Hollow Knight", "Hollow Knight", "Hollow Knight"], colors: ["#f2efe4", "#071320", "#8fe9ff", "#5a7d96"], surface: "#02050a", radius: "4px", pattern: "radial-gradient(circle at 18% 22%, #c9f6ff2e 0 1px, transparent 2px), radial-gradient(circle at 72% 38%, #8fe9ff1f 0 1px, transparent 2px), radial-gradient(ellipse at 70% 115%, #241a3899, transparent 62%), radial-gradient(ellipse at 20% -10%, #0b2b3faa, transparent 60%), linear-gradient(160deg, #06101a, #02050a 60%, #05080d)", glow: "16px" },
    { id: "silksong", names: ["Silksong", "Silksong", "Silksong", "Silksong", "Silksong"], colors: ["#e8493e", "#6b1a22", "#e6b45c", "#f5ecdc"], surface: "#12070a", radius: "10px", pattern: "radial-gradient(circle at 16% 24%, #f3c46b38 0 1px, transparent 2px), radial-gradient(circle at 82% 30%, #e8493e33 0 1px, transparent 2px), radial-gradient(ellipse at 78% 112%, #7e1c2b99, transparent 62%), radial-gradient(ellipse at 18% -10%, #c98b3640, transparent 58%), linear-gradient(160deg, #1b0b10, #0d0507 58%, #16090c)", glow: "16px" },
    { id: "pastel", names: ["Pastel", "Pastel", "Pastell", "Pastel", "Pastel"], colors: ["#b6a9ea", "#80749e", "#e8b6c8", "#b6dbd2"], surface: "#282532", radius: "24px", pattern: "linear-gradient(125deg, #514767, #654f61 55%, #415d58)", glow: "0px" },
    { id: "sakura", names: ["Sakura", "Sakura", "Sakura", "Sakura", "Sakura"], colors: ["#f3a3ca", "#a4537f", "#daacf1", "#ffcadc"], surface: "#281b29", radius: "22px", pattern: "radial-gradient(ellipse at 85% 0%, #cc84a344, transparent 60%), linear-gradient(140deg, #4c2440, #32223e)", glow: "6px" },
    { id: "retro", names: ["Rétro", "Retro", "Retro", "Retro", "Retrô"], colors: ["#f1b85b", "#866123", "#d7a46b", "#fce1a3"], surface: "#211e16", radius: "4px", pattern: "repeating-linear-gradient(0deg, #0002 0 1px, transparent 1px 4px), linear-gradient(125deg, #3f301b, #2a2418)", glow: "3px" },
    { id: "mono", names: ["Monochrome", "Monochrome", "Monochrom", "Monocromo", "Monocromático"], colors: ["#c0c4ce", "#626874", "#a4aab4", "#e2e5eb"], surface: "#1c1e22", radius: "6px", pattern: "linear-gradient(115deg, #292c32, #202227)", glow: "0px" },
    { id: "glass", names: ["Verre", "Glass", "Glas", "Cristal", "Vidro"], colors: ["#9dd8f2", "#527a9d", "#ccb5f4", "#d7f6ff"], surface: "#17263ac9", radius: "20px", pattern: "radial-gradient(ellipse at 0% 0%, #84cae844, transparent 70%), linear-gradient(130deg, #233a5099, #3f2e5799)", glow: "12px" },
    { "id":"synthwave","names":["Synthwave","Synthwave","Synthwave","Synthwave","Synthwave"],"colors":["#f769ec","#6223b5","#ff9d59","#52e9ff"],"surface":"#211029","radius":"10px","pattern":"repeating-linear-gradient(0deg, transparent 0 18px, #ff75de22 19px 20px), linear-gradient(165deg, #421073, #9e376c 70%, #bc7135)","glow":"18px" },
    { "id":"nebula","names":["Nébuleuse","Nebula","Nebel","Nebulosa","Nebulosa"],"colors":["#b890fa","#623e9d","#e08db9","#b6c7ff"],"surface":"#1c152e","radius":"18px","pattern":"radial-gradient(ellipse at 30% 30%, #6d408c, transparent 65%), radial-gradient(ellipse at 80% 80%, #304f8d, #241735)","glow":"14px" },
    { "id":"lagoon","names":["Lagon","Lagoon","Lagune","Laguna","Lagoa"],"colors":["#6de6ce","#197e7b","#a3d8ef","#b4f6e5"],"surface":"#112a2b","radius":"22px","pattern":"linear-gradient(140deg, #1b5968, #2b7366 65%, #2d5245)","glow":"5px" },
    { "id":"mint","names":["Menthe","Mint","Minze","Menta","Menta"],"colors":["#b3e0bc","#5c977d","#bcd6b0","#d8f1d5"],"surface":"#202e29","radius":"20px","pattern":"radial-gradient(ellipse at 0% 0%, #8ccab533, transparent 60%), linear-gradient(145deg, #3c6455, #344c40)","glow":"0px" },
    { "id":"desert","names":["Désert","Desert","Wüste","Desierto","Deserto"],"colors":["#e5bd83","#9d7041","#e0a28e","#f6dab5"],"surface":"#2c251e","radius":"16px","pattern":"repeating-radial-gradient(ellipse at 80% 160%, transparent 0 32px, #ffe0af18 33px 35px), linear-gradient(140deg, #5b4530, #7e5840)","glow":"0px" },
    { "id":"cherry","names":["Cerise","Cherry","Kirsche","Cereza","Cereja"],"colors":["#f486a4","#973a5a","#ec7797","#ffc5cf"],"surface":"#2b1420","radius":"14px","pattern":"radial-gradient(circle at 90% 15%, #ef779b33, transparent 60%), linear-gradient(145deg, #542039, #7c2944)","glow":"8px" },
    { "id":"ice","names":["Glacier","Glacier","Gletscher","Glaciar","Geleira"],"colors":["#c7e3f6","#6d99b6","#cdd7ed","#ecf7ff"],"surface":"#1d2b36","radius":"10px","pattern":"repeating-linear-gradient(125deg, transparent 0 32px, #ecf7ff14 33px 34px), linear-gradient(145deg, #375064, #486478)","glow":"3px" },
    { "id":"carbon","names":["Carbone","Carbon","Carbon","Carbono","Carbono"],"colors":["#a4acb9","#454c5b","#838e9f","#c5cdd9"],"surface":"#171a20","radius":"4px","pattern":"repeating-linear-gradient(135deg, #ffffff06 0 2px, transparent 2px 6px), linear-gradient(145deg, #2a303a, #171d25)","glow":"0px" }
] as const;

export const orderedThemes = ["cyberpunk", "synthwave", "nebula", "midnight", "hollowknight", "silksong", "ocean", "ice", "glass", "lagoon", "aurora", "mint", "forest", "desert", "retro", "sunset", "volcano", "cherry", "sakura", "pastel", "mono", "carbon"].map(id => themes.find(theme => theme.id === id)).filter((theme): theme is typeof themes[number] => !!theme);

export function getTheme(id: string | undefined) {
    return themes.find(theme => theme.id === id) ?? themes[0];
}

export function themeLabel(theme: typeof themes[number], locale: string | undefined) {
    return theme.names[Math.max(0, ["fr", "en", "de", "es", "pt-BR"].indexOf(locale ?? "fr"))];
}

export function themeStyle(id: string | undefined): CSSProperties {
    const theme = getTheme(id);
    return {
        "--saru-violet": theme.colors[0], "--saru-blue": theme.colors[1], "--saru-pink": theme.colors[2], "--saru-cyan": theme.colors[3],
        "--saru-strip": `linear-gradient(100deg, ${theme.colors[1]}, color-mix(in srgb, ${theme.colors[0]} 65%, #000) 52%, color-mix(in srgb, ${theme.colors[2]} 60%, #000))`,
        "--saru-surface": theme.surface, "--saru-hero": theme.pattern, "--saru-radius": theme.radius,
        "--saru-glow": `0 0 ${theme.glow} color-mix(in srgb, ${theme.colors[0]} 24%, transparent)`
    } as CSSProperties;
}
