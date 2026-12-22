<p align="center">
  <img src="installer/Brand.png" alt="SaruLingo logo" width="90">
</p>
<h1 align="center">SaruLingo</h1>
<p align="center"><strong>Translate your world. Keep your words.</strong></p>
<p align="center">A customizable translation plugin for Equicord and Vencord.</p>
<p align="center">
  <a href="https://github.com/SaruTeki/SaruLingo/releases/latest"><img src="https://img.shields.io/github/v/release/SaruTeki/SaruLingo?style=flat-square&label=release&color=5865F2" alt="Latest release"></a>
  <a href="https://github.com/SaruTeki/SaruLingo/releases"><img src="https://img.shields.io/github/downloads/SaruTeki/SaruLingo/total?style=flat-square&label=downloads&color=5865F2" alt="Total downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/SaruTeki/SaruLingo?style=flat-square&color=5865F2" alt="License: GPL-3.0-or-later"></a>
  <img src="https://img.shields.io/badge/made%20for-Equicord%20%26%20Vencord-5865F2?style=flat-square" alt="Made for Equicord and Vencord">
</p>
<p align="center">
  <a href="https://github.com/SaruTeki/SaruLingo/releases">Download</a> ·
  <a href="https://saruteki.github.io/SaruLingo/">Website</a> ·
  <a href="#themes">Themes</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="BUILDING.md">Build from source</a>
</p>
<p align="center"><code>Windows</code> <code>Linux</code> <code>Discord · Canary · PTB</code> <code>FR · EN · DE · ES · PT-BR</code></p>

<p align="center">
  <img src="docs/guide/images/translation-en.webp?v=2" alt="SaruLingo English settings showing translation modes, provider and separate incoming and outgoing preferences" width="940">
</p>

SaruLingo brings translation into your Discord conversations, with control over **what gets translated, which language is used, and which words stay yours**.

Read incoming translations beneath messages, translate a draft before sending it, or enable automatic outgoing translation. Personalize the experience by server, channel or person, and keep a shared vocabulary across your communities.

> **New in 1.0.7** — the Silksong theme joins Hollow Knight in the 22-theme picker, and background sliders stay inside their card. See the [1.0.7 release notes](releases/v1.0.7.md).

**Created by SaruTeki_ · Discord ID: 282203638540009482**

## What you can do

| Conversations | Your vocabulary | Your interface |
| --- | --- | --- |
| Translate incoming messages and edited messages | Protect words and phrases globally | Choose from 22 themes |
| Translate drafts manually or automatically | Set preferred translations in a shared glossary | Enable an optional narrow compact layout |
| Undo a translated draft and review before sending | Apply exceptions to several selected servers | Add your own local image, GIF or video background |
| Customize server, channel, person and forum rules | Share vocabulary without replacing other settings | Use the interface and installer in five languages |

## One glossary. The right words, everywhere.

Add a preferred translation once and use it across servers and direct messages. Need different wording in a community? Limit an exception to **one or several servers**.

| Original term | Preferred English translation | Applies to |
| --- | --- | --- |
| `salon` | `channel` | Everywhere |
| `salon` | `lobby` | Selected gaming servers |

A server-specific rule takes priority over the shared rule. Protected words stay protected. Existing per-server glossaries are migrated with their server restrictions preserved, and a backup is saved first.

<p align="center">
  <img src="docs/guide/images/glossary-en.webp?v=2" alt="Shared glossary with Everywhere and Selected servers controls, search and an exception assigned to two servers" width="760">
</p>

## Themes

Pick the look of SaruLingo in **Appearance**. The **22 themes** range from Cyberpunk, Aurora and Ocean to **Silksong** and **Hollow Knight**. Themes change colors, borders, outlines and effects, and quick language buttons can stay neutral or follow the theme.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/guide/images/theme-silksong-en.webp?v=2"><img src="docs/guide/images/theme-silksong-en.webp?v=2" alt="SaruLingo appearance settings with the Silksong theme, gold outlines on dark lacquer and a Hornet mask in the profile card" width="440"></a>
      <h3>Silksong</h3>
      <p>Crimson silk, bell gold and ivory on a dark lacquer background, with a Hornet mask in the profile card and on the theme swatch.</p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/guide/images/theme-hollow-knight-en.webp?v=2"><img src="docs/guide/images/theme-hollow-knight-en.webp?v=2" alt="SaruLingo appearance settings with the Hollow Knight theme, pale blue outlines on cavern black and a glowing mask in the profile card" width="440"></a>
      <h3>Hollow Knight</h3>
      <p>Cavern black, bone white and pale soul blue, with a glowing mask in the profile card and on the theme swatch.</p>
    </td>
  </tr>
</table>

## Screenshots

The images below show the real plugin components in an isolated demonstration interface. Server names are fictional; appearance and dimensions can vary with Discord and your selected theme. Click a preview to see it at full size.

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Languages, one click away</h3>
      <p>Keep zero to four language buttons and choose the languages you actually use. Buttons follow the active conversation’s server profile.</p>
      <a href="docs/guide/images/buttons-en.webp?v=2"><img src="docs/guide/images/buttons-en.webp?v=2" alt="English language-button settings and chat bar preview" width="440"></a>
    </td>
    <td width="50%" valign="top">
      <h3>Channels, forums and threads</h3>
      <p>Search your channels, collapse forum groups and keep inherited settings unless a publication needs its own rule.</p>
      <a href="docs/guide/images/channels-en.webp?v=2"><img src="docs/guide/images/channels-en.webp?v=2" alt="English channel browser with a forum and its nested publication" width="440"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Make it your own</h3>
      <p>Pick a theme, keep quick buttons neutral or themed, and optionally customize a local background inside SaruLingo.</p>
      <a href="docs/guide/images/appearance-en.webp?v=2"><img src="docs/guide/images/appearance-en.webp?v=2" alt="SaruLingo appearance settings with 22 theme swatches, including the Hollow Knight and Silksong masks" width="440"></a>
    </td>
    <td width="50%" valign="top">
      <h3>A smaller space</h3>
      <p>Compact mode is optional. It uses a narrow panel, denser cards and side-by-side language controls.</p>
      <a href="docs/guide/images/compact-en.webp?v=2"><img src="docs/guide/images/compact-en.webp?v=2" alt="Optional narrow compact mode with English labels" width="300"></a>
    </td>
  </tr>
</table>

<details>
<summary><strong>See the pre-send comparison and glossary correction</strong></summary>

Compare the original and translation, edit the result and confirm when ready. Correct a glossary term directly from the review, choose where it applies, then translate again. Cancelling the review does not send the message.

<p align="center"><img src="docs/guide/images/review-en.webp?v=2" alt="Editable side-by-side pre-send review with inline glossary correction" width="780"></p>

</details>

## Built to stay responsive

- Incoming translations wait until messages are visible, with priority near the center of the window.
- At most **two incoming translations** run concurrently. Unneeded queued work is removed when messages are unmounted.
- The optional temporary cache holds up to **500 translations** and about **2 MiB** of estimated content; errors are not cached.
- Message edits refresh the translation, and outdated results are ignored.

A request already sent to a provider may finish. Actual speed and translation quality depend on the provider, network and computer.

## Installation

SaruLingo installs into Equicord or Vencord on **Windows** and **Linux**. Choose your platform:

### Windows

1. Open [Releases](https://github.com/SaruTeki/SaruLingo/releases) and download **SaruLingo-Installation.zip** from the latest published release.
2. Extract the ZIP and run **Installer-SaruLingo.exe** normally, without administrator mode.
3. Choose your language, **Equicord or Vencord**, and your installed client: **Discord Stable, Canary or PTB**.
4. Choose the action and review the summary before continuing.

The Windows installer offers these actions:

| Action | Use it when… |
| --- | --- |
| Install the selected mod and SaruLingo | You need a compatible custom build. |
| Add or update SaruLingo only | You already have a compatible custom installation and want to keep its other plugins. |
| Uninstall SaruLingo | You want to remove only SaruLingo and keep the mod and its other plugins. |
| Restore the last backup | You want the previous SaruLingo version and its settings back. |
| Repair Discord startup | The mod’s startup chain is broken and a verified original archive is available. |

The installer uses compatible local sources or offers official source recovery. Recovery stops when other detected custom plugins have missing sources. Keep the mod’s source folder after installation: Discord loads its compiled files.

Before building, the installer applies the Discord 1.0.9271 chat-bar button compatibility fix to an older local source when needed.

SaruLingo shows its version in the settings header and can check the latest GitHub release there. The check runs at most once a day and keeps a single notification per version. Use **Add or update SaruLingo only** to install a new version in place; your settings, profiles and glossary are kept.

<details>
<summary><strong>See the graphical Windows installer</strong></summary>

The native window groups language, mod, Discord client and action choices, with a summary before execution. Existing backup and startup checks remain in place. The screenshot is a demonstration; installed-client detection depends on your machine.

<p align="center"><img src="docs/guide/images/installer-en.webp?v=2" alt="SaruLingo graphical Windows installer in English" width="940"></p>

</details>

Startup repair does not reset settings, but it cannot fix every kind of Discord failure. See the [installer details](docs/INSTALLER.txt). This is a custom plugin build, not a standalone Discord extension or an official mod release.

### Linux

1. Open [Releases](https://github.com/SaruTeki/SaruLingo/releases) and download the Linux archive (**SaruLingo-Linux-*.tar.gz**) from the latest published release.
2. Extract it and run the installer in a terminal:

   ```bash
   tar -xzf SaruLingo-Linux-*.tar.gz
   cd SaruLingo-Linux-*
   chmod +x install.sh
   ./install.sh
   ```

3. Discord must be installed. The official `.deb`, `.rpm` or `.tar.gz` package is recommended. See [Linux installation details](installer/linux/README.md) for options, uninstall and troubleshooting.

The Linux archive contains `install.sh`, `README-Linux.md`, the plugin source and the licence files. It does not contain `Installer-SaruLingo.exe`. The illustrated guide is the separate **Guide-SaruLingo.html** file on the release page.

## Five languages, one offline guide

**Français · English · Deutsch · Español · Português (Brasil)**

The Windows release ZIP contains **Guide-SaruLingo.html**, an illustrated offline guide with search, image zoom and printing. It is also attached separately to the release, so Linux users can open it without the ZIP. You can change its language without an Internet connection.

The language selected in the installer is applied to the plugin interface. Message translation languages remain separate settings.

## Providers and privacy

SaruLingo supports **Google Translate, DeepL and Kagi**. Translation text goes to the selected provider after protected content is masked locally, with a fragment fallback when needed. Provider terms, limits and quality apply.

Google needs no user-supplied key in this plugin; the existing public upstream client key remains in the source. DeepL and Kagi require their respective credentials. SaruLingo does not include image text recognition.

The repository contains source and demonstration assets, **not personal Discord settings, credentials, chat history or local media**. Installer backups stay on your computer and may contain private data: do not upload them. Shared vocabulary can contain personal terms and server IDs; review it before sharing.

## Build and contribute

See [BUILDING.md](BUILDING.md) for the Windows and Linux build and upstream plugin compilation instructions. Tests use simulated providers. Building this repository does not open or modify Discord.

For bug reports, describe the mod, Discord variant, steps and expected behavior. Redact credentials and private content. See [SECURITY.md](SECURITY.md).

## Credits and license

**SaruLingo customization:** SaruTeki_ — Discord ID **282203638540009482**.

Based on the Translate plugin from [Vencord](https://github.com/Vendicated/Vencord) and [Equicord](https://github.com/Equicord/Equicord). Original copyright notices and attribution are preserved.

**GPL-3.0-or-later** · [LICENSE](LICENSE) · [NOTICE.md](NOTICE.md)
