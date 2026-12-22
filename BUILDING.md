# Building SaruLingo

## Installer and source package (Windows)

Requirements: Windows, Windows PowerShell 5.1, .NET Framework 4.x with its WPF assemblies and C# compiler, Node.js 24+ and pnpm.

```powershell
pnpm install --frozen-lockfile
pnpm test
pnpm build
```

The build creates build/SaruLingo-Installation.zip, build/Guide-SaruLingo.html and build/SHA256SUMS.txt. The ZIP contains Installer-SaruLingo.exe, a console fallback under tools, plugin source, README and the guide. It does not install a client or modify Discord.

Installer verification loads resources without installation. Optional checks:

```powershell
.\build\Installer-SaruLingo.exe --verify .\build\verify.txt
.\build\Installer-SaruLingo.exe --selftest .\build\selftest.txt
```

## Linux package

Run `bash installer/linux/build-package.sh`. It runs the tests, creates `build/SaruLingo-Linux-<version>.tar.gz` and writes its `.sha256` file. The release workflow runs this script and attaches the archive with the Windows assets. The script converts `install.sh` to LF line endings, because a CRLF script does not run on Linux.

## Compile the plugin itself

Clone a compatible Equicord or Vencord source checkout and follow its own dependency setup instructions. Copy src/userplugins/saruTranslate from this repository into that checkout under the same relative path. From the upstream checkout run its TypeScript check and development build, for example pnpm testTsc / pnpm build --dev on Equicord or pnpm test:ts / pnpm build --dev on Vencord. Script names may differ with upstream revisions.

A successful isolated test suite or installer build does not prove that every future Discord or upstream version is compatible. Test changes with the intended upstream source revision.

## Releases

The version comes from `package.json`. The guide, the Windows installer and the Linux tests read it at build time. `pnpm test` also checks that `releases/v<version>.md` exists, links the four release assets and has Windows and Linux sections, and that `CHANGELOG.md` has the version.

The public release workflow builds, tests and publishes the versioned assets on main or a matching v-prefixed tag. It creates a normal release, marks it latest and verifies that it is not a draft or prerelease. The final check uses the same /releases/latest endpoint as the plugin, so the release is visible to the update check. A draft or prerelease gets no notification. If an existing release is a draft or prerelease with the expected assets, the workflow publishes it as latest. It preserves existing assets without replacing them. It refuses to mark an older version latest. Repository visibility is not changed.

The local publish helper (`scripts/publish-private.ps1 -Name SaruLingo-private`) creates a draft release in a private repository. It refuses to run against a public repository and never publishes the public release. Use the public release workflow for SaruLingo releases.

## Guide updates

Update docs/guide/locales in all five languages when behavior changes and replace the affected demonstration images in docs/guide/images (WebP, quality 95). The release build regenerates the HTML. Never add real chats, tokens or local user media to guide assets.

## Website

The GitHub Pages site lives in `site/` and is deployed by `.github/workflows/pages.yml` on every push to `main` that changes `site/`. Preview it locally with `python -m http.server 8123 --bind 127.0.0.1 --directory site`, then open `http://127.0.0.1:8123/`. Add `?lang=fr`, `en`, `de`, `es` or `pt-BR` to open a language directly.

- `site/assets/img` holds copies of the guide screenshots, `installer/Brand.png` and `.github/social-preview.png`. Replace them there when those files change.
- Theme names, order and colours follow `src/userplugins/saruTranslate/themes.ts`.
- `pnpm test` runs `scripts/check-site.mjs`: the five languages, the French text in the HTML, the images and the theme list must match.
