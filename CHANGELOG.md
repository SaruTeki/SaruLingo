# Changelog

## 1.0.7

Silksong theme and slider fix.

- A new Silksong theme: crimson silk, bell gold and ivory on a dark lacquer background, with a Hornet mask in the profile card and on the theme swatch. It follows Hollow Knight in the theme picker; the plugin now has 22 themes.
- Background sliders for brightness, blur, opacity, horizontal and vertical position, zoom and speed stay inside their card. The base slider rule uses border-box without outer margin, and the Silksong and Hollow Knight field styles no longer apply to range inputs.
- README, guide and installer text list 22 themes. The Silksong mask artwork is credited in NOTICE.md.
- The installer, guide header and plugin show version 1.0.7. Settings, profiles and glossary are kept.

## 1.0.6

Embed translation and installer clean-up.

- Every embed with a title, a description or fields is translated: link previews, videos, articles and bot embeds. Forwarded embeds are included.
- The right-click entry "Translate embeds" stays visible when automatic embed translation is on.
- The settings card keeps its 19 px side margins. In the Hollow Knight theme, the version block no longer touches the black frame.
- The installer no longer patches `src/plugins/_api/chatButtons.ts`. It cannot leave a modified file that blocks the next `git pull`.
- New tests cover message text, the channel index and the glossary cache.
- The installer, guide header and plugin show version 1.0.6. Settings, profiles and glossary are kept.

## 1.0.5

Hollow Knight theme and translation fixes.

- A new Hollow Knight theme: cavern black, bone white and pale soul blue, with a glowing mask, themed cards, buttons and tabs.
- The Manual/Automatic control writes to the selected profile. The active button is visible and its text is no longer clipped.
- Switch rows use clean dividers instead of cramped frames. The switches stay visible on narrow panels.
- A missing DeepL API key or a used-up quota uses Google Translate for that translation only. The selected provider stays DeepL, and a warning says so in the five interface languages.
- Less repeated work: the glossary is parsed once and cached, translation keys are memoized, and the chat button uses one settings subscription.
- The installer, guide header and plugin show version 1.0.5. Settings, profiles and glossary are kept.

## 1.0.4

Linux packaging and release page update.

- The release workflow builds the Linux archive, checks the `install.sh` line endings and attaches it with the Windows files.
- The release page shows the Windows and Linux packages, sizes and steps in one table.
- The Linux README uses archive names that do not depend on the version.
- The guide images use WebP. The guide drops from 19.1 MB to 4.2 MB, and the Windows ZIP from 14.9 MB to 3.7 MB.
- The installer, guide header and plugin show version 1.0.4. Settings, profiles and glossary are kept.

## 1.0.3

Update and lifecycle release.

- SaruLingo shows its version in the settings header and checks the latest GitHub release once a day. One notification appears for each new version. The check uses a 24-hour cache and stays silent when offline.
- The installer shows the installed version and the package version before a SaruLingo update. Settings, profiles and glossary are kept.
- New installer actions: Uninstall SaruLingo and Restore the last backup. Both rebuild the mod and keep other plugins.
- New interface and installer strings are available in French, English, German, Spanish and Brazilian Portuguese.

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
