param([string]$Owner='SaruTeki',[string]$Name='SaruLingo')
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
if(-not (Get-Command gh -ErrorAction SilentlyContinue)){throw 'GitHub CLI is required. Install GitHub CLI from cli.github.com, then run gh auth login.'}
& gh auth status
if($LASTEXITCODE){throw 'Sign in with gh auth login before publishing. Do not paste a token into this script.'}
$login=(& gh api user --jq .login).Trim()
if($LASTEXITCODE -or $login -ne $Owner){throw 'Authenticated GitHub account does not match the requested owner.'}
& (Join-Path $PSScriptRoot 'build-release.ps1')
if($LASTEXITCODE){throw 'Release build failed'}
if(-not (Test-Path -LiteralPath (Join-Path $root '.git'))){throw 'Initialize and review the local Git repository before publishing.'}
$dirty=& git -C $root status --porcelain
if($dirty){throw 'Commit the reviewed source changes before publishing.'}
$repository=$Owner+'/'+$Name
$existing=& gh repo view $repository --json nameWithOwner --jq .nameWithOwner 2>$null
if($LASTEXITCODE -eq 0){
    $origin=& git -C $root remote get-url origin 2>$null
    if(-not $origin){& git -C $root remote add origin ('https://github.com/'+$repository+'.git')}
    elseif($origin -notmatch ([regex]::Escape($repository)+'(?:\.git)?$')){throw 'The origin remote points to a different repository.'}
    & git -C $root push -u origin main
}else{
    & gh repo create $repository --private --source $root --remote origin --push
}
if($LASTEXITCODE){throw 'Repository publication failed'}
& gh release view v1.0.0 --repo $repository *> $null
if($LASTEXITCODE -eq 0){Write-Host 'The release already exists. Existing assets were not overwritten.';exit 0}
& gh release create v1.0.0 --repo $repository --draft --target main --title 'SaruLingo 1.0.0' --notes-file (Join-Path $root 'releases/v1.0.0.md') (Join-Path $root 'build/SaruLingo-Installation.zip') (Join-Path $root 'build/Guide-SaruLingo.html') (Join-Path $root 'build/SHA256SUMS.txt')
if($LASTEXITCODE){throw 'Draft release creation failed'}
Write-Host ('Private repository and draft release ready: https://github.com/'+$repository)
