/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export function unifiedText(locale: string | undefined) {
 const rows: Record<string,string[]> = {
 fr: ["Configurer", "Les réglages et les salons de ce serveur, au même endroit.", "Salons de", "Personnalise un salon ou conserve les réglages du serveur.", "Réglages du serveur", "Traduction ignorée", "Par défaut : vers", "Enregistré automatiquement", "Ouvrir les réglages", "Mes messages :", "Messages reçus :"],
 en: ["Configure", "Server settings and channels, together in one place.", "Channels in", "Customize a channel or keep the server settings.", "Server settings", "Translation paused", "Default: into", "Saved automatically", "Open settings", "My messages:", "Incoming messages:"],
 de: ["Konfigurieren", "Servereinstellungen und Kanäle an einem Ort.", "Kanäle von", "Passe einen Kanal an oder behalte die Servereinstellungen.", "Servereinstellungen", "Übersetzung pausiert", "Standard: nach", "Automatisch gespeichert", "Einstellungen öffnen", "Meine Nachrichten:", "Empfangene Nachrichten:"],
 es: ["Configurar", "Los ajustes y canales del servidor, en un mismo lugar.", "Canales de", "Personaliza un canal o conserva los ajustes del servidor.", "Ajustes del servidor", "Traducción pausada", "Por defecto: al", "Guardado automáticamente", "Abrir ajustes", "Mis mensajes:", "Mensajes recibidos:"],
 "pt-BR": ["Configurar", "Configurações e canais do servidor, no mesmo lugar.", "Canais de", "Personalize um canal ou mantenha as configurações do servidor.", "Configurações do servidor", "Tradução pausada", "Padrão: para", "Salvo automaticamente", "Abrir configurações", "Minhas mensagens:", "Mensagens recebidas:"]
 };
 const [configure, hint, channels, description, inherited, ignored, defaultTarget, saved, open, sent, received] = rows[locale ?? "fr"] ?? rows.fr;
 const globalWords = ({ fr: "Liste commune à tous les serveurs et messages privés.", en: "Shared across all servers and direct messages.", de: "Gemeinsame Liste für alle Server und Direktnachrichten.", es: "Lista común para todos los servidores y mensajes directos.", "pt-BR": "Lista compartilhada entre todos os servidores e mensagens diretas." } as Record<string, string>)[locale ?? "fr"] ?? "Shared across all servers and direct messages.";
 return { globalWords, configure, hint, channels, description, inherited, ignored, defaultTarget, saved, open, sent, received };
}
