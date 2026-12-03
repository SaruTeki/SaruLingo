/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { InterfaceLanguage } from "./messages";

export function LanguageFlag({ language }: { language: InterfaceLanguage; }) {
    return <svg width="26" height="18" viewBox="0 0 30 20" aria-hidden="true" focusable="false" style={{ borderRadius: 3, display: "block" }}>
        {language === "fr" && <><path fill="#fff" d="M0 0h30v20H0z" /><path fill="#002395" d="M0 0h10v20H0z" /><path fill="#ed2939" d="M20 0h10v20H20z" /></>}
        {language === "en" && <><path fill="#012169" d="M0 0h30v20H0z" /><path stroke="#fff" strokeWidth="5" d="m0 0 30 20M30 0 0 20" /><path stroke="#c8102e" strokeWidth="2" d="m0 0 30 20M30 0 0 20" /><path stroke="#fff" strokeWidth="7" d="M15 0v20M0 10h30" /><path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30" /></>}
        {language === "de" && <><path fill="#ffce00" d="M0 0h30v20H0z" /><path fill="#d00" d="M0 0h30v13.333H0z" /><path fill="#111" d="M0 0h30v6.667H0z" /></>}
        {language === "es" && <><path fill="#aa151b" d="M0 0h30v20H0z" /><path fill="#f1bf00" d="M0 5h30v10H0z" /></>}
        {language === "pt-BR" && <><path fill="#009b3a" d="M0 0h30v20H0z" /><path fill="#ffdf00" d="m15 2 12 8-12 8L3 10z" /><circle fill="#002776" cx="15" cy="10" r="5" /><path fill="none" stroke="#fff" strokeWidth="1.2" d="M10.2 8.6q5-1 9.5 3" /><circle fill="#fff" cx="14" cy="12" r=".4" /><circle fill="#fff" cx="17" cy="13" r=".4" /></>}
    </svg>;
}
