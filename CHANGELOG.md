# Changelog

## 1.0.2

Simplified the installer compatibility check for Discord 1.0.9271.

- The installer has a shorter chatButtons source repair. It keeps the same fix and the same backup.
- Existing settings, profiles and glossary are kept.

## 1.0.1

Installer compatibility update for Discord 1.0.9271.

- The installer now applies the Equicord/Vencord `ChatInputButtonAPI` fix (`find: '"sticker"))'`) to an older local source before building. This keeps the SaruLingo button in the Discord message box after the Discord 1.0.9271 update.
- Existing settings, profiles and glossary are kept.

## 1.0.0

Initial GitHub distribution of SaruLingo.

- Equicord/Vencord support and graphical Windows installer for Stable, Canary and PTB.
- Five interface and installer languages.
- Manual and automatic translation, draft undo and optional pre-send comparison.
- Global protected words and a shared glossary with multi-server overrides and legacy migration.
- Channel/person rules, forum and thread inheritance.
- Vocabulary sharing with conflict-preserving imports.
- Visibility-aware incoming queue and bounded temporary translation cache.
- Themes, optional compact mode and local custom backgrounds.
- Five-language illustrated offline guide.
