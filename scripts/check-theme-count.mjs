import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = path => readFileSync(join(root, path), "utf8");
const errors = [];

const source = read("src/userplugins/saruTranslate/themes.ts");
const defined = [...source.matchAll(/\{\s*"?id"?\s*:/g)].length;
const orderedBlock = source.match(/export const orderedThemes = \[([\s\S]*?)\]/)?.[1];
const ordered = orderedBlock ? [...orderedBlock.matchAll(/"([^"]+)"/g)].length : 0;
const count = orderedBlock ? ordered : defined;

if (!defined) errors.push("themes.ts: no theme found");
if (!orderedBlock) errors.push("themes.ts: orderedThemes not found");
else if (ordered !== defined) errors.push(`themes.ts defines ${defined} themes but orderedThemes lists ${ordered}`);

const readme = read("README.md").match(/Choose from (\d+) themes/);
if (!readme) errors.push('README.md: "Choose from N themes" not found');
else if (Number(readme[1]) !== count) errors.push(`README.md states ${readme[1]} themes, code shows ${count}`);

const themeWord = /th[eè]mes?|thema|temas?/i;
const files = readdirSync(join(root, "docs/guide/locales")).filter(file => file.endsWith(".json")).sort();
if (!files.length) errors.push("docs/guide/locales: no locale found");
for (const file of files) {
    const path = `docs/guide/locales/${file}`;
    const locale = JSON.parse(read(path));
    const steps = locale.sections?.find(section => section.id === "appearance")?.steps ?? [];
    const values = [...new Set(steps.filter(step => themeWord.test(step)).flatMap(step => step.match(/\b\d+\b/g) ?? []))];
    if (values.length !== 1) errors.push(`${path}: expected one theme count in the appearance steps, found ${values.join(", ") || "none"}`);
    else if (Number(values[0]) !== count) errors.push(`${path} states ${values[0]} themes, code shows ${count}`);
}

const installerCounts = [...read("docs/INSTALLER.txt").matchAll(/(\d+) (?:visual )?themes/g)].map(match => Number(match[1]));
if (!installerCounts.length) errors.push("docs/INSTALLER.txt: no theme count found");
for (const value of installerCounts) if (value !== count) errors.push(`docs/INSTALLER.txt states ${value} themes, code shows ${count}`);

if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
}
console.log(`OK: ${count} themes match themes.ts, README.md, the five guide languages and docs/INSTALLER.txt.`);
