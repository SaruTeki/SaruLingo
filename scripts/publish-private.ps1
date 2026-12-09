param([string]$Owner='SaruTeki',[string]$Name='SaruLingo-private')
# Private-only helper: the default target is SaruLingo-private and it creates a draft release.
# It never publishes the public release.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
if(-not (Get-Command gh -ErrorAction SilentlyContinue)){throw 'GitHub CLI is required. Install GitHub CLI from cli.github.com, then run gh auth login.'}
& gh auth status
if($LASTEXITCODE){throw 'Sign in with gh auth login before publishing. Do not paste a token into this script.'}
$login=(& gh api user --jq .login).Trim()
if($LASTEXITCODE -or $login -ne $Owner){throw 'Authenticated GitHub account does not match the requested owner.'}
$repository=$Owner+'/'+$Name
$existing=& gh repo view $repository --json nameWithOwner,visibility 2>$null
$repoExists=$LASTEXITCODE -eq 0
if($repoExists){
    $repoInfo=$existing | ConvertFrom-Json
    if($repoInfo.visibility -eq 'PUBLIC'){throw 'This helper creates a draft release in a private repository. Use the GitHub Release workflow to publish the public release.'}
}
$version=(Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
$tag='v'+$version
$notes=Join-Path $root ('releases/'+$tag+'.md')
if(-not (Test-Path -LiteralPath $notes)){throw ('Release notes not found: '+$notes)}
& (Join-Path $PSScriptRoot 'build-release.ps1')
if($LASTEXITCODE){throw 'Release build failed'}
if(-not (Test-Path -LiteralPath (Join-Path $root '.git'))){throw 'Initialize and review the local Git repository before publishing.'}
$dirty=& git -C $root status --porcelain
if($dirty){throw 'Commit the reviewed source changes before publishing.'}
if($repoExists){
    $origin=& git -C $root remote get-url origin 2>$null
    if(-not $origin){& git -C $root remote add origin ('https://github.com/'+$repository+'.git')}
    elseif($origin -notmatch ([regex]::Escape($repository)+'(?:\.git)?$')){throw 'The origin remote points to a different repository.'}
    & git -C $root push -u origin main
}else{
    & gh repo create $repository --private --source $root --remote origin --push
}
if($LASTEXITCODE){throw 'Repository publication failed'}
& gh release view $tag --repo $repository *> $null
if($LASTEXITCODE -eq 0){Write-Host 'The release already exists. Existing assets were not overwritten.';exit 0}
& gh release create $tag --repo $repository --draft --target main --title ('SaruLingo '+$version) --notes-file $notes (Join-Path $root 'build/SaruLingo-Installation.zip') (Join-Path $root 'build/Guide-SaruLingo.html') (Join-Path $root 'build/SHA256SUMS.txt')
if($LASTEXITCODE){throw 'Draft release creation failed'}
Write-Host ('Private draft release ready (not visible to members): https://github.com/'+$repository)
Write-Host 'Publish the public release with the GitHub Release workflow. A draft or prerelease does not trigger the plugin update check.'
