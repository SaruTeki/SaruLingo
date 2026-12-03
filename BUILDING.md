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

## Compile the plugin itself

Clone a compatible Equicord or Vencord source checkout and follow its own dependency setup instructions. Copy src/userplugins/saruTranslate from this repository into that checkout under the same relative path. From the upstream checkout run its TypeScript check and development build, for example pnpm testTsc / pnpm build --dev on Equicord or pnpm test:ts / pnpm build --dev on Vencord. Script names may differ with upstream revisions.

A successful isolated test suite or installer build does not prove that every future Discord or upstream version is compatible. Test changes with the intended upstream source revision.

## Releases

The release workflow builds, tests and publishes the versioned assets on main or a matching v-prefixed tag. It preserves any existing release without replacing assets. Repository visibility is not changed. The local publish helper creates a private repository if it does not exist and never changes visibility or overwrites release assets.

## Guide updates

Update docs/guide/locales in all five languages when behavior changes and replace the affected demonstration images in docs/guide/images. The release build regenerates the HTML. Never add real chats, tokens or local user media to guide assets.
