import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dirs = [];
const complete = [
    "## Windows",
    "## Linux",
    "releases/download/v1.0.4/SaruLingo-Installation.zip",
    "releases/download/v1.0.4/Guide-SaruLingo.html",
    "releases/download/v1.0.4/SaruLingo-Linux-1.0.4.tar.gz",
    "releases/download/v1.0.4/SHA256SUMS.txt",
    ""
].join("\n");

after(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function fixture({ notes, changelog = "## 1.0.4\n" }) {
    const dir = mkdtempSync(join(tmpdir(), "sarulingo-release-"));
    dirs.push(dir);
    mkdirSync(join(dir, "scripts"), { recursive: true });
    mkdirSync(join(dir, "releases"), { recursive: true });
    copyFileSync(join(root, "scripts/check-release.mjs"), join(dir, "scripts/check-release.mjs"));
    writeFileSync(join(dir, "package.json"), JSON.stringify({ version: "1.0.4" }));
    writeFileSync(join(dir, "CHANGELOG.md"), changelog);
    if (notes !== null) writeFileSync(join(dir, "releases/v1.0.4.md"), notes);
    return dir;
}

function run(dir) {
    return spawnSync(process.execPath, [join(dir, "scripts/check-release.mjs")], { encoding: "utf8" });
}

test("missing notes are refused", () => {
    const result = run(fixture({ notes: null }));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Missing release notes/);
});

test("incomplete notes are refused", () => {
    const result = run(fixture({ notes: "## Windows\n## Linux\nreleases/download/v1.0.4/SaruLingo-Installation.zip\n" }));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /does not link .*Guide-SaruLingo\.html/);
    assert.match(result.stderr, /does not link .*SaruLingo-Linux-1\.0\.4\.tar\.gz/);
    assert.match(result.stderr, /does not link .*SHA256SUMS\.txt/);
});

test("links for another tag are refused", () => {
    const result = run(fixture({ notes: complete.replaceAll("v1.0.4/", "v9.9.9/") }));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /does not link/);
});

test("a longer changelog version does not match", () => {
    const result = run(fixture({ notes: complete, changelog: "## 1.0.40\n" }));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /CHANGELOG\.md has no "## 1\.0\.4"/);
});

test("a Windows heading with a suffix is refused", () => {
    const result = run(fixture({ notes: complete.replace("## Windows", "## Windows-foo") }));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /has no "## Windows"/);
});

test("CRLF notes and changelog are accepted", () => {
    const result = run(fixture({ notes: complete.replaceAll("\n", "\r\n"), changelog: "## 1.0.4\r\n" }));
    assert.equal(result.status, 0);
    assert.match(result.stdout, /OK/);
});

test("complete notes are accepted", () => {
    const result = run(fixture({ notes: complete }));
    assert.equal(result.status, 0);
    assert.match(result.stdout, /OK/);
});
