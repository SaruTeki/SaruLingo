import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = path => readFileSync(join(root, path), "utf8");
const errors = [];

const site = "site/";
const html = read(site + "index.html");

const sandbox = { window: {} };
vm.runInNewContext(read(site + "assets/js/i18n.js"), sandbox);
const siteData = sandbox.window.SARU_SITE;
const languages = siteData?.languages ?? [];
if (languages.join(",") !== "fr,en,de,es,pt-BR") errors.push("site i18n: expected languages fr, en, de, es, pt-BR");

const flatten = (value, prefix, out) => {
    if (value && typeof value === "object") {
        for (const key of Object.keys(value)) flatten(value[key], prefix ? `${prefix}.${key}` : key, out);
    } else {
        out[prefix] = value;
    }
    return out;
};
const copy = Object.fromEntries(languages.map(lang => [lang, flatten(siteData.copy[lang], "", {})]));
for (const lang of languages) {
    for (const key of Object.keys(copy.fr)) {
        const value = copy[lang][key];
        if (typeof value !== "string" || !value.trim()) errors.push(`site i18n ${lang}: missing value for ${key}`);
    }
    for (const key of Object.keys(copy[lang])) {
        if (!(key in copy.fr)) errors.push(`site i18n ${lang}: unknown key ${key}`);
    }
}

const decode = text => text
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, "\"")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
const normalize = text => decode(text).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();

const translated = [...html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bdata-i18n="([^"]+)"[^>]*)>([^<]*)<\/\1>/g)];
const declared = [...html.matchAll(/\bdata-i18n="/g)].length;
if (translated.length !== declared) errors.push(`site/index.html: ${declared - translated.length} data-i18n element(s) use nested markup; extend scripts/check-site.mjs`);
for (const [, , , key, text] of translated) {
    if (!(key in copy.fr)) {
        errors.push(`site/index.html: data-i18n key not found: ${key}`);
        continue;
    }
    if (normalize(text) !== normalize(copy.fr[key])) errors.push(`site/index.html: French text for ${key} differs from site/assets/js/i18n.js`);
}
for (const match of html.matchAll(/data-i18n-aria="([^"]+)"/g)) {
    if (!(match[1] in copy.fr)) errors.push(`site/index.html: data-i18n-aria key not found: ${match[1]}`);
}

const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
if (!title) errors.push("site/index.html: missing <title>");
else if (normalize(title) !== normalize(copy.fr["meta.title"])) errors.push("site/index.html: <title> differs from meta.title");
const description = html.match(/<meta name="description" id="meta-description" content="([^"]*)"/)?.[1];
if (!description) errors.push("site/index.html: missing meta description");
else if (normalize(description) !== normalize(copy.fr["meta.description"])) errors.push("site/index.html: meta description differs from meta.description");

const themesTs = read("src/userplugins/saruTranslate/themes.ts");
const orderedBlock = themesTs.match(/export const orderedThemes = \[([\s\S]*?)\]/)?.[1] ?? "";
const ordered = [...orderedBlock.matchAll(/"([^"]+)"/g)].map(match => match[1]);
const blocks = Object.fromEntries(themesTs.split(/\{\s*"?id"?\s*:/).slice(1).map(block => [block.trim().match(/^"?([a-z]+)"?/)?.[1], block]));
const siteThemes = siteData?.themes ?? [];
if (siteThemes.length !== ordered.length) errors.push(`site i18n: ${siteThemes.length} themes, themes.ts lists ${ordered.length}`);
else {
    if (siteThemes.map(theme => theme.id).join(",") !== ordered.join(",")) errors.push("site i18n: theme order differs from orderedThemes in themes.ts");
    for (const theme of siteThemes) {
        const block = blocks[theme.id];
        if (!block) {
            errors.push(`site i18n: theme not found in themes.ts: ${theme.id}`);
            continue;
        }
        if (theme.names.length !== languages.length) errors.push(`site i18n: theme ${theme.id} needs ${languages.length} names`);
        for (const name of theme.names) if (!block.includes(name)) errors.push(`site i18n: theme ${theme.id} name not in themes.ts: ${name}`);
        for (const color of theme.colors) if (!block.toLowerCase().includes(color.toLowerCase())) errors.push(`site i18n: theme ${theme.id} colour not in themes.ts: ${color}`);
    }
}
for (const lang of languages) {
    const found = new Set(Object.values(copy[lang]).flatMap(value => [...value.matchAll(/(\d+)[^0-9]{0,24}?\b(?:th[eè]mes?|themes?|temas?)\b/gi)].map(match => Number(match[1]))));
    if (!found.size) errors.push(`site i18n ${lang}: no theme count found in the copy`);
    for (const value of found) if (value !== ordered.length) errors.push(`site i18n ${lang}: theme count ${value} differs from themes.ts (${ordered.length})`);
}

const imageKeys = [...new Set([...html.matchAll(/<img[^>]*\bdata-img="([^"]+)"/g)].map(match => match[1]))];
if (!imageKeys.length) errors.push("site/index.html: no data-img screenshot found");
for (const lang of languages) {
    for (const key of imageKeys) {
        const file = key.startsWith("theme-") ? `${site}assets/img/${key}.webp` : `${site}assets/img/${key}-${lang}.webp`;
        if (!existsSync(join(root, file))) errors.push(`site: missing image ${file}`);
    }
}

for (const match of html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)) {
    const url = match[1];
    if (/^(https:\/\/|mailto:|data:)/.test(url)) continue;
    if (/^http:\/\//.test(url)) errors.push(`site/index.html: insecure link ${url}`);
    else if (!existsSync(join(root, site, url))) errors.push(`site/index.html: missing local file ${url}`);
}
for (const match of html.matchAll(/href="#([^"]+)"/g)) {
    if (!new RegExp(`\\sid="${match[1]}"`).test(html)) errors.push(`site/index.html: broken anchor #${match[1]}`);
}
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
for (const id of new Set(ids)) if (ids.filter(value => value === id).length > 1) errors.push(`site/index.html: duplicate id ${id}`);
for (const match of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    if (!/rel="noopener"/.test(match[0])) errors.push("site/index.html: target=_blank link without rel=\"noopener\"");
}

const workflow = read(".github/workflows/pages.yml");
for (const pattern of [/actions\/configure-pages@v\d+/, /actions\/upload-pages-artifact@v\d+/, /actions\/deploy-pages@v\d+/, /path: site/, /pages: write/, /id-token: write/]) {
    if (!pattern.test(workflow)) errors.push(`.github/workflows/pages.yml: missing ${pattern}`);
}
if (!read("README.md").includes("https://saruteki.github.io/SaruLingo/")) errors.push("README.md: website link missing");

if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
}
console.log(`OK: website copy, images and themes match the five languages and themes.ts (${ordered.length} themes).`);
