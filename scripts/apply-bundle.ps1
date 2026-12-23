<#
.SYNOPSIS
    Pakt een gedownloade bundle-ZIP uit in de WebStorm repo-root, ruimt de ZIP op en draait de verify-stap.

.DESCRIPTION
    Interactieve bundle-watcher voor het War of Five Rifts-project. Toont de Downloads- en repo-locatie,
    controleert of er exact een .zip-bestand klaarstaat (bij 0 of >1 ZIP's volgt een melding/fout zonder
    te overschrijven), pakt de inhoud via een tijdelijke staging-map uit naar de repo-root (met
    uitsluiting van o.a. .git, node_modules en dist), verwijdert de verwerkte ZIP, toont `git status -s`
    en voert optioneel `npm run verify` uit. Draait in een loop met y/n-hercheck en 'exit' om te stoppen.

.EXAMPLE
    Vanuit de repo-root (War-of-Five-Rifts):
    powershell -ExecutionPolicy Bypass -File .\scripts\apply-bundle.ps1
    powershell -ExecutionPolicy Bypass -File .\apply-bundle.ps1

.EXAMPLE
    Vanuit de scripts-map, zonder verify-stap:
    powershell -ExecutionPolicy Bypass -File .\scripts\apply-bundle.ps1 -SkipVerify
#>

[CmdletBinding()]
param(
    [string]$RepoRoot = "C:\Users\Gebruiker\WebstormProjects\War-of-Five-Rifts",
    [string]$DownloadsDir = (Join-Path $env:USERPROFILE "Downloads"),
    [switch]$SkipVerify
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $DownloadsDir -PathType Container)) {
    throw "Downloads-map niet gevonden: $DownloadsDir"
}
if (-not (Test-Path -LiteralPath $RepoRoot -PathType Container)) {
    throw "WebStorm repo root niet gevonden: $RepoRoot"
}

function Invoke-BundleSync {
    param(
        [string]$SourceRepoRoot,
        [string]$SourceDownloadsDir,
        [bool]$RunVerify
    )

    Write-Host "`nDownloads locatie: $SourceDownloadsDir" -ForegroundColor Cyan
    Write-Host "Repo root:         $SourceRepoRoot" -ForegroundColor Cyan

    $zips = @(Get-ChildItem -LiteralPath $SourceDownloadsDir -Filter "*.zip" -File)

    if ($zips.Count -eq 0) {
        Write-Host "Geen .zip-bestand gevonden in '$SourceDownloadsDir'." -ForegroundColor Yellow

        $pendingFiles = @(
        Get-ChildItem -LiteralPath $SourceDownloadsDir -File |
                Where-Object { $_.Name -like "*zip*" -or $_.Extension -in @(".crdownload", ".tmp", ".part") }
        )
        if ($pendingFiles.Count -gt 0) {
            Write-Host "Nog bezig/afwijkend bestand gevonden:" -ForegroundColor Yellow
            $pendingFiles | ForEach-Object { Write-Host "  - $($_.Name)" -ForegroundColor Yellow }
        }
        return
    }

    if ($zips.Count -gt 1) {
        Write-Host "Fout: er zijn $($zips.Count) ZIP-bestanden gevonden in '$SourceDownloadsDir':" -ForegroundColor Red
        $zips | ForEach-Object { Write-Host "  - $($_.Name)" -ForegroundColor Red }
        Write-Host "Los dit handmatig op zodat er exact 1 ZIP overblijft (en kies daarna 'y' om opnieuw te checken)." -ForegroundColor Red
        return
    }

    $zipFile = $zips[0]
    Write-Host "Gevonden ZIP:      $($zipFile.FullName)" -ForegroundColor Green

    $stagingDir = Join-Path $env:TEMP ("riftfall_bundle_" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $stagingDir | Out-Null

    try {
        Write-Host "Uitpakken naar tijdelijke map..." -ForegroundColor Cyan
        Expand-Archive -LiteralPath $zipFile.FullName -DestinationPath $stagingDir -Force

        $stagingItems = @(Get-ChildItem -LiteralPath $stagingDir)
        $sourceRoot = $stagingDir
        if ($stagingItems.Count -eq 1 -and $stagingItems[0].PSIsContainer) {
            $candidateName = $stagingItems[0].Name
            if ($candidateName -in @("War-of-Five-Rifts", "repo_extract", "repo_full_v2")) {
                Write-Host "Let op: ZIP bevat submap '$candidateName' als root; inhoud daarvan wordt gebruikt." -ForegroundColor Yellow
                $sourceRoot = $stagingItems[0].FullName
            }
        }

        Write-Host "Synchroniseren naar WebStorm repo root..." -ForegroundColor Cyan
        $robocopyArgs = @(
            $sourceRoot,
            $SourceRepoRoot,
            "/E",
            "/XD", ".git", "node_modules", "dist", ".test-build",
            "/NFL", "/NDL", "/NJH", "/NJS", "/NP"
        )
        & robocopy @robocopyArgs | Out-Null
        $rc = $LASTEXITCODE
        if ($rc -ge 8) {
            throw "Robocopy mislukt met exit code $rc."
        }

        Remove-Item -LiteralPath $zipFile.FullName -Force
        Write-Host "ZIP verwijderd:    $($zipFile.Name)" -ForegroundColor Green
    }
    finally {
        if (Test-Path -LiteralPath $stagingDir) {
            Remove-Item -LiteralPath $stagingDir -Recurse -Force -ErrorAction SilentlyContinue
        }
    }

    Push-Location -LiteralPath $SourceRepoRoot
    try {
        Write-Host "`nGit status na sync:" -ForegroundColor Cyan
        git status -s

        if ($RunVerify -and (Test-Path "package.json")) {
            Write-Host "`nVerify stap starten..." -ForegroundColor Cyan
            npm run verify
            if ($LASTEXITCODE -eq 0) {
                Write-Host "Verify geslaagd." -ForegroundColor Green
            }
            else {
                Write-Host "Verify gefaald (exit code $LASTEXITCODE)." -ForegroundColor Red
            }
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host "Bundle watcher gestart. Typ 'exit' om te stoppen." -ForegroundColor Magenta
Write-Host "Downloads locatie: $DownloadsDir" -ForegroundColor Cyan

while ($true) {
    try {
        Invoke-BundleSync -SourceRepoRoot $RepoRoot -SourceDownloadsDir $DownloadsDir -RunVerify (-not $SkipVerify)
    }
    catch {
        Write-Host "Fout (regel $($_.InvocationInfo.ScriptLineNumber)): $($_.Exception.Message)" -ForegroundColor Red
    }

    $shouldCheckAgain = $false

    while ($true) {
        $choice = (Read-Host "`nOpnieuw checken op een nieuwe ZIP? [y/n] (of 'exit')").Trim().ToLowerInvariant()

        switch ($choice) {
            "y" {
                $shouldCheckAgain = $true
            }
            "n" {
                Write-Host "Gestopt (watcher blijft wachten op 'exit' of 'y' - typ 'exit' om te sluiten)." -ForegroundColor Yellow
            }
            { $_ -in @("exit", "quit", "q") } {
                Write-Host "Script afgesloten." -ForegroundColor Cyan
                return
            }
            default {
                Write-Host "Ongeldige invoer. Gebruik 'y', 'n' of 'exit'." -ForegroundColor DarkYellow
            }
        }

        if ($shouldCheckAgain) {
            break
        }
    }
}