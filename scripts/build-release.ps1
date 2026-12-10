$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'hash-file.ps1')
$build=Join-Path $root 'build'
$version=(Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Path $build -Force | Out-Null
$payload=Join-Path $build ('payload-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $payload | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'src\userplugins\saruTranslate') -Destination $payload -Recurse
Compress-Archive -Path (Join-Path $payload '*') -DestinationPath (Join-Path $build 'payload.zip') -Force
& node (Join-Path $root 'scripts\check-source.mjs')
if($LASTEXITCODE){throw 'Source check failed'}
& node (Join-Path $root 'docs\guide\build-guide.cjs')
if($LASTEXITCODE){throw 'Guide build failed'}
& node (Join-Path $root 'installer\build-installer.mjs')
if($LASTEXITCODE){throw 'Console installer build failed'}
& (Join-Path $root 'installer\build-gui.ps1')
if($LASTEXITCODE){throw 'GUI build failed'}
$stage=Join-Path $build ('package-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path (Join-Path $stage 'tools') -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'src\userplugins\saruTranslate') -Destination $stage -Recurse
Copy-Item -LiteralPath (Join-Path $build 'Installer-SaruLingo.exe') -Destination $stage
Copy-Item -LiteralPath (Join-Path $build 'Installer-SaruLingo.cmd') -Destination (Join-Path $stage 'tools')
Copy-Item -LiteralPath (Join-Path $root 'docs\INSTALLER.txt') -Destination (Join-Path $stage 'README.txt')
Copy-Item -LiteralPath (Join-Path $root 'LICENSE') -Destination $stage
Copy-Item -LiteralPath (Join-Path $root 'NOTICE.md') -Destination $stage
Copy-Item -LiteralPath (Join-Path $build 'Guide-SaruLingo.html') -Destination $stage
$env:SARUTRANSLATE_NO_PAUSE='1'
& (Join-Path $stage 'tools\Installer-SaruLingo.cmd') --verifier
if($LASTEXITCODE){throw 'Embedded plugin verification failed'}
$archive=Join-Path $build 'SaruLingo-Installation.zip'
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $archive -Force
$names=@('SaruLingo-Installation.zip','Guide-SaruLingo.html')
$linuxName='SaruLingo-Linux-'+$version+'.tar.gz'
if(Test-Path (Join-Path $build $linuxName)){$names+=$linuxName}
$lines=foreach($name in $names){(Get-SaruHash (Join-Path $build $name))+'  '+$name}
[IO.File]::WriteAllText((Join-Path $build 'SHA256SUMS.txt'),(($lines -join "`n")+"`n"),[Text.UTF8Encoding]::new($false))
Write-Host ('Release ready: '+$archive)

$syncTarget=$env:SARULINGO_SYNC_DIR
$syncFile=Join-Path (Join-Path $env:LOCALAPPDATA 'SaruTranslate') 'sync-target.txt'
if(-not $syncTarget -and (Test-Path $syncFile)){$syncTarget=(Get-Content $syncFile -Raw).Trim()}
if($syncTarget){
    if(Test-Path $syncTarget){
        $syncArchive=Join-Path $syncTarget 'SaruLingo-Installation.zip'
        Copy-Item -LiteralPath $archive -Destination $syncArchive -Force
        $info="SaruLingo $version`nBuild: $([DateTime]::Now.ToString('yyyy-MM-dd HH:mm'))`nSHA-256: $(Get-SaruHash $archive)`n"
        [IO.File]::WriteAllText((Join-Path $syncTarget 'SaruLingo-version.txt'),$info,[Text.UTF8Encoding]::new($false))
        Write-Host ('Local copy ready: '+$syncArchive)
    } else {
        Write-Warning ('Local sync folder not found: '+$syncTarget)
    }
}
