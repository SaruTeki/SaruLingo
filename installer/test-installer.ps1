param([string]$Workspace = (Get-Location).Path)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'install.ps1') -LibraryOnly
$fixture = Join-Path $Workspace ('work\installer-tests-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture -Force | Out-Null
$script:Count = 0
function Assert-Test([bool]$Condition, [string]$Name) {
    if (-not $Condition) { throw "ECHEC : $Name" }
    $script:Count++
    Write-Host "OK : $Name"
}
function Assert-Throws([scriptblock]$Action, [string]$Name) {
    $rejected = $false
    try { & $Action | Out-Null } catch { $rejected = $true }
    Assert-Test $rejected $Name
}
$repo = Join-Path $fixture 'sources & (copie) [edition]'
foreach ($folder in @('src\userplugins\monAutrePlugin', 'scripts\build', '.git')) {
    New-Item -ItemType Directory -Path (Join-Path $repo $folder) -Force | Out-Null
}
[IO.File]::WriteAllText((Join-Path $repo 'package.json'), '{"name":"equicord","packageManager":"pnpm@12.18.0"}')
[IO.File]::WriteAllText((Join-Path $repo 'scripts\build\build.mjs'), '')
[IO.File]::WriteAllText((Join-Path $repo 'pnpm-lock.yaml'), '')
$other = Join-Path $repo 'src\userplugins\monAutrePlugin\index.ts'
[IO.File]::WriteAllText($other, 'export default "ne pas modifier";')
$otherBefore = (Get-FileHash -LiteralPath $other).Hash
Assert-Test ((Get-EquicordRoot $repo) -eq $repo) 'Reconnaissance des sources et chemins avec espaces, parentheses, esperluette et crochets'
Assert-Test ($null -eq (Get-EquicordRoot $fixture)) 'Dossier non Equicord refuse'
$loader = Join-Path $fixture 'app.asar'
$loadPath = Join-Path $repo 'dist\desktop'
[IO.File]::WriteAllText($loader, ('header' + [char]0 + 'require(' + (ConvertTo-Json -InputObject $loadPath -Compress) + ')'))
Assert-Test ((Get-LoaderSource $loader) -eq $repo) 'Detection des sources depuis le chargeur Discord sans executer son code'
$installer = Join-Path $Workspace 'work\release-1.1.0\Installer-SaruLingo.cmd'
$raw = [IO.File]::ReadAllText($installer)
$hashMatch = [regex]::Match($raw, '\$ExpectedPayloadHash = ''([a-f0-9]{64})''')
Assert-Test $hashMatch.Success 'Empreinte de l archive integree dans le fichier unique'
$payloadHash = $hashMatch.Groups[1].Value
$plugin = Expand-PluginPayload $installer (Join-Path $fixture 'extrait') $payloadHash
Assert-Test (Test-Path -LiteralPath (Join-Path $plugin 'LICENSE')) 'Sources et licence disponibles sans telechargement'
$backup = Join-Path $fixture 'sauvegardes'
$target = Copy-SaruPlugin $plugin $repo $backup
Assert-Test (Test-Path -LiteralPath (Join-Path $target 'index.tsx')) 'Copie du plugin dans userplugins'
Assert-Test (((Get-FileHash -LiteralPath $other).Hash) -eq $otherBefore) 'Autre plugin personnalise strictement inchange'
[IO.File]::WriteAllText((Join-Path $target 'index.tsx'), 'ancienne version personnalisee')
$null = Copy-SaruPlugin $plugin $repo $backup
Assert-Test ([IO.File]::ReadAllText((Join-Path $backup 'saruTranslate-avant\index.tsx')) -eq 'ancienne version personnalisee') 'Sauvegarde avant remplacement du plugin'
$tampered = Join-Path $fixture 'archive-corrompue.cmd'
$match = [regex]::Match($raw, '(?ms)^# SARU-PAYLOAD-BEGIN\r?\n([A-Za-z0-9+/=\r\n]+)\z')
$offset = $match.Groups[1].Index
$replacement = if ($raw[$offset] -eq 'A') { 'B' } else { 'A' }
[IO.File]::WriteAllText($tampered, $raw.Substring(0, $offset) + $replacement + $raw.Substring($offset + 1))
Assert-Throws { Expand-PluginPayload $tampered (Join-Path $fixture 'corrompu') $payloadHash } 'Archive endommagee refusee avant extraction'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$slipZip = Join-Path $fixture 'chemin-interdit.zip'
$zip = [IO.Compression.ZipFile]::Open($slipZip, [IO.Compression.ZipArchiveMode]::Create)
try {
    $entry = $zip.CreateEntry('../echappe.txt')
    $writer = New-Object IO.StreamWriter($entry.Open())
    try { $writer.Write('ne doit pas sortir') } finally { $writer.Dispose() }
} finally { $zip.Dispose() }
$slipSelf = Join-Path $fixture 'chemin-interdit.cmd'
[IO.File]::WriteAllText($slipSelf, "# SARU-PAYLOAD-BEGIN`r`n" + [Convert]::ToBase64String([IO.File]::ReadAllBytes($slipZip)) + "`r`n")
$slipHash = (Get-FileHash -LiteralPath $slipZip -Algorithm SHA256).Hash
Assert-Throws { Expand-PluginPayload $slipSelf (Join-Path $fixture 'slip') $slipHash } 'Chemin sortant de l archive refuse'
Assert-Test (-not (Test-Path -LiteralPath (Join-Path $fixture 'slip\echappe.txt'))) 'Aucun fichier ecrit hors du dossier d extraction'
$node = (Get-Command node.exe).Source
$settings = Join-Path $fixture 'reglages & (test)\settings.json'
New-Item -ItemType Directory -Path (Split-Path -Parent $settings) -Force | Out-Null
$settingsOriginal = '{"themeLinks":["theme.css"],"plugins":{"Translate":{"enabled":true,"autoTranslate":true,"sentOutput":"ja","deeplApiKey":"faux-secret-test"},"MonAutrePlugin":{"enabled":true,"mot":"original","valeurs":[1,2,3]}}}'
[IO.File]::WriteAllText($settings, $settingsOriginal)
$activationBackup = Join-Path $fixture 'activation'
New-Item -ItemType Directory -Path $activationBackup -Force | Out-Null
Enable-SaruPlugin $node $settings $activationBackup
$configured = [IO.File]::ReadAllText($settings) | ConvertFrom-Json
Assert-Test ($configured.plugins.SaruLingo.enabled -and -not $configured.plugins.Translate.enabled) 'Activation automatique et desactivation du Translate original'
Assert-Test ($configured.plugins.SaruLingo.sentOutput -eq 'ja' -and $configured.plugins.SaruLingo.autoTranslate -and $configured.plugins.SaruLingo.protectedWords -eq 'np') 'Reprise des preferences et mot np protege'
Assert-Test ($configured.plugins.MonAutrePlugin.enabled -and $configured.plugins.MonAutrePlugin.mot -eq 'original' -and $configured.themeLinks[0] -eq 'theme.css') 'Autres reglages conserves'
Assert-Test ([IO.File]::ReadAllText((Join-Path $activationBackup 'settings-avant.json')) -eq $settingsOriginal) 'Copie exacte des reglages avant activation'
$configured.plugins.SaruLingo.protectedWords = "np`ngg"
$configured | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $settings -Encoding UTF8
$secondBackup = Join-Path $fixture 'activation-bis'
New-Item -ItemType Directory -Path $secondBackup -Force | Out-Null
Enable-SaruPlugin $node $settings $secondBackup
$configuredAgain = [IO.File]::ReadAllText($settings) | ConvertFrom-Json
Assert-Test ($configuredAgain.plugins.SaruLingo.protectedWords -eq "np`ngg") 'Reinstallation sans perdre la liste de mots existante'
$invalidSettings = Join-Path $fixture 'invalide.json'
[IO.File]::WriteAllText($invalidSettings, 'pas du json')
$invalidBackup = Join-Path $fixture 'activation-invalide'
New-Item -ItemType Directory -Path $invalidBackup -Force | Out-Null
Assert-Throws { Enable-SaruPlugin $node $invalidSettings $invalidBackup } 'Reglages invalides refuses et echec de commande propage'
Assert-Test ([IO.File]::ReadAllText($invalidSettings) -eq 'pas du json') 'Reglages invalides non ecrases'

function New-SourceFixture([string]$Path, [string]$CustomName) {
    foreach ($relative in @('src', 'scripts\build', '.git')) {
        New-Item -ItemType Directory -Path (Join-Path $Path $relative) -Force | Out-Null
    }
    [IO.File]::WriteAllText((Join-Path $Path 'package.json'), '{"name":"equicord","packageManager":"pnpm@12.18.0"}')
    [IO.File]::WriteAllText((Join-Path $Path 'pnpm-lock.yaml'), '')
    [IO.File]::WriteAllText((Join-Path $Path 'scripts\build\build.mjs'), '')
    if ($CustomName) { New-Item -ItemType Directory -Path (Join-Path $Path ('src\userplugins\' + $CustomName)) -Force | Out-Null }
}
$searchBase = Join-Path $fixture 'recherche'
$deepSource = Join-Path $searchBase 'dossier\projets\nom sans Equicord'
New-SourceFixture $deepSource 'autrePlugin'
$missingPlugin = Join-Path $searchBase 'mauvaise copie'
New-SourceFixture $missingPlugin ''
$cachedSource = Join-Path $searchBase 'node_modules\Equicord'
New-SourceFixture $cachedSource 'autrePlugin'
$allFound = @(Find-EquicordSources -Roots @($searchBase, $searchBase) -MaxSeconds 10)
Assert-Test ($allFound.Count -eq 2 -and $allFound -contains $deepSource -and $allFound -contains $missingPlugin) 'Recherche recursive de sources meme si le dossier ne porte pas le nom Equicord'
Assert-Test ($allFound -notcontains $cachedSource) 'Dependances node_modules exclues de la recherche'
$compatibleFound = @(Find-EquicordSources -Roots @($searchBase) -MaxSeconds 10 -CustomFolders @('autrePlugin'))
Assert-Test ($compatibleFound.Count -eq 1 -and $compatibleFound[0] -eq $deepSource) 'Copie ne contenant pas le plugin personnalise actuel eliminee'
Assert-Test ((Choose-FoundSource $compatibleFound $null) -eq $deepSource) 'Une seule copie compatible selectionnee sans intervention'
$limitedSearch = @(Find-EquicordSources -Roots @($searchBase) -MaxDepth 0 -MaxSeconds 10)
Assert-Test ($limitedSearch.Count -eq 0) 'Profondeur de recherche bornee'
$emptyChoice = Choose-FoundSource @() $null
Assert-Test ($null -eq $emptyChoice) 'Aucun dossier invente ou clone si les sources sont absentes'
New-Item -ItemType Directory -Path $loadPath -Force | Out-Null
$activeRenderer = Join-Path $loadPath 'renderer.js'
[IO.File]::WriteAllText($activeRenderer, 'folderName:"src/userplugins/monAutrePlugin",userPlugin:true; folderName:"src/userplugins/saruTranslate";')
$activeHints = Get-ActiveBuild $loader
Assert-Test ($activeHints.CustomFolders -contains 'monAutrePlugin' -and $activeHints.CustomFolders -contains 'saruTranslate') 'Plugins personnalises identifies depuis la compilation chargee par Discord'
Assert-Test (Test-CustomPluginsPresent $repo $activeHints.CustomFolders) 'Controle des plugins existants sans exiger SaruTranslate avant installation'
$otherRendererDir = Join-Path $deepSource 'dist\desktop'
New-Item -ItemType Directory -Path $otherRendererDir -Force | Out-Null
[IO.File]::WriteAllText((Join-Path $otherRendererDir 'renderer.js'), 'compilation differente')
Assert-Test ((Choose-FoundSource @($deepSource, $repo) $activeHints.RendererHash) -eq $repo) 'Bonne copie retrouvee automatiquement par empreinte de la compilation active'
$savedSourceArg = $env:SARUTRANSLATE_SOURCE
try {
    $env:SARUTRANSLATE_SOURCE = $null
    $detectedRoot = Select-Source $installer $loader (Join-Path $fixture 'etat')
    Assert-Test ($detectedRoot -eq $repo) 'Le chemin utilise par Discord est prioritaire sur la recherche et les anciennes copies'
} finally { $env:SARUTRANSLATE_SOURCE = $savedSourceArg }

$launchFolder = Join-Path $fixture 'lancement & (test)'
New-Item -ItemType Directory -Path $launchFolder -Force | Out-Null
$launchFile = Join-Path $launchFolder 'Installer-SaruTranslate.cmd'
Copy-Item -LiteralPath $installer -Destination $launchFile
$env:SARUTRANSLATE_NO_PAUSE = '1'
& $launchFile --verifier
Assert-Test ($LASTEXITCODE -eq 0) 'Vrai fichier CMD execute avec Windows PowerShell 5.1, en mode verification sans installation'
Write-Host "RESULTAT : $script:Count controles reussis. Aucune injection Discord ni installation de logiciel executee."
