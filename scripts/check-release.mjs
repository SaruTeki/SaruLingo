import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const notesPath = join(root, "releases", `v${version}.md`);
const assets = [
    "SaruLingo-Installation.zip",
    "Guide-SaruLingo.html",
    `SaruLingo-Linux-${version}.tar.gz`,
    "SHA256SUMS.txt"
];
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const errors = [];
let notes = "";
let notesMissing = false;
try {
    notes = readFileSync(notesPath, "utf8");
} catch {
    notesMissing = true;
    errors.push(`Missing release notes: releases/v${version}.md`);
}
if (!notesMissing && !notes.trim()) errors.push(`Empty release notes: releases/v${version}.md`);
if (!notesMissing) {
    const download = `releases/download/v${version}/`;
    for (const asset of assets) {
        if (!notes.includes(download + asset)) errors.push(`releases/v${version}.md does not link ${download + asset}`);
    }
    for (const heading of ["Windows", "Linux"]) {
        if (!new RegExp(`^## ${heading}(?:\\s|$)`, "m").test(notes)) errors.push(`releases/v${version}.md has no "## ${heading}" section`);
    }
}
let changelog = "";
try {
    changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
} catch {
    errors.push("Missing CHANGELOG.md");
}
if (changelog && !new RegExp(`^## ${escapeRegex(version)}$`, "m").test(changelog)) errors.push(`CHANGELOG.md has no "## ${version}" section`);
if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
}
console.log(`OK: release notes and changelog are ready for ${version}.`);
