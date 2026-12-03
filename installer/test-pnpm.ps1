$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'install.ps1') -LibraryOnly
$node = (Get-Command node.exe).Source
$fixture = Join-Path (Get-Location).Path ('work\pnpm-repair-test-' + [guid]::NewGuid().ToString('N'))
$prefix = Join-Path $fixture 'pnpm copie (test)'
New-Item -ItemType Directory -Path $fixture -Force | Out-Null
$existing = 'C:\Users\Public\AppData\Local\SaruTranslate\outils\pnpm-12.18.0'
Copy-Item -LiteralPath $existing -Destination $prefix -Recurse
$env:npm_config_cache = Join-Path $fixture 'cache-npm'
if ($null -ne (Get-PnpmCommand $node $prefix '12.18.0')) { throw 'La copie de depart doit reproduire le lanceur incomplet signale.' }
$command = Ensure-LocalPnpm $node $prefix '12.18.0'
if ([IO.Path]::GetExtension($command.Executable) -ne '.exe') { throw 'pnpm natif non detecte.' }
$env:Path = $command.BinDirectory + ';' + (Join-Path $prefix 'node_modules\.bin') + ';' + $env:Path
$project = Join-Path $fixture 'projet avec espaces'
New-Item -ItemType Directory -Path $project -Force | Out-Null
[IO.File]::WriteAllText((Join-Path $project 'package.json'), '{"name":"test-pnpm","version":"1.0.0","scripts":{"probe":"pnpm --version"}}')
Push-Location -LiteralPath $project
try {
    Invoke-Pnpm $command @('install', '--offline')
    Invoke-Pnpm $command @('run', 'probe')
} finally { Pop-Location }
$again = Ensure-LocalPnpm $node $prefix '12.18.0'
if ($again.Executable -ne $command.Executable) { throw 'La reutilisation du pnpm repare a echoue.' }
$legacyRoot = Join-Path $fixture 'legacy\node_modules\pnpm'
New-Item -ItemType Directory -Path (Join-Path $legacyRoot 'bin') -Force | Out-Null
[IO.File]::WriteAllText((Join-Path $legacyRoot 'package.json'), '{"version":"10.0.0","bin":{"pnpm":"bin/pnpm.cjs"}}')
[IO.File]::WriteAllText((Join-Path $legacyRoot 'bin\pnpm.cjs'), 'console.log("10.0.0")')
$legacy = Get-PnpmCommand $node (Join-Path $fixture 'legacy') '10.0.0'
if (-not $legacy -or $legacy.Executable -ne $node) { throw 'Ancien format pnpm non pris en charge.' }
Write-Host 'OK : panne reproduite, reparation reelle hors Discord, pnpm natif, installation de dependances, scripts pnpm imbriques, reutilisation et ancien format verifies.'
