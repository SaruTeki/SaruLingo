import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const payload = readFileSync(new URL("../build/payload.zip", import.meta.url));
const hash = createHash("sha256").update(payload).digest("hex");
const version = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const catalog = readFileSync(new URL("localization.json", import.meta.url), "utf8");
const rows = JSON.parse(catalog);
if (!rows.every(row => row.length === 5 && row.every(value => typeof value === "string" && value.length))) throw new Error("Invalid installer translations");
if (new Set(rows.map(row => row[0])).size !== rows.length) throw new Error("Duplicate installer translations");
const powershell = readFileSync(new URL("install.ps1", import.meta.url), "utf8").replace("__PAYLOAD_SHA256__", hash).replace("__INSTALLER_TRANSLATIONS__", Buffer.from(catalog).toString("base64")).replaceAll("__VERSION__", version);
if (powershell.includes("__VERSION__")) throw new Error("Version token was not replaced");
if (/[^\x00-\x7f]/.test(powershell)) throw new Error("Le lanceur doit rester ASCII pour Windows PowerShell 5.1.");
const launcher = `@echo off
setlocal
title SaruLingo - Installation
set "SARUTRANSLATE_SELF=%~f0"
set "SARUTRANSLATE_SOURCE=%~1"
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:SARUTRANSLATE_SELF); $m=[regex]::Match($t,'(?ms)^# SARU-PS-BEGIN\\r?\\n(.*?)^# SARU-PAYLOAD-BEGIN\\r?$'); if(-not $m.Success){Write-Host 'Installateur incomplet.'; exit 2}; & ([scriptblock]::Create($m.Groups[1].Value))"
set "SARU_EXIT=%ERRORLEVEL%"
echo.
exit /b %SARU_EXIT%
# SARU-PS-BEGIN
`;
const base64 = payload.toString("base64").match(/.{1,120}/g).join("\n");
const content = launcher + powershell.trimEnd() + "\n# SARU-PAYLOAD-BEGIN\n" + base64 + "\n";
writeFileSync(new URL("../build/Installer-SaruLingo.cmd", import.meta.url), content.replace(/\r?\n/g, "\r\n"), "ascii");
writeFileSync(new URL("../build/Installer-SaruLingo-corrige.cmd", import.meta.url), content.replace(/\r?\n/g, "\r\n"), "ascii");
console.log(JSON.stringify({ bytes: content.length, payloadSha256: hash }));
