param([string]$Workspace = (Get-Location).Path)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'install.ps1') -LibraryOnly
$fixture = Join-Path $Workspace ('work\installer-modes-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture -Force | Out-Null
$script:Count = 0
function Check([bool]$Condition, [string]$Label) { if (-not $Condition) { throw "ECHEC : $Label" }; $script:Count++; Write-Host "OK : $Label" }
function Rejected([scriptblock]$Action, [string]$Label) { $failed = $false; try { & $Action } catch { $failed = $true }; Check $failed $Label }
function Wait-DiscordClosed { param([string]$Name) }
function Read-Host { param([string]$Prompt); return $script:Choice }
$oldLocal = $env:LOCALAPPDATA
$oldApp = $env:APPDATA
$oldVencord = $env:VENCORD_USER_DATA_DIR
$oldEquicord = $env:EQUICORD_USER_DATA_DIR
$oldDiscord = $env:DISCORD_USER_DATA_DIR
try {
    $env:LOCALAPPDATA = Join-Path $fixture 'local'
    $env:APPDATA = Join-Path $fixture 'roaming'
    $env:VENCORD_USER_DATA_DIR = $null; $env:EQUICORD_USER_DATA_DIR = $null; $env:DISCORD_USER_DATA_DIR = $null
    foreach ($name in @('Discord', 'DiscordCanary', 'DiscordPTB')) {
        $resources = Join-Path $env:LOCALAPPDATA ($name + '\app-1.2.3\resources')
        New-Item -ItemType Directory -Path $resources -Force | Out-Null
        [IO.File]::WriteAllText((Join-Path (Split-Path -Parent $resources) ($name + '.exe')), '')
        Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-original-app.asar') -Destination (Join-Path $resources 'app.asar')
    }
    $targets = @(Get-DiscordTargets)
    Check ($targets.Count -eq 3) 'Discord, Canary et PTB detectes'
    for ($i = 0; $i -lt 3; $i++) {
        $script:Choice = [string]($i + 1)
        Check ((Select-DiscordTarget $targets).Name -eq @('Discord', 'DiscordCanary', 'DiscordPTB')[$i]) 'Choix exact de la version Discord'
    }
    $script:Choice = '3'
    Rejected { Select-DiscordTarget @($targets[0]) } 'Version absente refusee sans remplacement'
    foreach ($mod in @('Equicord', 'Vencord')) {
        $script:ModName = $mod
        Check ((Get-EquicordDataRoot) -eq (Join-Path $env:APPDATA $mod)) 'Dossier de reglages propre a chaque modification'
        $repo = Join-Path $fixture $mod
        foreach ($folder in @('src', 'scripts\build', '.git', 'dist')) { New-Item -ItemType Directory -Path (Join-Path $repo $folder) -Force | Out-Null }
        [IO.File]::WriteAllText((Join-Path $repo 'package.json'), ('{"name":"' + $mod.ToLowerInvariant() + '"}'))
        [IO.File]::WriteAllText((Join-Path $repo 'pnpm-lock.yaml'), '')
        [IO.File]::WriteAllText((Join-Path $repo 'scripts\build\build.mjs'), '')
        $desktop = if ($mod -eq 'Vencord') { Join-Path $repo 'dist' } else { Join-Path $repo 'dist\desktop' }
        New-Item -ItemType Directory -Path $desktop -Force | Out-Null
        [IO.File]::WriteAllText((Join-Path $desktop 'patcher.js'), 'test only')
        Check ((Get-EquicordRoot $repo) -eq $repo) 'Sources de la modification choisie reconnues'
        $target = if ($mod -eq 'Equicord') { $targets[0] } else { $targets[1] }
        $state = Join-Path $fixture ('state-' + $mod)
        $backup = Join-Path $state 'installations\first\sauvegardes'
        New-Item -ItemType Directory -Path $backup -Force | Out-Null
        Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-original-app.asar') -Destination (Join-Path $backup 'discord-original.asar')
        $metadata = @{ Root = $target.Root; Loader = $target.Loader; Hash = (Get-FileHash -LiteralPath (Join-Path $backup 'discord-original.asar')).Hash }
        [IO.File]::WriteAllText((Join-Path $backup 'discord-original-meta.json'), ($metadata | ConvertTo-Json))
        Set-ModLoader $target.Loader $desktop $backup
        Check ((Get-LoaderSource $target.Loader) -eq $repo) 'Chargeur installe vers la compilation choisie'
        Check ((Get-Item -LiteralPath (Join-Path (Split-Path -Parent $target.Loader) '_app.asar')).Length -gt 1000000) 'Veritable archive Discord conservee'
        Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-loader-before-repair.asar') -Destination (Join-Path (Split-Path -Parent $target.Loader) '_app.asar') -Force
        Ensure-DiscordLaunchChain $target $state (Join-Path $state 'installations\repair')
        Assert-DiscordLaunchChain $target.Loader
        Check ((Get-LoaderSource $target.Loader) -eq $repo) 'Reparation du faux original sans perdre la compilation'
        $untouched = Join-Path $fixture ('valid-preflight-' + $mod)
        Ensure-DiscordLaunchChain $target $state $untouched
        Check (-not (Test-Path -LiteralPath $untouched)) 'Demarrage valide non modifie par le controle prealable'
    }
    $script:ModName = 'Vencord'
    Check ($null -eq (Get-EquicordRoot (Join-Path $fixture 'Equicord'))) 'Sources de l autre modification refusees'
    $equicordIndex = Join-Path $targets[0].Loader 'index.js'
    $equicordHash = (Get-FileHash -LiteralPath $equicordIndex).Hash
    Rejected { Set-ModLoader $targets[0].Loader (Join-Path $fixture 'Vencord\dist') (Join-Path $fixture 'wrong-mod') } 'Une autre modification existante n est pas ecrasee'
    Check ((Get-FileHash -LiteralPath $equicordIndex).Hash -eq $equicordHash) 'Chargeur de l autre modification conserve'
    Set-ModLoader $targets[2].Loader (Join-Path $fixture 'Vencord\dist') (Join-Path $fixture 'ptb-install')
    Repair-DiscordLaunch $targets[2] (Join-Path $fixture 'empty-state') (Join-Path $fixture 'ptb-repair')
    Check ((Get-LoaderSource $targets[2].Loader) -eq (Join-Path $fixture 'Vencord')) 'Reparation avec archive locale valide meme sans ancienne sauvegarde'
    $newResources = Join-Path $targets[2].Root 'app-1.2.4\resources'
    New-Item -ItemType Directory -Path $newResources -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-original-app.asar') -Destination (Join-Path $newResources 'app.asar')
    $target = [PSCustomObject]@{ Name = 'DiscordPTB'; Root = $targets[2].Root; Loader = (Join-Path $newResources 'app.asar') }
    $before = (Get-FileHash -LiteralPath $target.Loader).Hash
    Rejected { Repair-DiscordLaunch $target (Join-Path $fixture 'state-Vencord') (Join-Path $fixture 'repair-wrong-version') } 'Reparation sans sauvegarde de la meme version refusee'
    Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-loader-before-repair.asar') -Destination (Join-Path $newResources '_app.asar')
    Rejected { Ensure-DiscordLaunchChain $target (Join-Path $fixture 'state-Vencord') (Join-Path $fixture 'preflight-wrong-version') } 'Mise a jour bloquee si aucune reparation verifiee ne convient'
    Check ((Get-FileHash -LiteralPath $target.Loader).Hash -eq $before) 'Lanceur inchange apres refus de reparation'
    Show-SaruBanner
    Write-Host "RESULTAT : $script:Count controles reussis. Aucun Discord reel modifie."
} finally {
    $env:LOCALAPPDATA = $oldLocal; $env:APPDATA = $oldApp
    $env:VENCORD_USER_DATA_DIR = $oldVencord; $env:EQUICORD_USER_DATA_DIR = $oldEquicord; $env:DISCORD_USER_DATA_DIR = $oldDiscord
}
