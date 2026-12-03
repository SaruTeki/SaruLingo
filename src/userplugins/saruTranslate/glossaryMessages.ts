/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const messages = {
  "fr": {
    "everywhere": "Partout",
    "selected": "Serveurs choisis",
    "scope": "Appliquer cette règle",
    "search": "Rechercher un serveur…",
    "hint": "Glossaire commun à tous les serveurs et aux messages privés.",
    "specificHint": "Une règle limitée à un serveur passe avant la règle commune du même terme et de la même langue.",
    "edit": "Modifier",
    "cancel": "Annuler",
    "empty": "Choisis au moins un serveur.",
    "dm": "Messages privés",
    "server": "Serveur",
    "limit": "La limite du glossaire est atteinte.",
    "migration": "Les anciens glossaires dépassent la limite commune. Ils sont conservés et restent utilisés ; exporte une sauvegarde avant de les réduire.",
    "shared": "Les mots protégés et le glossaire sont communs. Les restrictions aux serveurs sont conservées dans le fichier.",
    "reviewSaved": "Règle enregistrée dans le glossaire commun."
  },
  "en": {
    "everywhere": "Everywhere",
    "selected": "Selected servers",
    "scope": "Apply this rule",
    "search": "Search servers…",
    "hint": "One glossary shared across servers and direct messages.",
    "specificHint": "A server-specific rule overrides the shared rule for the same term and target language.",
    "edit": "Edit",
    "cancel": "Cancel",
    "empty": "Choose at least one server.",
    "dm": "Direct messages",
    "server": "Server",
    "limit": "The glossary limit has been reached.",
    "migration": "Legacy glossaries exceed the shared limit. They are preserved and remain active; export a backup before reducing them.",
    "shared": "Protected words and glossary are shared. Server restrictions are preserved in the file.",
    "reviewSaved": "Rule saved in the shared glossary."
  },
  "de": {
    "everywhere": "Überall",
    "selected": "Gewählte Server",
    "scope": "Diese Regel anwenden",
    "search": "Server suchen…",
    "hint": "Ein gemeinsames Glossar für Server und Direktnachrichten.",
    "specificHint": "Eine Serverregel hat für denselben Begriff und dieselbe Zielsprache Vorrang vor der gemeinsamen Regel.",
    "edit": "Bearbeiten",
    "cancel": "Abbrechen",
    "empty": "Wähle mindestens einen Server.",
    "dm": "Direktnachrichten",
    "server": "Server",
    "limit": "Die Glossargrenze ist erreicht.",
    "migration": "Alte Glossare überschreiten die gemeinsame Grenze. Sie bleiben erhalten und aktiv. Exportiere vor dem Kürzen ein Backup.",
    "shared": "Geschützte Wörter und Glossar sind gemeinsam. Serverbeschränkungen bleiben in der Datei erhalten.",
    "reviewSaved": "Regel im gemeinsamen Glossar gespeichert."
  },
  "es": {
    "everywhere": "En todas partes",
    "selected": "Servidores elegidos",
    "scope": "Aplicar esta regla",
    "search": "Buscar servidores…",
    "hint": "Un glosario común para servidores y mensajes directos.",
    "specificHint": "Una regla específica de servidor tiene prioridad para el mismo término e idioma de destino.",
    "edit": "Editar",
    "cancel": "Cancelar",
    "empty": "Elige al menos un servidor.",
    "dm": "Mensajes directos",
    "server": "Servidor",
    "limit": "Se ha alcanzado el límite del glosario.",
    "migration": "Los glosarios antiguos superan el límite común. Se conservan y siguen activos; exporta una copia antes de reducirlos.",
    "shared": "Las palabras protegidas y el glosario son comunes. Las restricciones de servidor se conservan en el archivo.",
    "reviewSaved": "Regla guardada en el glosario común."
  },
  "pt-BR": {
    "everywhere": "Em todo lugar",
    "selected": "Servidores escolhidos",
    "scope": "Aplicar esta regra",
    "search": "Pesquisar servidores…",
    "hint": "Um glossário compartilhado por servidores e mensagens diretas.",
    "specificHint": "Uma regra específica de servidor tem prioridade para o mesmo termo e idioma de destino.",
    "edit": "Editar",
    "cancel": "Cancelar",
    "empty": "Escolha pelo menos um servidor.",
    "dm": "Mensagens diretas",
    "server": "Servidor",
    "limit": "O limite do glossário foi atingido.",
    "migration": "Os glossários antigos ultrapassam o limite comum. Eles são preservados e continuam ativos; exporte um backup antes de reduzi-los.",
    "shared": "Palavras protegidas e glossário são compartilhados. As restrições de servidor são preservadas no arquivo.",
    "reviewSaved": "Regra salva no glossário compartilhado."
  }
};
export const glossaryText = (locale: string | undefined) => messages[locale as keyof typeof messages] ?? messages.en;
