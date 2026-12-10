param([switch]$LibraryOnly)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($env:SARULINGO_GUI -eq '1') { [Console]::OutputEncoding = New-Object Text.UTF8Encoding($false); [Console]::InputEncoding = New-Object Text.UTF8Encoding($false) }
$ExpectedPayloadHash = '__PAYLOAD_SHA256__'
$script:ModName = 'Equicord'
$script:InstallerLanguage = 'fr'
$script:InstallerLanguages = @('fr', 'en', 'de', 'es', 'pt-BR')
$catalogBase64 = '__INSTALLER_TRANSLATIONS__'
$catalogJson = if ($catalogBase64.StartsWith('__')) { [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'localization.json')) } else { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($catalogBase64)) }
$script:InstallerCatalog = ConvertFrom-Json $catalogJson

function Convert-InstallerText {
    param([string]$Text)
    $column = $script:InstallerLanguages.IndexOf($script:InstallerLanguage)
    if ($column -le 0) { return $Text }
    $translations = @{}
    foreach ($row in $script:InstallerCatalog) { $translations[[string]$row[0]] = [string]$row[$column] }
    $pattern = ($translations.Keys | Sort-Object Length -Descending | ForEach-Object { [regex]::Escape($_) }) -join '|'
    return [regex]::Replace($Text, $pattern, [Text.RegularExpressions.MatchEvaluator]{ param($match) $translations[$match.Value] })
}

function Write-Host {
    param([Parameter(Position=0)][object]$Object = '', [ConsoleColor]$ForegroundColor, [switch]$NoNewline)
    if ($env:SARULINGO_GUI -eq '1') { $text = Convert-InstallerText ([string]$Object); if ($NoNewline) { [Console]::Write($text) } else { [Console]::WriteLine($text) }; return }
    $options = @{ Object = (Convert-InstallerText ([string]$Object)); NoNewline = $NoNewline }
    if ($PSBoundParameters.ContainsKey('ForegroundColor')) { $options.ForegroundColor = $ForegroundColor }
    Microsoft.PowerShell.Utility\Write-Host @options
}

function Read-Host {
    param([string]$Prompt)
    if ($env:SARULINGO_GUI -eq '1') {
        $kind = switch ($Prompt) {
            'Modification utilisee (1 ou 2)' { 'mod' }
            'Action (1, 2, 3, 4 ou 5)' { 'action' }
            'Version Discord (1, 2 ou 3)' { 'client' }
            'Continuer (1 ou 2)' { 'confirm' }
            default { 'question' }
        }
        $request = @{ type = $kind; prompt = (Convert-InstallerText $Prompt) } | ConvertTo-Json -Compress
        [Console]::WriteLine('@@SARU_PROMPT@@' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($request)))
        $answer = [Console]::ReadLine()
        if ($null -eq $answer) { throw 'Interface fermee. Operation interrompue.' }
        return $answer
    }
    Microsoft.PowerShell.Utility\Read-Host (Convert-InstallerText $Prompt)
}

function Select-InstallerLanguage {
    if ($env:SARULINGO_LANGUAGE -in $script:InstallerLanguages) { $script:InstallerLanguage = $env:SARULINGO_LANGUAGE; return }
    Microsoft.PowerShell.Utility\Write-Host 'SaruLingo - Language / Langue / Sprache / Idioma' -ForegroundColor Magenta
    Microsoft.PowerShell.Utility\Write-Host "1. Fran$([char]231)ais`n2. English`n3. Deutsch`n4. Espa$([char]241)ol`n5. Portugu$([char]234)s (Brasil)"
    do { $choice = Microsoft.PowerShell.Utility\Read-Host '1 / 2 / 3 / 4 / 5' } until ($choice -match '^[1-5]$')
    $script:InstallerLanguage = $script:InstallerLanguages[[int]$choice - 1]
}

function Show-InstallerSection {
    param([string]$Title, [string]$Hint = '')
    Write-Host ''
    Write-Host ('  ' + ('-' * 62)) -ForegroundColor DarkGray
    Write-Host ('  ' + $Title) -ForegroundColor Magenta
    if ($Hint) { Write-Host ('  ' + $Hint) -ForegroundColor Gray }
    Write-Host ''
}

function Show-InstallerOption {
    param([string]$Key, [string]$Label, [string]$Hint = '')
    Write-Host ('  [' + $Key + '] ') -ForegroundColor Magenta -NoNewline
    Write-Host $Label -ForegroundColor White
    if ($Hint) { Write-Host ('      ' + $Hint) -ForegroundColor DarkGray }
}

function Read-InstallerChoice {
    param([string]$Prompt, [string[]]$Allowed, [string]$Default = '')
    while ($true) {
        $value = Read-Host $Prompt
        if (-not $value -and $Default) { $value = $Default }
        if ($value -in $Allowed) { return $value }
        Write-Host 'Choix invalide. Utilise un numero affiche dans le menu.' -ForegroundColor Yellow
    }
}

function Show-InstallerStage {
    param([int]$Number, [string]$Title)
    Show-InstallerSection (('[' + $Number + '/6] ') + $Title)
}

function Invoke-Checked {
    param([string]$Executable, [string[]]$Arguments)
    $tail = New-Object 'System.Collections.Generic.Queue[string]'
    if ($script:ToolLog) { [IO.File]::AppendAllText($script:ToolLog, ([Environment]::NewLine + '--- ' + [IO.Path]::GetFileName($Executable) + ' ---' + [Environment]::NewLine)) }
    $savedPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & $Executable @Arguments 2>&1 | ForEach-Object {
            $line = [string]$_
            $tail.Enqueue($line)
            if ($tail.Count -gt 10) { [void]$tail.Dequeue() }
            if ($script:ToolLog) { [IO.File]::AppendAllText($script:ToolLog, $line + [Environment]::NewLine) }
            if (-not $script:ToolLog -or $env:SARULINGO_VERBOSE -eq '1') { Write-Host $line }
        }
        $commandExit = $LASTEXITCODE
    } finally { $ErrorActionPreference = $savedPreference }
    if ($commandExit -ne 0) {
        if ($script:ToolLog) { foreach ($line in $tail) { Write-Host $line -ForegroundColor DarkGray } }
        throw "Commande interrompue (code $commandExit) : $Executable"
    }
    if ($script:ToolLog) { Write-Host '  OK' -ForegroundColor Green }
}

function Get-EquicordRoot {
    param([string]$Candidate)
    if ([string]::IsNullOrWhiteSpace($Candidate)) { return $null }
    try {
        $folder = [IO.Path]::GetFullPath($Candidate.Trim('"'))
        $packageFile = Join-Path $folder 'package.json'
        if (-not (Test-Path -LiteralPath $packageFile -PathType Leaf)) { return $null }
        $package = [IO.File]::ReadAllText($packageFile) | ConvertFrom-Json
        if ($package.name -ne $script:ModName.ToLowerInvariant()) { return $null }
        foreach ($relative in @('src', 'scripts\build\build.mjs', 'pnpm-lock.yaml', '.git')) {
            if (-not (Test-Path -LiteralPath (Join-Path $folder $relative))) { return $null }
        }
        return $folder
    } catch { return $null }
}

function Get-LoaderSource {
    param([string]$Loader)
    if (Test-Path -LiteralPath $Loader -PathType Container) { $Loader = Join-Path $Loader 'index.js' }
    if (-not (Test-Path -LiteralPath $Loader -PathType Leaf)) { return $null }
    if ((Get-Item -LiteralPath $Loader).Length -gt 131072) { return $null }
    $contents = [Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($Loader))
    $match = [regex]::Match($contents, 'require\(("(?:[^"\\]|\\.)*")\)')
    if (-not $match.Success) { return $null }
    try {
        $path = $match.Groups[1].Value | ConvertFrom-Json
        if (-not [IO.Path]::IsPathRooted($path)) { return $null }
        for ($level = 0; $level -lt 6 -and $path; $level++) {
            $root = Get-EquicordRoot $path
            if ($root) { return $root }
            $path = Split-Path -Parent $path
        }
    } catch { return $null }
    return $null
}

function Assert-DiscordArchive {
    param([string]$Archive)
    if (-not (Test-Path -LiteralPath $Archive -PathType Leaf)) { throw 'L archive Discord d origine est absente. Mise a jour annulee avant toute modification.' }
    $stream = [IO.File]::Open($Archive, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    $reader = New-Object IO.BinaryReader($stream)
    try {
        if ($stream.Length -lt 16 -or $reader.ReadUInt32() -ne 4) { throw 'Format ASAR invalide.' }
        $headerSize = $reader.ReadUInt32()
        $stream.Position = 12
        $jsonSize = $reader.ReadUInt32()
        if ($jsonSize -gt 1048576 -or $headerSize -lt ($jsonSize + 8) -or (8L + $headerSize) -ge $stream.Length) { throw 'En tete ASAR invalide.' }
        $header = [Text.Encoding]::UTF8.GetString($reader.ReadBytes([int]$jsonSize)) | ConvertFrom-Json
        $entry = $header.files.'package.json'
        if (-not $entry -or "$($entry.offset)" -notmatch '^\d+$' -or $entry.size -lt 1 -or $entry.size -gt 262144) { throw 'Paquet Discord absent.' }
        $offset = 8L + $headerSize + [long]$entry.offset
        if ($offset + [long]$entry.size -gt $stream.Length) { throw 'Archive incomplete.' }
        $stream.Position = $offset
        $package = [Text.Encoding]::UTF8.GetString($reader.ReadBytes([int]$entry.size)) | ConvertFrom-Json
        if ($package.name -ne 'discord' -or -not $package.main -or $package.main -match '(^[\/]|\.\.|:)') { throw 'Point de demarrage Discord invalide.' }
        $main = $header.files
        foreach ($part in ($package.main -split '[\/]')) { $main = $main.$part; if ($main.files) { $main = $main.files } }
        if (-not $main -or "$($main.offset)" -notmatch '^\d+$' -or $main.size -lt 1) { throw 'Demarrage Discord absent.' }
        $offset = 8L + $headerSize + [long]$main.offset
        if ($offset + [long]$main.size -gt $stream.Length) { throw 'Demarrage Discord incomplet.' }
        if ($main.size -le 131072) {
            $stream.Position = $offset
            $code = [Text.Encoding]::UTF8.GetString($reader.ReadBytes([int]$main.size))
            if ($code -match '(?i)(equicord|vencord|patcher\.js|dist[\\/]+desktop)') { throw 'Le faux original renvoie vers Equicord et bloque Discord.' }
        }
    } catch { throw ('Le lanceur Discord d origine est invalide : ' + $_.Exception.Message + ' Aucune compilation ni injection ne doit etre lancee dans cet etat.') }
    finally { $reader.Dispose(); $stream.Dispose() }
}

function Assert-DiscordLaunchChain {
    param([string]$Loader)
    $original = Join-Path (Split-Path -Parent $Loader) '_app.asar'
    if ((Test-Path -LiteralPath $Loader -PathType Container) -or (Test-Path -LiteralPath $original)) { Assert-DiscordArchive $original }
    else { Assert-DiscordArchive $Loader }
}

function Wait-DiscordClosed {
    param([string]$Name)
    while (@(Get-Process -Name $Name -ErrorAction SilentlyContinue).Count) {
        Write-Host "Ferme completement $Name, y compris son icone pres de l horloge Windows." -ForegroundColor Yellow
        Read-Host 'Appuie sur Entree une fois Discord ferme' | Out-Null
    }
}

function Get-EquicordDataRoot {
    if ($script:ModName -eq 'Vencord') {
        if ($env:VENCORD_USER_DATA_DIR) { return $env:VENCORD_USER_DATA_DIR }
        if ($env:DISCORD_USER_DATA_DIR) { return Join-Path (Split-Path -Parent $env:DISCORD_USER_DATA_DIR) 'VencordData' }
        return Join-Path $env:APPDATA 'Vencord'
    }
    if ($env:EQUICORD_USER_DATA_DIR) { return $env:EQUICORD_USER_DATA_DIR }
    if ($env:DISCORD_USER_DATA_DIR) { return Join-Path (Split-Path -Parent $env:DISCORD_USER_DATA_DIR) 'EquicordData' }
    return Join-Path $env:APPDATA 'Equicord'
}

function Save-UserPreferences {
    param([string]$DiscordName, [string]$Backup)
    $preferences = Join-Path $Backup 'preferences-avant'
    New-Item -ItemType Directory -Path $preferences -Force | Out-Null
    $discordData = if ($env:DISCORD_USER_DATA_DIR) { $env:DISCORD_USER_DATA_DIR } else { Join-Path $env:APPDATA $DiscordName.ToLowerInvariant() }
    $equicordData = Get-EquicordDataRoot
    foreach ($name in @('settings.json', 'Preferences', 'Local State', 'Local Storage')) {
        $path = Join-Path $discordData $name
        if (Test-Path -LiteralPath $path) { Copy-Item -LiteralPath $path -Destination (Join-Path $preferences $name) -Recurse -Force }
    }
    foreach ($name in @('settings', 'themes')) {
        $path = Join-Path $equicordData $name
        if (Test-Path -LiteralPath $path) { Copy-Item -LiteralPath $path -Destination (Join-Path $preferences ($script:ModName + '-' + $name)) -Recurse -Force }
    }
    Write-Host 'Micro, raccourcis, apparence et reglages Equicord sauvegardes avant la compilation.'
}

function Get-ActiveBuild {
    param([string]$Loader)
    $result = [PSCustomObject]@{ CustomFolders = @(); RendererHash = $null }
    try {
        if (-not (Test-Path -LiteralPath $Loader -PathType Leaf)) { return $result }
        if ((Get-Item -LiteralPath $Loader).Length -gt 131072) { return $result }
        $match = [regex]::Match([Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($Loader)), 'require\(("(?:[^"\\]|\\.)*")\)')
        if (-not $match.Success) { return $result }
        $loaded = $match.Groups[1].Value | ConvertFrom-Json
        if (-not [IO.Path]::IsPathRooted($loaded)) { return $result }
        $renderer = if (Test-Path -LiteralPath $loaded -PathType Container) { Join-Path $loaded 'renderer.js' }
            elseif ([IO.Path]::GetExtension($loaded) -eq '.asar') { $loaded }
            else { Join-Path (Split-Path -Parent $loaded) 'renderer.js' }
        if (-not (Test-Path -LiteralPath $renderer -PathType Leaf)) { return $result }
        if ((Get-Item -LiteralPath $renderer).Length -gt 67108864) { return $result }
        $text = [Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($renderer))
        $result.CustomFolders = @([regex]::Matches($text, 'src[/\\]+userplugins[/\\]+([^/\\"''\s]+)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
        if ([IO.Path]::GetFileName($renderer) -eq 'renderer.js') { $result.RendererHash = (Get-FileHash -LiteralPath $renderer -Algorithm SHA256).Hash }
    } catch { Write-Host 'Les informations de la compilation active sont indisponibles. Recherche des sources sur les disques.' }
    return $result
}

function Test-CustomPluginsPresent {
    param([string]$Repository, [string[]]$CustomFolders)
    foreach ($folder in $CustomFolders) {
        if ($folder -eq 'saruTranslate') { continue }
        if (-not (Test-Path -LiteralPath (Join-Path $Repository ('src\userplugins\' + $folder)))) { return $false }
    }
    return $true
}

function Find-EquicordSources {
    param([string[]]$Roots, [int]$MaxDepth = 40, [int]$MaxSeconds = 180, [string[]]$CustomFolders = @())
    $queue = New-Object 'Collections.Generic.Queue[object]'
    $visited = New-Object 'Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
    $found = New-Object 'Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
    foreach ($root in $Roots) {
        if ($root -and (Test-Path -LiteralPath $root -PathType Container)) { $queue.Enqueue(@($root, 0)) }
    }
    $clock = [Diagnostics.Stopwatch]::StartNew()
    $lastProgress = -3
    $scanned = 0
    while ($queue.Count -and $clock.Elapsed.TotalSeconds -lt $MaxSeconds -and $scanned -lt 200000) {
        $next = $queue.Dequeue()
        $path = [string]$next[0]
        $depth = [int]$next[1]
        if (-not $visited.Add($path)) { continue }
        $scanned++
        if ($clock.Elapsed.TotalSeconds - $lastProgress -ge 3) {
            Write-Host "Recherche automatique : $scanned dossiers examines..."
            $lastProgress = $clock.Elapsed.TotalSeconds
        }
        if ([IO.File]::Exists((Join-Path $path 'pnpm-lock.yaml')) -and [IO.Directory]::Exists((Join-Path $path 'src'))) {
            $candidate = Get-EquicordRoot $path
            if ($candidate) {
                if (Test-CustomPluginsPresent $candidate $CustomFolders) { $null = $found.Add($candidate) }
                continue
            }
        }
        if ($depth -ge $MaxDepth) { continue }
        try {
            foreach ($child in ([IO.DirectoryInfo]$path).GetDirectories()) {
                if ($child.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
                if ($child.Name -match '^(?:node_modules|\.git|\.pnpm|\.yarn|\.cache|Windows|Program Files(?: \(x86\))?|ProgramData|\$Recycle\.Bin|System Volume Information|WinSxS|Cache|Caches|Code Cache|GPUCache|sauvegardes|desktop-avant|saruTranslate-avant|SaruLingo|installer-tests-.*)$') { continue }
                $queue.Enqueue(@($child.FullName, ($depth + 1)))
            }
        } catch { continue }
    }
    if ($queue.Count) { Write-Host 'Limite de recherche atteinte. Les dossiers deja trouves sont conserves.' }
    foreach ($candidate in $found) { Write-Output $candidate }
}

function Choose-FoundSource {
    param([string[]]$Candidates, [string]$RendererHash)
    $unique = @($Candidates | Sort-Object -Unique)
    if ($unique.Count -eq 1) { return $unique[0] }
    if (-not $unique.Count) { return $null }
    if ($RendererHash) {
        $matching = @($unique | Where-Object {
            $renderer = Join-Path $_ 'dist\desktop\renderer.js'
            (Test-Path -LiteralPath $renderer -PathType Leaf) -and (Get-FileHash -LiteralPath $renderer -Algorithm SHA256).Hash -eq $RendererHash
        })
        if ($matching.Count -eq 1) { return $matching[0] }
    }
    Write-Host 'Plusieurs copies Equicord compatibles ont ete trouvees automatiquement.' -ForegroundColor Yellow
    for ($i = 0; $i -lt $unique.Count; $i++) { Show-InstallerOption ([string]($i + 1)) $unique[$i] }
    $choice = Read-InstallerChoice 'Numero de la copie contenant ton autre plugin (aucun chemin a saisir)' @((1..$unique.Count) | ForEach-Object { [string]$_ })
    return $unique[[int]$choice - 1]
}

function Expand-PluginPayload {
    param([string]$Self, [string]$Destination, [string]$ExpectedHash)
    $contents = [IO.File]::ReadAllText($Self)
    $match = [regex]::Match($contents, '(?ms)^# SARU-PAYLOAD-BEGIN\r?\n([A-Za-z0-9+/=\r\n]+)\z')
    if (-not $match.Success) { throw 'Le plugin integre est absent ou incomplet. Telecharge de nouveau le .cmd.' }
    $bytes = [Convert]::FromBase64String($match.Groups[1].Value)
    $hasher = [Security.Cryptography.SHA256]::Create()
    try { $actual = [BitConverter]::ToString($hasher.ComputeHash($bytes)).Replace('-', '').ToLowerInvariant() }
    finally { $hasher.Dispose() }
    if ($actual -ne $ExpectedHash.ToLowerInvariant()) { throw 'Archive integree endommagee. Installation arretee.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archivePath = Join-Path $Destination 'plugin.zip'
    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    [IO.File]::WriteAllBytes($archivePath, $bytes)
    $stage = Join-Path $Destination 'contenu'
    $stagePrefix = [IO.Path]::GetFullPath($stage).TrimEnd('\') + '\'
    $archive = [IO.Compression.ZipFile]::OpenRead($archivePath)
    try {
        foreach ($entry in $archive.Entries) {
            $resolved = [IO.Path]::GetFullPath((Join-Path $stage $entry.FullName))
            if (-not $resolved.StartsWith($stagePrefix, [StringComparison]::OrdinalIgnoreCase)) {
                throw 'Chemin non autorise dans le plugin integre.'
            }
        }
    } finally { $archive.Dispose() }
    [IO.Compression.ZipFile]::ExtractToDirectory($archivePath, $stage)
    $plugin = Join-Path $stage 'saruTranslate'
    if (-not (Test-Path -LiteralPath (Join-Path $plugin 'index.tsx'))) { throw 'Le plugin integre est incomplet.' }
    return $plugin
}

function Assert-NoLinks {
    param([string]$Path)
    if (Test-Path -LiteralPath $Path) {
        $item = Get-Item -LiteralPath $Path -Force
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Lien de dossier non pris en charge : $Path" }
    }
}

function Copy-SaruPlugin {
    param([string]$Plugin, [string]$Repository, [string]$Backup)
    $root = Get-EquicordRoot $Repository
    if (-not $root) { throw 'Ce dossier ne contient pas des sources de la modification choisie completes.' }
    foreach ($relative in @('', 'src', 'src\userplugins', 'src\userplugins\saruTranslate')) {
        $check = if ($relative) { Join-Path $root $relative } else { $root }
        Assert-NoLinks $check
    }
    $target = Join-Path $root 'src\userplugins\saruTranslate'
    if (Test-Path -LiteralPath $target) {
        foreach ($item in Get-ChildItem -LiteralPath $target -Recurse -Force) { Assert-NoLinks $item.FullName }
        New-Item -ItemType Directory -Path $Backup -Force | Out-Null
        Copy-Item -LiteralPath $target -Destination (Join-Path $Backup 'saruTranslate-avant') -Recurse
    }
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    foreach ($item in Get-ChildItem -LiteralPath $Plugin -File) {
        Copy-Item -LiteralPath $item.FullName -Destination (Join-Path $target $item.Name) -Force
    }
    foreach ($obsolete in @('ImageTranslation.tsx', 'imageMessages.ts', 'imageOcrNative.ts')) {
        $file = Join-Path $target $obsolete
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    }
    return $target
}

function Repair-ChatButtonsPatch {
    param([string]$Repository, [string]$Backup)
    $file = Join-Path $Repository 'src\plugins\_api\chatButtons.ts'
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { return }
    $text = [IO.File]::ReadAllText($file)
    # Discord 1.0.9271 needs an extra ')' in this token.
    $fixed = 'find: ''"sticker"))'''
    $old = 'find: ''"sticker")'''
    if (-not $text.Contains($old)) { return }
    Copy-Item -LiteralPath $file -Destination (Join-Path $Backup 'chatButtons-avant.ts') -Force
    [IO.File]::WriteAllText($file, $text.Replace($old, $fixed), [Text.UTF8Encoding]::new($false))
    Write-Host 'Correctif de compatibilite Discord applique a la copie de la modification.' -ForegroundColor Green
}

function Refresh-ToolPath {
    $machinePath = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = $env:Path + ';' + $machinePath + ';' + $userPath
}

function Ensure-Tool {
    param([string]$Name, [string]$Package)
    $command = Get-Command $Name -ErrorAction SilentlyContinue
    $valid = $null -ne $command
    if ($valid -and $Name -eq 'node.exe') {
        $version = & $command.Source --version
        $valid = ($LASTEXITCODE -eq 0 -and $version -match '^v(\d+)\.' -and [int]$Matches[1] -ge 22)
    }
    if (-not $valid) {
        $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
        if (-not $winget) { throw "Installe $Package puis relance ce fichier. WinGet est indisponible sur ce PC." }
        Write-Host "Installation de $Package avec WinGet..."
        Invoke-Checked $winget.Source @('install', '--id', $Package, '--exact', '--source', 'winget', '--silent', '--accept-package-agreements', '--accept-source-agreements')
        Refresh-ToolPath
        $command = Get-Command $Name -ErrorAction SilentlyContinue
        if (-not $command) { throw "$Package vient d'etre installe. Ferme cette fenetre puis relance le .cmd." }
    }
    if ($Name -eq 'node.exe') {
        $version = & $command.Source --version
        if ($version -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 22) { throw 'Node.js 22 ou plus recent est necessaire. Mets Node.js a jour puis relance.' }
    }
    return $command.Source
}

function Get-PnpmCommand {
    param([string]$Node, [string]$Prefix, [string]$Version)
    $packageRoot = Join-Path $Prefix 'node_modules\pnpm'
    $manifest = Join-Path $packageRoot 'package.json'
    if (-not (Test-Path -LiteralPath $manifest -PathType Leaf)) { return $null }
    try {
        $package = [IO.File]::ReadAllText($manifest) | ConvertFrom-Json
        if ($package.version -ne $Version) { return $null }
        $relative = if ($package.bin -is [string]) { $package.bin } else { $package.bin.pnpm }
        if (-not $relative) { return $null }
        $entry = [IO.Path]::GetFullPath((Join-Path $packageRoot $relative))
        $allowed = [IO.Path]::GetFullPath($packageRoot).TrimEnd('\') + '\'
        if (-not $entry.StartsWith($allowed, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $entry -PathType Leaf)) { return $null }
        $extension = [IO.Path]::GetExtension($entry).ToLowerInvariant()
        if ($extension -eq '.exe') {
            return [PSCustomObject]@{ Executable = $entry; PrefixArguments = @(); BinDirectory = (Split-Path -Parent $entry) }
        }
        if ($extension -in @('.js', '.cjs', '.mjs')) {
            return [PSCustomObject]@{ Executable = $Node; PrefixArguments = @($entry); BinDirectory = (Join-Path $Prefix 'node_modules\.bin') }
        }
    } catch { return $null }
    return $null
}

function Ensure-LocalPnpm {
    param([string]$Node, [string]$Prefix, [string]$Version)
    $command = Get-PnpmCommand $Node $Prefix $Version
    if (-not $command) {
        $npmCli = Join-Path (Split-Path -Parent $Node) 'node_modules\npm\bin\npm-cli.js'
        if (-not (Test-Path -LiteralPath $npmCli)) { throw 'npm est introuvable. Reinstalle Node.js LTS avec npm.' }
        $manifest = Join-Path $Prefix 'node_modules\pnpm\package.json'
        $repair = $false
        if (Test-Path -LiteralPath $manifest) {
            try { $repair = ([IO.File]::ReadAllText($manifest) | ConvertFrom-Json).version -eq $Version } catch { $repair = $false }
        }
        if ($repair) {
            Write-Host "Reparation locale de pnpm $Version..."
            Invoke-Checked $Node @($npmCli, 'rebuild', '--prefix', $Prefix, 'pnpm', '--ignore-scripts=false', '--foreground-scripts')
        } else {
            Write-Host "Preparation locale de pnpm $Version..."
            Invoke-Checked $Node @($npmCli, 'install', '--prefix', $Prefix, "pnpm@$Version", '--no-audit', '--no-fund', '--ignore-scripts=false', '--foreground-scripts', '--registry=https://registry.npmjs.org')
        }
        $command = Get-PnpmCommand $Node $Prefix $Version
    }
    if (-not $command) { throw 'Le lanceur pnpm est absent apres preparation. Aucune compilation lancee.' }
    $versionArguments = @($command.PrefixArguments) + @('--version')
    $reported = & $command.Executable @versionArguments
    if ($LASTEXITCODE -ne 0 -or ([string]$reported).Trim() -ne $Version) { throw 'La verification de pnpm a echoue. Aucune compilation lancee.' }
    Write-Host "pnpm $Version verifie."
    return $command
}

function Invoke-Pnpm {
    param($Command, [string[]]$Arguments)
    $allArguments = @($Command.PrefixArguments) + $Arguments
    Invoke-Checked $Command.Executable $allArguments
}

function Get-DiscordTargets {
    foreach ($name in @('Discord', 'DiscordCanary', 'DiscordPTB')) {
        $root = Join-Path $env:LOCALAPPDATA $name
        if (-not (Test-Path -LiteralPath $root -PathType Container)) { continue }
        $apps = @(Get-ChildItem -LiteralPath $root -Directory -Filter 'app-*' | Where-Object {
            $_.Name -match '^app-\d+(\.\d+){1,3}$' -and (Test-Path -LiteralPath (Join-Path $_.FullName 'resources') -PathType Container) -and (Test-Path -LiteralPath (Join-Path $_.FullName ($name + '.exe')) -PathType Leaf)
        } | Sort-Object { [version]$_.Name.Substring(4) } -Descending)
        if ($apps.Count) {
            [PSCustomObject]@{ Name = $name; Root = $root; Loader = (Join-Path $apps[0].FullName 'resources\app.asar') }
        }
    }
}

function Recover-ModSources {
    param([string]$State, [string]$Git, [string[]]$CustomFolders)
    $custom = @($CustomFolders | Where-Object { $_ -ne 'saruTranslate' })
    if ($custom.Count) { throw 'Recuperation arretee : les sources de tes plugins personnalises sont manquantes. La compilation active reste intacte.' }
    Write-Host 'Les fichiers sources sont absents. Les reglages et themes seront conserves. Les plugins personnalises sans sources ne peuvent pas etre reconstruits.' -ForegroundColor Yellow
    Show-InstallerOption '1' 'Recuperer les sources officielles et ajouter SaruLingo'
    Show-InstallerOption '2' 'Annuler sans modifier Discord'
    $choice = Read-InstallerChoice 'Recuperation (1 ou 2)' @('1', '2')
    if ($choice -ne '1') { throw 'Recuperation annulee. Discord reste intact.' }
    $destination = Join-Path $State ('sources-recovered-' + [guid]::NewGuid().ToString('N'))
    $repository = if ($script:ModName -eq 'Vencord') { 'Vendicated/Vencord' } else { 'Equicord/Equicord' }
    Invoke-Checked $Git @('clone', '--recurse-submodules', ('https://github.com/' + $repository + '.git'), $destination)
    $recovered = Get-EquicordRoot $destination
    if (-not $recovered) { throw 'Les sources recuperees sont incompatibles. Discord reste intact.' }
    $script:SourcesRecovered = $true
    return $recovered
}

function Select-Source {
    param([string]$Installer, [string]$Loader, [string]$State, [string]$Git)
    if ($env:SARUTRANSLATE_SOURCE) {
        $explicitRoot = Get-EquicordRoot $env:SARUTRANSLATE_SOURCE
        if (-not $explicitRoot) { throw 'Le dossier fourni ne contient pas les sources de la modification choisie attendues.' }
        return $explicitRoot
    }
    $active = Get-ActiveBuild $Loader
    $loadedRoot = Get-LoaderSource $Loader
    if ($loadedRoot -and (Test-CustomPluginsPresent $loadedRoot $active.CustomFolders)) { return $loadedRoot }
    if ($active.CustomFolders.Count) { Write-Host ('Plugins personnalises a conserver : ' + ($active.CustomFolders -join ', ')) }
    if ($env:EQUICORD_DIRECTORY) {
        $hint = [IO.Path]::GetFullPath($env:EQUICORD_DIRECTORY)
        for ($level = 0; $level -lt 5 -and $hint; $level++) {
            $hintRoot = Get-EquicordRoot $hint
            if ($hintRoot -and (Test-CustomPluginsPresent $hintRoot $active.CustomFolders)) { return $hintRoot }
            $hint = Split-Path -Parent $hint
        }
    }
    $lastFile = Join-Path $State 'sources.txt'
    if (Test-Path -LiteralPath $lastFile) {
        $lastRoot = Get-EquicordRoot ([IO.File]::ReadAllText($lastFile))
        if ($lastRoot -and (Test-CustomPluginsPresent $lastRoot $active.CustomFolders)) { return $lastRoot }
    }
    $adjacent = Split-Path -Parent $Installer
    for ($level = 0; $level -lt 3 -and $adjacent; $level++) {
        foreach ($candidate in @($adjacent, (Join-Path $adjacent $script:ModName))) {
            $found = Get-EquicordRoot $candidate
            if ($found -and (Test-CustomPluginsPresent $found $active.CustomFolders)) { return $found }
        }
        $adjacent = Split-Path -Parent $adjacent
    }
    Write-Host 'Recherche automatique des sources de la modification choisie, sans selection de dossier...'
    $quickRoots = @([Environment]::GetFolderPath('MyDocuments'), [Environment]::GetFolderPath('Desktop'))
    foreach ($base in @($env:USERPROFILE, $env:OneDrive, $env:OneDriveConsumer, $env:OneDriveCommercial)) {
        if (-not $base) { continue }
        foreach ($name in @('Downloads', 'Documents', 'Desktop', 'source', 'dev', 'repos', 'Projects', 'GitHub', 'Equicord', 'Vencord')) {
            $quickRoots += Join-Path $base $name
        }
    }
    $candidates = @(Find-EquicordSources -Roots $quickRoots -MaxDepth 7 -MaxSeconds 25 -CustomFolders $active.CustomFolders)
    if (-not $candidates.Count) {
        Write-Host 'Recherche etendue sur les disques locaux. Cela peut prendre quelques minutes.'
        $drives = @([IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady -and $_.DriveType -in @([IO.DriveType]::Fixed, [IO.DriveType]::Removable) } | ForEach-Object { $_.RootDirectory.FullName })
        $candidates = @(Find-EquicordSources -Roots $drives -CustomFolders $active.CustomFolders)
    }
    $selected = Choose-FoundSource $candidates $active.RendererHash
    if ($selected) { return $selected }
    return Recover-ModSources $State $Git $active.CustomFolders
}

function Enable-SaruPlugin {
    param([string]$Node, [string]$SettingsFile, [string]$Backup)
    $activation = Join-Path $Backup 'activer-plugin.cjs'
    $code = @'
const fs = require("node:fs");
const path = require("node:path");
const [file, backup, language] = process.argv.slice(2);
const exists = fs.existsSync(file);
let settings = {};
if (exists) {
    try { settings = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "")); }
    catch { throw new Error("Reglages Equicord illisibles. Le fichier original reste intact."); }
}
if (!settings || typeof settings !== "object" || Array.isArray(settings)) throw new Error("Reglages Equicord invalides.");
if (settings.plugins === undefined) settings.plugins = {};
if (!settings.plugins || typeof settings.plugins !== "object" || Array.isArray(settings.plugins)) throw new Error("Reglages des plugins invalides.");
const original = settings.plugins.Translate || {};
const custom = settings.plugins.SaruLingo || settings.plugins.SaruTranslate || {};
if (typeof original !== "object" || Array.isArray(original) || typeof custom !== "object" || Array.isArray(custom)) throw new Error("Reglages Translate invalides.");
const keys = ["receivedInput", "receivedOutput", "sentInput", "sentOutput", "service", "deeplApiKey", "kagiSession", "autoTranslate", "showAutoTranslateTooltip"];
for (const key of keys) if (custom[key] === undefined && original[key] !== undefined) custom[key] = original[key];
if (custom.protectedWords === undefined) custom.protectedWords = "np";
custom.enabled = true;
if (["fr", "en", "de", "es", "pt-BR"].includes(language)) custom.uiLanguage = language;
settings.plugins.SaruLingo = custom;
delete settings.plugins.SaruTranslate;
if (settings.plugins.Translate) settings.plugins.Translate.enabled = false;
fs.mkdirSync(backup, { recursive: true });
if (exists) fs.copyFileSync(file, path.join(backup, "settings-avant.json"), fs.constants.COPYFILE_EXCL);
fs.mkdirSync(path.dirname(file), { recursive: true });
const temporary = file + ".saru-" + process.pid + ".tmp";
fs.writeFileSync(temporary, JSON.stringify(settings, null, 4), { flag: "wx" });
fs.renameSync(temporary, file);
console.log("SaruLingo active. Translate d origine desactive. Autres reglages conserves.");
'@
    New-Item -ItemType Directory -Path $Backup -Force | Out-Null
    [IO.File]::WriteAllText($activation, $code)
    Invoke-Checked $Node @($activation, $SettingsFile, $Backup, $script:InstallerLanguage)
}

function Disable-SaruSettings {
    param([string]$Node, [string]$SettingsFile, [string]$Backup)
    $script = Join-Path $Backup 'desactiver-plugin.cjs'
    $code = @'
const fs = require("node:fs");
const path = require("node:path");
const [file, backup] = process.argv.slice(2);
if (!fs.existsSync(file)) { console.log("Aucun reglage SaruLingo a desactiver."); process.exit(0); }
let settings;
try { settings = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "")); }
catch { throw new Error("Reglages Equicord illisibles. Le fichier original reste intact."); }
if (!settings || typeof settings !== "object" || !settings.plugins || typeof settings.plugins !== "object") { console.log("Aucun reglage SaruLingo a desactiver."); process.exit(0); }
const custom = settings.plugins.SaruLingo;
if (!custom || typeof custom !== "object" || Array.isArray(custom)) { console.log("Aucun reglage SaruLingo a desactiver."); process.exit(0); }
fs.mkdirSync(backup, { recursive: true });
fs.copyFileSync(file, path.join(backup, "settings-avant-desinstallation.json"), fs.constants.COPYFILE_EXCL);
custom.enabled = false;
const temporary = file + ".saru-" + process.pid + ".tmp";
fs.writeFileSync(temporary, JSON.stringify(settings, null, 4), { flag: "wx" });
fs.renameSync(temporary, file);
console.log("SaruLingo desactive. Tes reglages sont conserves.");
'@
    [IO.File]::WriteAllText($script, $code)
    Invoke-Checked $Node @($script, $SettingsFile, $Backup)
}

function Get-PluginVersion {
    param([string]$Plugin)
    if (-not $Plugin) { return $null }
    $sources = @(
        @{ Name = 'version.ts'; Pattern = 'VERSION\s*=\s*"(\d+\.\d+\.\d+)"' },
        @{ Name = 'version.txt'; Pattern = '(\d+\.\d+\.\d+)' },
        @{ Name = 'README.md'; Pattern = 'SaruLingo\s+(\d+\.\d+\.\d+)' }
    )
    foreach ($entry in $sources) {
        $file = Join-Path $Plugin $entry.Name
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { continue }
        $match = [regex]::Match([IO.File]::ReadAllText($file), $entry.Pattern)
        if ($match.Success) { return $match.Groups[1].Value }
    }
    return $null
}

function Restore-SaruSettings {
    param([string]$Node, [string]$SettingsFile, [string]$SavedSettings, [string]$Backup)
    $script = Join-Path $Backup 'restaurer-reglages.cjs'
    $code = @'
const fs = require("node:fs");
const path = require("node:path");
const [file, saved, backup] = process.argv.slice(2);
const read = value => JSON.parse(fs.readFileSync(value, "utf8").replace(/^\uFEFF/, ""));
const previous = read(saved);
const savedPlugins = previous && previous.plugins;
const custom = savedPlugins && (savedPlugins.SaruLingo || savedPlugins.SaruTranslate);
if (!custom || typeof custom !== "object" || Array.isArray(custom)) { console.log("Aucun reglage SaruLingo dans la sauvegarde."); process.exit(0); }
let settings = {};
const exists = fs.existsSync(file);
if (exists) { try { settings = read(file); } catch { throw new Error("Reglages Equicord illisibles. Le fichier original reste intact."); } }
if (!settings || typeof settings !== "object" || Array.isArray(settings)) throw new Error("Reglages Equicord invalides.");
if (!settings.plugins || typeof settings.plugins !== "object" || Array.isArray(settings.plugins)) settings.plugins = {};
fs.mkdirSync(backup, { recursive: true });
if (exists) fs.copyFileSync(file, path.join(backup, "settings-avant-restauration.json"), fs.constants.COPYFILE_EXCL);
settings.plugins.SaruLingo = { ...custom };
delete settings.plugins.SaruTranslate;
const temporary = file + ".saru-" + process.pid + ".tmp";
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(temporary, JSON.stringify(settings, null, 4), { flag: "wx" });
fs.renameSync(temporary, file);
console.log("Reglages SaruLingo restaures. Les autres reglages sont conserves.");
'@
    New-Item -ItemType Directory -Path $Backup -Force | Out-Null
    [IO.File]::WriteAllText($script, $code)
    Invoke-Checked $Node @($script, $SettingsFile, $SavedSettings, $Backup)
}

function Get-PnpmForSource {
    param([string]$Source, [string]$State, [string]$Node)
    $package = [IO.File]::ReadAllText((Join-Path $Source 'package.json')) | ConvertFrom-Json
    if ($package.packageManager -notmatch '^pnpm@(\d+\.\d+\.\d+)(?:\+.*)?$') { throw 'La version de pnpm est absente de package.json.' }
    $version = $Matches[1]
    $prefix = Join-Path $State ('outils\pnpm-' + $version)
    return Ensure-LocalPnpm $Node $prefix $version
}

function Save-BuildFiles {
    param([string]$Source, [string]$Backup)
    $desktop = if ($script:ModName -eq 'Vencord') { Join-Path $Source 'dist' } else { Join-Path $Source 'dist\desktop' }
    if (Test-Path -LiteralPath $desktop) { Copy-Item -LiteralPath $desktop -Destination (Join-Path $Backup 'desktop-avant') -Recurse -Force }
}

function Restore-BuildFiles {
    param([string]$Source, [string]$Backup)
    $desktop = if ($script:ModName -eq 'Vencord') { Join-Path $Source 'dist' } else { Join-Path $Source 'dist\desktop' }
    $saved = Join-Path $Backup 'desktop-avant'
    if (-not (Test-Path -LiteralPath $saved)) { return }
    Get-ChildItem -LiteralPath $saved -File | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $desktop $_.Name) -Force }
}

function Invoke-SaruBuild {
    param([string]$Source, $PnpmCommand, [bool]$RequirePlugin)
    Push-Location -LiteralPath $Source
    try {
        Show-InstallerStage 4 'Preparation des dependances'
        Write-Host 'Cette etape peut prendre quelques minutes. Patiente dans cette fenetre.' -ForegroundColor Gray
        Invoke-Pnpm $PnpmCommand @('install', '--frozen-lockfile')
        Show-InstallerStage 5 'Compilation de SaruLingo'
        Write-Host 'Les details techniques sont enregistres dans le journal.' -ForegroundColor Gray
        Invoke-Pnpm $PnpmCommand @('build', '--dev')
    } finally { Pop-Location }
    $desktop = if ($script:ModName -eq 'Vencord') { Join-Path $Source 'dist' } else { Join-Path $Source 'dist\desktop' }
    $renderer = Join-Path $desktop 'renderer.js'
    if (-not (Test-Path -LiteralPath $renderer -PathType Leaf)) { throw 'La compilation ne contient pas renderer.js. Aucune injection lancee.' }
    $present = [IO.File]::ReadAllText($renderer).Contains('SaruLingo')
    if ($RequirePlugin -and -not $present) { throw 'SaruLingo est absent de la compilation. Aucune injection lancee.' }
    if (-not $RequirePlugin -and $present) { throw 'SaruLingo est encore present dans la compilation. Rien n a ete injecte.' }
    return $desktop
}

function Get-ActiveSaruSource {
    param($Target)
    $source = Get-LoaderSource $Target.Loader
    if (-not $source -or -not (Get-EquicordRoot $source)) { throw 'Discord ne charge pas de sources personnalisees compatibles. Rien n a ete modifie.' }
    return $source
}

function Remove-SaruPlugin {
    param($Target, [string]$State, [string]$Run)
    Wait-DiscordClosed $Target.Name
    Ensure-DiscordLaunchChain $Target $State $Run
    $source = Get-ActiveSaruSource $Target
    $plugin = Join-Path $source 'src\userplugins\saruTranslate'
    if (-not (Test-Path -LiteralPath (Join-Path $plugin 'index.tsx') -PathType Leaf)) { throw 'SaruLingo est absent de ces sources. Rien n a ete modifie.' }
    $backup = Join-Path $Run 'sauvegardes'
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    Save-UserPreferences $Target.Name $backup
    Copy-Item -LiteralPath $plugin -Destination (Join-Path $backup 'saruTranslate-avant') -Recurse
    Save-BuildFiles $source $backup
    $node = Ensure-Tool 'node.exe' 'OpenJS.NodeJS.LTS'
    $pnpm = Get-PnpmForSource $source $State $node
    Write-Host 'Desinstallation de SaruLingo. La modification choisie reste installee.' -ForegroundColor Yellow
    Remove-Item -LiteralPath $plugin -Recurse -Force
    try {
        [void](Invoke-SaruBuild $source $pnpm $false)
    } catch {
        Copy-Item -LiteralPath (Join-Path $backup 'saruTranslate-avant') -Destination $plugin -Recurse -Force
        Restore-BuildFiles $source $backup
        throw
    }
    $dataRoot = Get-EquicordDataRoot
    $settingsFile = Join-Path $dataRoot 'settings\settings.json'
    Disable-SaruSettings $node $settingsFile $backup
    Write-Host 'SaruLingo a ete retire de la compilation. Redemarre Discord. Tes reglages restent dans une sauvegarde.' -ForegroundColor Green
}

function Restore-SaruBackup {
    param($Target, [string]$State, [string]$Run)
    Wait-DiscordClosed $Target.Name
    Ensure-DiscordLaunchChain $Target $State $Run
    $source = Get-ActiveSaruSource $Target
    $installations = Join-Path $State 'installations'
    $candidates = @()
    if (Test-Path -LiteralPath $installations) {
        $candidates = @(Get-ChildItem -LiteralPath $installations -Directory | ForEach-Object {
            $saved = Join-Path $_.FullName 'sauvegardes\saruTranslate-avant'
            if (Test-Path -LiteralPath (Join-Path $saved 'index.tsx') -PathType Leaf) {
                [PSCustomObject]@{ Plugin = $saved; Run = $_.FullName; SavedAt = (Get-Item -LiteralPath $saved).LastWriteTime }
            }
        } | Sort-Object SavedAt -Descending)
    }
    if (-not $candidates.Count) { throw 'Aucune sauvegarde de SaruLingo trouvee. Rien n a ete modifie.' }
    $candidate = $candidates[0]
    $backup = Join-Path $Run 'sauvegardes'
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    Save-UserPreferences $Target.Name $backup
    $plugin = Join-Path $source 'src\userplugins\saruTranslate'
    $aside = Join-Path $backup 'saruTranslate-actuel'
    if (Test-Path -LiteralPath $plugin) { Copy-Item -LiteralPath $plugin -Destination $aside -Recurse }
    Save-BuildFiles $source $backup
    $node = Ensure-Tool 'node.exe' 'OpenJS.NodeJS.LTS'
    $pnpm = Get-PnpmForSource $source $State $node
    Write-Host 'Restauration de la derniere sauvegarde de SaruLingo.' -ForegroundColor Yellow
    if (Test-Path -LiteralPath $plugin) { Remove-Item -LiteralPath $plugin -Recurse -Force }
    Copy-Item -LiteralPath $candidate.Plugin -Destination $plugin -Recurse
    try {
        [void](Invoke-SaruBuild $source $pnpm $true)
    } catch {
        if (Test-Path -LiteralPath $plugin) { Remove-Item -LiteralPath $plugin -Recurse -Force }
        if (Test-Path -LiteralPath $aside) { Copy-Item -LiteralPath $aside -Destination $plugin -Recurse -Force }
        Restore-BuildFiles $source $backup
        throw
    }
    $dataRoot = Get-EquicordDataRoot
    $settingsFile = Join-Path $dataRoot 'settings\settings.json'
    $savedSettings = Join-Path $candidate.Run 'sauvegardes\settings-avant.json'
    if (Test-Path -LiteralPath $savedSettings -PathType Leaf) {
        Restore-SaruSettings $node $settingsFile $savedSettings $backup
    }
    Enable-SaruPlugin $node $settingsFile $backup
    $version = Get-PluginVersion $plugin
    Write-Host ('Sauvegarde restauree : version ' + $version + '. Restauration terminee. Relance Discord.') -ForegroundColor Green
}

function Show-SaruBanner {
    if ($env:SARULINGO_GUI -eq '1') { return }
    $banner = @'
   SSSSS   AAA   RRRRR  U   U  L      III  N   N   GGGG   OOO
  S       A   A  R   R  U   U  L       I   NN  N  G      O   O
   SSSS   AAAAA  RRRR   U   U  L       I   N N N  G GGG  O   O
       S  A   A  R  R   U   U  L       I   N  NN  G   G  O   O
  SSSSS   A   A  R   R   UUU   LLLLL  III  N   N   GGGG   OOO
'@
    Write-Host $banner -ForegroundColor Red
    Write-Host '                 SaruTeki_  |  Translate your world' -ForegroundColor Magenta
}

function Select-DiscordTarget {
    param([object[]]$Targets)
    Show-InstallerSection 'Choisis ton client Discord' 'Seuls les clients installes peuvent etre selectionnes.'
    $names = @('Discord', 'DiscordCanary', 'DiscordPTB')
    for ($i = 0; $i -lt $names.Count; $i++) {
        $available = @($Targets | Where-Object { $_.Name -eq $names[$i] }).Count -gt 0
        $status = if ($available) { 'installe' } else { 'absent' }
        Show-InstallerOption ([string]($i + 1)) ($names[$i] + ' [' + (Convert-InstallerText $status) + ']')
    }
    while ($true) {
        $choice = Read-InstallerChoice 'Version Discord (1, 2 ou 3)' @('1', '2', '3')
        $selected = @($Targets | Where-Object { $_.Name -eq $names[[int]$choice - 1] })
        if ($selected.Count -eq 1) { return $selected[0] }
        Write-Host 'Cette version Discord n est pas installee. Aucun fichier modifie.' -ForegroundColor Yellow
    }
}

function Set-ModLoader {
    param([string]$Loader, [string]$Desktop, [string]$Backup)
    $resources = [IO.Path]::GetFullPath((Split-Path -Parent $Loader))
    $loaderPath = [IO.Path]::GetFullPath($Loader)
    if ((Split-Path -Parent $loaderPath) -ne $resources -or (Split-Path -Leaf $loaderPath) -ne 'app.asar') { throw 'Chemin de lancement inattendu.' }
    Assert-NoLinks $resources
    Assert-NoLinks $loaderPath
    $patcher = Join-Path $Desktop 'patcher.js'
    if (-not (Test-Path -LiteralPath $patcher -PathType Leaf)) { throw 'Compilation du lanceur absente.' }
    Assert-DiscordLaunchChain $loaderPath
    $original = Join-Path $resources '_app.asar'
    if (Test-Path -LiteralPath $original) {
        $codePath = if (Test-Path -LiteralPath $loaderPath -PathType Container) { Join-Path $loaderPath 'index.js' } else { $loaderPath }
        $item = Get-Item -LiteralPath $codePath
        if ($item.Length -gt 131072) { Assert-DiscordArchive $loaderPath }
        else {
            $code = [Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($codePath))
            if ($code -notmatch [regex]::Escape($script:ModName)) { throw 'Une autre modification est deja installee. Choisis celle-ci ou retire-la avec son installateur officiel.' }
        }
    } else {
        Assert-DiscordArchive $loaderPath
        Copy-Item -LiteralPath $loaderPath -Destination $original
    }
    New-Item -ItemType Directory -Path $Backup -Force | Out-Null
    if (Test-Path -LiteralPath (Join-Path $Backup 'chargeur-avant-installation')) { throw 'Sauvegarde du lanceur deja presente.' }
    Move-Item -LiteralPath $loaderPath -Destination (Join-Path $Backup 'chargeur-avant-installation')
    try {
        New-Item -ItemType Directory -Path $loaderPath | Out-Null
        [IO.File]::WriteAllText((Join-Path $loaderPath 'package.json'), '{"name":"discord","main":"index.js"}')
        [IO.File]::WriteAllText((Join-Path $loaderPath 'index.js'), ('require(' + (ConvertTo-Json -InputObject $patcher -Compress) + ');'))
        Assert-DiscordLaunchChain $loaderPath
    } catch {
        if ((Split-Path -Parent ([IO.Path]::GetFullPath($loaderPath))) -ne $resources) { throw 'Retour arriere interrompu : chemin inattendu.' }
        if (Test-Path -LiteralPath $loaderPath) {
            if ((Get-Item -LiteralPath $loaderPath).LinkType) { throw 'Retour arriere interrompu : lien inattendu.' }
            Remove-Item -LiteralPath $loaderPath -Recurse -Force
        }
        Move-Item -LiteralPath (Join-Path $Backup 'chargeur-avant-installation') -Destination $loaderPath
        Write-Host 'Echec de l installation du lanceur : ancien lanceur restaure.' -ForegroundColor Yellow
        throw
    }
}

function Repair-DiscordLaunch {
    param($Target, [string]$State, [string]$Run)
    Wait-DiscordClosed $Target.Name
    $backup = Join-Path $Run 'sauvegardes'
    Save-UserPreferences $Target.Name $backup
    $installations = Join-Path $State 'installations'
    $candidates = if (Test-Path -LiteralPath $installations) { @(Get-ChildItem -LiteralPath $installations -Filter 'discord-original-meta.json' -Recurse -File | Sort-Object LastWriteTime -Descending) } else { @() }
    $original = $null
    foreach ($candidate in $candidates) {
        try {
            $meta = [IO.File]::ReadAllText($candidate.FullName) | ConvertFrom-Json
            $file = Join-Path $candidate.DirectoryName 'discord-original.asar'
            if ($meta.Root -ne $Target.Root -or $meta.Loader -ne $Target.Loader -or -not (Test-Path -LiteralPath $file -PathType Leaf)) { continue }
            if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $meta.Hash) { continue }
            Assert-DiscordArchive $file
            $original = $file
            break
        } catch { continue }
    }
    if (-not $original) {
        $localOriginal = Join-Path (Split-Path -Parent $Target.Loader) '_app.asar'
        try {
            Assert-DiscordArchive $localOriginal
            $original = Join-Path $backup 'discord-original.asar'
            Copy-Item -LiteralPath $localOriginal -Destination $original
            $meta = @{ Root = $Target.Root; Loader = $Target.Loader; Hash = (Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash }
            [IO.File]::WriteAllText((Join-Path $backup 'discord-original-meta.json'), ($meta | ConvertTo-Json))
        } catch { $original = $null }
    }
    if (-not $original) { throw 'Aucune archive d origine valide ni sauvegarde verifiee pour cette version Discord. Reparation arretee sans reinitialisation ni remplacement du lanceur.' }
    $resources = [IO.Path]::GetFullPath((Split-Path -Parent $Target.Loader))
    $loader = [IO.Path]::GetFullPath($Target.Loader)
    if ((Split-Path -Parent $loader) -ne $resources -or (Split-Path -Leaf $loader) -ne 'app.asar') { throw 'Chemin du lanceur inattendu.' }
    Assert-NoLinks $resources
    Assert-NoLinks $loader
    $source = Get-LoaderSource $loader
    $desktop = if ($source) { if ($script:ModName -eq 'Vencord') { Join-Path $source 'dist' } else { Join-Path $source 'dist\desktop' } } else { $null }
    $patcher = if ($desktop) { Join-Path $desktop 'patcher.js' } else { $null }
    if (Test-Path -LiteralPath $loader) { Move-Item -LiteralPath $loader -Destination (Join-Path $backup 'chargeur-avant-reparation') }
    $oldOriginal = Join-Path $resources '_app.asar'
    if (Test-Path -LiteralPath $oldOriginal) { Copy-Item -LiteralPath $oldOriginal -Destination (Join-Path $backup 'original-avant-reparation.asar') -Force }
    Copy-Item -LiteralPath $original -Destination $oldOriginal -Force
    if ($patcher -and (Test-Path -LiteralPath $patcher -PathType Leaf)) {
        Copy-Item -LiteralPath $original -Destination $oldOriginal -Force
        New-Item -ItemType Directory -Path $loader | Out-Null
        [IO.File]::WriteAllText((Join-Path $loader 'package.json'), '{"name":"discord","main":"index.js"}')
        [IO.File]::WriteAllText((Join-Path $loader 'index.js'), ('require(' + (ConvertTo-Json -InputObject $patcher -Compress) + ');'))
    } else {
        Copy-Item -LiteralPath $original -Destination $loader -Force
        Write-Host 'Discord restaure sans modification. Relance Installer pour remettre la modification choisie.' -ForegroundColor Yellow
    }
    Assert-DiscordLaunchChain $loader
    Write-Host 'Lanceur repare. Tes parametres sont conserves. Tu peux relancer Discord.' -ForegroundColor Green
}

function Ensure-DiscordLaunchChain {
    param($Target, [string]$State, [string]$Run)
    try { Assert-DiscordLaunchChain $Target.Loader; return }
    catch { Write-Host $_.Exception.Message -ForegroundColor Yellow }
    Write-Host 'Demarrage invalide. Reparation avec une sauvegarde verifiee avant la mise a jour.' -ForegroundColor Yellow
    try {
        Repair-DiscordLaunch $Target $State (Join-Path $Run 'reparation-prealable')
        Assert-DiscordLaunchChain $Target.Loader
    } catch {
        Write-Host 'Reparation impossible sans archive valide de cette version. Aucune mise a jour du plugin effectuee.' -ForegroundColor Red
        throw
    }
}

if ($LibraryOnly) { return }
if ($env:SARULINGO_LANGUAGE -in $script:InstallerLanguages) { $script:InstallerLanguage = $env:SARULINGO_LANGUAGE }

$self = $env:SARUTRANSLATE_SELF
if ($env:SARUTRANSLATE_SOURCE -eq '--verifier') {
    try {
        $checkRoot = Join-Path ([IO.Path]::GetTempPath()) ('SaruLingo-verification-' + [guid]::NewGuid().ToString('N'))
        $checkedPlugin = Expand-PluginPayload $self $checkRoot $ExpectedPayloadHash
        Write-Host 'Verification reussie : archive integree intacte, sources du plugin disponibles.' -ForegroundColor Green
        Write-Host "Fichiers du plugin : $(@(Get-ChildItem -LiteralPath $checkedPlugin -File).Count)"
        Write-Host 'Aucun telechargement, aucune compilation, aucune injection.'
        exit 0
    } catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
}

$state = Join-Path $env:LOCALAPPDATA 'SaruTranslate'
$run = Join-Path $state ('installations\' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$transcriptStarted = $false
$exitCode = 1
$injected = $false
$buildStarted = $false
$buildComplete = $false
try {
    Select-InstallerLanguage
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($identity)
    if ($principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Lance ce .cmd normalement, sans Executer en tant qu administrateur.' }
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    New-Item -ItemType Directory -Path $run -Force | Out-Null
    Start-Transcript -LiteralPath (Join-Path $run 'installation.log') | Out-Null
    $transcriptStarted = $true
    $script:ToolLog = Join-Path $run 'commandes.log'
    Show-SaruBanner
    Write-Host 'SaruLingo __VERSION__ - par SaruTeki_' -ForegroundColor Magenta
    Show-InstallerSection 'Choisis ta modification' 'Choisis celle que tu utilises deja dans Discord.'
    Show-InstallerOption '1' 'Equicord'
    Show-InstallerOption '2' 'Vencord'
    $modChoice = Read-InstallerChoice 'Modification utilisee (1 ou 2)' @('1', '2')
    $script:ModName = if ($modChoice -eq '2') { 'Vencord' } else { 'Equicord' }
    Show-InstallerSection 'Que souhaites-tu faire ?'
    Show-InstallerOption '1' 'Installer la modification choisie et SaruLingo' 'Pour une premiere installation.'
    Show-InstallerOption '2' 'Ajouter ou mettre a jour seulement SaruLingo' 'Pour Discord deja modifie. Sources existantes conservees.'
    Show-InstallerOption '3' 'Reparer le demarrage de Discord' 'Pour un Discord qui ne se lance plus.'
    Show-InstallerOption '4' 'Desinstaller SaruLingo' 'Retire le plugin et recompile. Tes reglages sont sauvegardes.'
    Show-InstallerOption '5' 'Restaurer la derniere sauvegarde' 'Remet la version precedente du plugin et ses reglages.'
    $action = Read-InstallerChoice 'Action (1, 2, 3, 4 ou 5)' @('1', '2', '3', '4', '5')
    $sourceState = Join-Path $state $script:ModName
    New-Item -ItemType Directory -Path $sourceState -Force | Out-Null
    $plugin = Expand-PluginPayload $self (Join-Path $run 'paquet') $ExpectedPayloadHash
    $targets = @(Get-DiscordTargets)
    if (-not $targets.Count) { throw 'Discord desktop est introuvable dans LocalAppData. Cet installateur est destine a Discord Windows classique.' }
    $target = Select-DiscordTarget $targets
    Show-InstallerSection 'Recapitulatif' 'Verifie tes choix avant de continuer.'
    Write-Host ('  Modification : ' + $script:ModName)
    $actionLabels = @('Installer la modification choisie et SaruLingo', 'Ajouter ou mettre a jour seulement SaruLingo', 'Reparer le demarrage de Discord', 'Desinstaller SaruLingo', 'Restaurer la derniere sauvegarde')
    Write-Host ('  Action : ' + (Convert-InstallerText $actionLabels[[int]$action - 1]))
    Write-Host ('  Client : ' + $target.Name)
    Write-Host ('  Langue : ' + $script:InstallerLanguage)
    Write-Host ''
    Show-InstallerOption '1' 'Continuer'
    Show-InstallerOption '2' 'Annuler sans modifier Discord'
    $confirmation = Read-InstallerChoice 'Continuer (1 ou 2)' @('1', '2')
    if ($confirmation -eq '2') { Write-Host 'Operation annulee. Aucun changement dans Discord.'; $exitCode = 0; exit 0 }
    if ($action -eq '3') {
        Repair-DiscordLaunch $target $state $run
        $exitCode = 0
        exit 0
    }
    if ($action -eq '4') {
        Remove-SaruPlugin $target $state $run
        $exitCode = 0
        exit 0
    }
    if ($action -eq '5') {
        Restore-SaruBackup $target $state $run
        $exitCode = 0
        exit 0
    }
    Show-InstallerStage 1 'Verification et sauvegardes'
    Wait-DiscordClosed $target.Name
    Ensure-DiscordLaunchChain $target $state $run
    $backup = Join-Path $run 'sauvegardes'
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    Save-UserPreferences $target.Name $backup
    $originalArchive = Join-Path (Split-Path -Parent $target.Loader) '_app.asar'
    $archiveToSave = if (Test-Path -LiteralPath $originalArchive -PathType Leaf) { $originalArchive } else { $target.Loader }
    if (Test-Path -LiteralPath $archiveToSave -PathType Leaf) {
        Copy-Item -LiteralPath $archiveToSave -Destination (Join-Path $backup 'discord-original.asar') -Force
        $meta = @{ Root = $target.Root; Loader = $target.Loader; Hash = (Get-FileHash -LiteralPath $archiveToSave -Algorithm SHA256).Hash }
        [IO.File]::WriteAllText((Join-Path $backup 'discord-original-meta.json'), ($meta | ConvertTo-Json))
    }
    Show-InstallerStage 2 'Outils necessaires'
    Write-Host 'Les outils manquants seront installes automatiquement.' -ForegroundColor Gray
    Write-Host 'Windows peut demander une autorisation pour installer un outil.' -ForegroundColor DarkGray
    $node = Ensure-Tool 'node.exe' 'OpenJS.NodeJS.LTS'
    $git = Ensure-Tool 'git.exe' 'Git.Git'
    Show-InstallerStage 3 'Sources de la modification'
    if ($action -eq '1') {
        $source = Get-LoaderSource $target.Loader
        if (-not $source) { $source = Get-EquicordRoot (Join-Path $env:USERPROFILE $script:ModName) }
        if (-not $source) {
            $source = Join-Path $sourceState 'sources'
            if (Test-Path -LiteralPath $source) {
                $source = Get-EquicordRoot $source
                if (-not $source) { throw 'Dossier de sources deja present mais incompatible. Aucun remplacement automatique.' }
            } else {
                $repository = if ($script:ModName -eq 'Vencord') { 'Vendicated/Vencord' } else { 'Equicord/Equicord' }
                Invoke-Checked $git @('clone', '--recurse-submodules', ('https://github.com/' + $repository + '.git'), $source)
            }
        }
    } else {
        $script:SourcesRecovered = $false
        $source = Select-Source $self $target.Loader $sourceState $git
        if (-not $script:SourcesRecovered -and (Get-LoaderSource $target.Loader) -ne $source) { throw 'La mise a jour seule necessite une installation personnalisee chargeant ces sources. Choisis Installer pour une installation standard.' }
    }
    Write-Host "Sources conservees : $source"
    $installedVersion = Get-PluginVersion (Join-Path $source 'src\userplugins\saruTranslate')
    $packageVersion = Get-PluginVersion $plugin
    if (-not $packageVersion) { throw 'La version du paquet SaruLingo est illisible.' }
    if ($action -eq '2') {
        if (-not $installedVersion) { Write-Host ('SaruLingo n est pas encore installe. Version : ' + $packageVersion + '. Tes reglages, profils et glossaire sont conserves.') }
        elseif ($installedVersion -eq $packageVersion) { Write-Host ('SaruLingo est deja a jour. Version : ' + $packageVersion + '. Tes reglages, profils et glossaire sont conserves.') }
        else { Write-Host ('SaruLingo installe : ' + $installedVersion + ' -> ' + $packageVersion + '. Tes reglages, profils et glossaire sont conserves.') }
    }
    foreach ($other in @(Get-DiscordTargets)) {
        if ($other.Name -ne $target.Name -and (Get-LoaderSource $other.Loader) -eq $source) {
            Write-Host ($other.Name + ' utilise la meme compilation : ferme-le aussi avant la mise a jour.') -ForegroundColor Yellow
            Wait-DiscordClosed $other.Name
            Save-UserPreferences $other.Name (Join-Path $backup ('autres-clients\' + $other.Name))
        }
    }
    [IO.File]::WriteAllText((Join-Path $sourceState 'sources.txt'), $source)
    $node = Ensure-Tool 'node.exe' 'OpenJS.NodeJS.LTS'
    $git = Ensure-Tool 'git.exe' 'Git.Git'
    $env:Path = (Split-Path -Parent $node) + ';' + (Split-Path -Parent $git) + ';' + $env:Path
    $package = [IO.File]::ReadAllText((Join-Path $source 'package.json')) | ConvertFrom-Json
    if ($package.packageManager -notmatch '^pnpm@(\d+\.\d+\.\d+)(?:\+.*)?$') { throw 'La version de pnpm est absente de package.json.' }
    $pnpmVersion = $Matches[1]
    $pnpmPrefix = Join-Path $state ('outils\pnpm-' + $pnpmVersion)
    $pnpmCommand = Ensure-LocalPnpm $node $pnpmPrefix $pnpmVersion
    $env:Path = $pnpmCommand.BinDirectory + ';' + (Join-Path $pnpmPrefix 'node_modules\.bin') + ';' + $env:Path
    $installedPlugin = Copy-SaruPlugin $plugin $source $backup
    Repair-ChatButtonsPatch $source $backup
    $desktop = if ($script:ModName -eq 'Vencord') { Join-Path $source 'dist' } else { Join-Path $source 'dist\desktop' }
    if (Test-Path -LiteralPath $desktop) {
        Assert-NoLinks $desktop
        Copy-Item -LiteralPath $desktop -Destination (Join-Path $backup 'desktop-avant') -Recurse
    }
    $buildStarted = $true
    $desktop = Invoke-SaruBuild $source $pnpmCommand $true
    $buildComplete = $true
    Show-InstallerStage 6 'Activation et verification finale'
    Wait-DiscordClosed $target.Name
    Assert-DiscordLaunchChain $target.Loader
    $dataRoot = Get-EquicordDataRoot
    $settingsFile = Join-Path $dataRoot 'settings\settings.json'
    $existingSource = Get-LoaderSource $target.Loader
    if ($existingSource -eq $source) {
        Write-Host 'Discord utilise deja ces sources. Mise a jour sans reinjection.'
    } else {
        Set-ModLoader $target.Loader $desktop $backup
    }
    $currentTarget = @(Get-DiscordTargets | Where-Object { $_.Root -eq $target.Root })
    $currentLoader = if ($currentTarget.Count) { $currentTarget[0].Loader } else { $target.Loader }
    $activatedSource = Get-LoaderSource $currentLoader
    if ($activatedSource -ne $source) { throw 'L installateur est termine mais le chargeur Discord ne pointe pas vers ces sources. Consulte le journal.' }
    $injected = $true
    Enable-SaruPlugin $node $settingsFile $backup
    Write-Host ''
    Show-InstallerSection 'Termine'
    Write-Host 'Installation terminee. Relance Discord.' -ForegroundColor Green
    Write-Host 'SaruLingo est active, Translate d origine est desactive.'
    Write-Host 'Tes langues et ton service Translate sont repris si SaruLingo n avait pas encore de reglages.'
    Write-Host 'Ton autre plugin personnalise reste dans les sources compilees.'
    Write-Host "Sauvegardes et journal : $run"
    Write-Host 'Conserve ton dossier de sources de la modification choisie, Discord charge cette compilation.'
    $exitCode = 0
} catch {
    Write-Host ''
    Show-InstallerSection 'Interruption de l operation'
    Write-Host ('Installation arretee : ' + $_.Exception.Message) -ForegroundColor Red
    if ($buildStarted -and -not $buildComplete -and (Test-Path -LiteralPath (Join-Path $backup 'desktop-avant'))) {
        try {
            $expected = if ($script:ModName -eq 'Vencord') { Join-Path $source 'dist' } else { Join-Path $source 'dist\desktop' }
            if (-not (Get-EquicordRoot $source) -or [IO.Path]::GetFullPath($desktop) -ne [IO.Path]::GetFullPath($expected)) { throw 'Chemin de compilation inattendu.' }
            Get-ChildItem -LiteralPath (Join-Path $backup 'desktop-avant') -File | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $desktop $_.Name) -Force }
            Write-Host 'Compilation precedente restauree apres echec.' -ForegroundColor Yellow
        } catch { Write-Host 'Le retour de compilation demande une restauration depuis la sauvegarde indiquee ci-dessous.' -ForegroundColor Yellow }
    }
    if ($injected) { Write-Host 'La compilation est installee. Active SaruLingo manuellement dans Equicord > Plugins et desactive Translate.' }
    Write-Host "Journal et sauvegardes disponibles dans : $run"
    if ($script:ToolLog) { Write-Host ('Details techniques : ' + $script:ToolLog) -ForegroundColor Gray }
    Write-Host 'Aucun autre dossier de plugin n est supprime. Corrige l erreur puis relance.'
} finally {
    if ($transcriptStarted) { Stop-Transcript | Out-Null }
    if (-not $env:SARUTRANSLATE_NO_PAUSE) { Read-Host 'Appuie sur Entree pour fermer' | Out-Null }
}
exit $exitCode
