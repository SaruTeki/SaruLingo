param([string]$Workspace = (Get-Location).Path)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'install.ps1') -LibraryOnly
$fixture = Join-Path $Workspace ('work\launch-chain-tests-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture -Force | Out-Null
$script:Count = 0
function Check([bool]$Condition, [string]$Name) {
    if (-not $Condition) { throw "ECHEC : $Name" }
    $script:Count++
    Write-Host "OK : $Name"
}
function Rejected([scriptblock]$Action, [string]$Name) {
    $failed = $false
    try { & $Action } catch { $failed = $true }
    Check $failed $Name
}
$resources = Join-Path $fixture 'resources'
$loader = Join-Path $resources 'app.asar'
New-Item -ItemType Directory -Path $loader -Force | Out-Null
[IO.File]::WriteAllText((Join-Path $loader 'index.js'), 'require("C:/Users/Public/Equicord/dist/desktop/patcher.js");')
Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-original-app.asar') -Destination (Join-Path $resources '_app.asar')
Assert-DiscordLaunchChain $loader
Check $true 'Original Discord valide avec chargeur Equicord accepte'
Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-loader-before-repair.asar') -Destination (Join-Path $resources '_app.asar') -Force
$before = (Get-FileHash -LiteralPath (Join-Path $resources '_app.asar')).Hash
Rejected { Assert-DiscordLaunchChain $loader } 'Reproduction exacte du faux original de 198 octets refusee'
Check ((Get-FileHash -LiteralPath (Join-Path $resources '_app.asar')).Hash -eq $before) 'Verification sans modification de l archive'
[IO.File]::WriteAllText((Join-Path $resources '_app.asar'), 'invalid')
Rejected { Assert-DiscordLaunchChain $loader } 'Archive tronquee refusee'
$fresh = Join-Path $fixture 'fresh'
New-Item -ItemType Directory -Path $fresh -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $Workspace 'work\discord-original-app.asar') -Destination (Join-Path $fresh 'app.asar')
Assert-DiscordLaunchChain (Join-Path $fresh 'app.asar')
Check $true 'Installation Discord non modifiee acceptee'

$savedAppData = $env:APPDATA
$savedDiscordData = $env:DISCORD_USER_DATA_DIR
$savedEquicordData = $env:EQUICORD_USER_DATA_DIR
try {
    $env:APPDATA = Join-Path $fixture 'fake-appdata'
    $env:DISCORD_USER_DATA_DIR = $null
    $env:EQUICORD_USER_DATA_DIR = $null
    $discord = Join-Path $env:APPDATA 'discord'
    $equicord = Join-Path $env:APPDATA 'Equicord\settings'
    foreach ($path in @((Join-Path $discord 'Local Storage\leveldb'), $equicord)) { New-Item -ItemType Directory -Path $path -Force | Out-Null }
    [IO.File]::WriteAllText((Join-Path $discord 'settings.json'), '{"keep":true}')
    [IO.File]::WriteAllText((Join-Path $discord 'Local Storage\leveldb\test.log'), 'voice-keybind-theme')
    [IO.File]::WriteAllText((Join-Path $equicord 'settings.json'), '{"plugins":{"OtherPlugin":{"enabled":true}}}')
    $backup = Join-Path $fixture 'backup'
    Save-UserPreferences 'Discord' $backup
    Check ([IO.File]::ReadAllText((Join-Path $backup 'preferences-avant\Local Storage\leveldb\test.log')) -eq 'voice-keybind-theme') 'Sauvegarde des reglages locaux avant compilation'
    Check ([IO.File]::ReadAllText((Join-Path $backup 'preferences-avant\Equicord-settings\settings.json')) -match 'OtherPlugin') 'Reglages des autres plugins sauvegardes'
    Check ([IO.File]::ReadAllText((Join-Path $discord 'settings.json')) -eq '{"keep":true}') 'Reglages Discord sources conserves'
} finally {
    $env:APPDATA = $savedAppData
    $env:DISCORD_USER_DATA_DIR = $savedDiscordData
    $env:EQUICORD_USER_DATA_DIR = $savedEquicordData
}
$scriptText = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'install.ps1'))
$copyPosition = $scriptText.IndexOf('    $installedPlugin = Copy-SaruPlugin')
Check ($scriptText.IndexOf('    Wait-DiscordClosed $target.Name') -lt $copyPosition) 'Discord ferme avant modification des sources et compilation'
Check ($scriptText.IndexOf('    Ensure-DiscordLaunchChain $target $state $run') -lt $copyPosition) 'Lanceur verifie avant modification des sources et compilation'
Check ($scriptText.IndexOf('    Save-UserPreferences $target.Name $backup') -lt $copyPosition) 'Sauvegarde executee avant toute compilation'
Write-Host "RESULTAT : $script:Count controles reussis sans toucher au Discord installe."
