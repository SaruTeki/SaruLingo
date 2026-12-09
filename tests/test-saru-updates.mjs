import assert from "node:assert/strict";
import { build } from "esbuild";

const state = globalThis.saruUpdateTest = { settings: {}, toasts: [] };
const stubs = {
    "@webpack/common": "export const showToast = value => globalThis.saruUpdateTest.toasts.push(value);",
    "./settings": "export const settings = { store: globalThis.saruUpdateTest.settings };",
    "./i18n": "export const text = () => ({ updateAvailable: 'Update {version}' });"
};
const result = await build({
    stdin: {
        contents: 'export { checkForUpdates, compareVersions } from "./src/userplugins/saruTranslate/updates.ts";',
        resolveDir: process.cwd(),
        loader: "ts"
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    plugins: [{
        name: "update-mocks",
        setup(context) {
            context.onResolve({ filter: /.*/ }, args => Object.hasOwn(stubs, args.path) ? { path: args.path, namespace: "saru-update" } : undefined);
            context.onLoad({ filter: /.*/, namespace: "saru-update" }, args => ({ contents: stubs[args.path], loader: "js" }));
        }
    }]
});
const { checkForUpdates, compareVersions } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);

const originalFetch = globalThis.fetch;
try {
    assert.equal(compareVersions("1.0.3", "1.0.2"), 1);
    assert.equal(compareVersions("1.0.2", "1.0.3"), -1);
    assert.equal(compareVersions("1.0.3", "1.0.3"), 0);

    let calls = 0;
    globalThis.fetch = async () => { calls++; return Response.json({ tag_name: "v1.1.0" }); };
    const available = await checkForUpdates(true, true);
    assert.equal(available.status, "available");
    assert.equal(available.latest, "1.1.0");
    assert.equal(state.settings.updateLatestVersion, "1.1.0");
    assert.equal(state.toasts.length, 1);
    assert.equal(state.toasts[0].text, "Update 1.1.0");

    await checkForUpdates(true, true);
    assert.equal(state.toasts.length, 1);

    const beforeCache = calls;
    const cached = await checkForUpdates();
    assert.equal(cached.status, "available");
    assert.equal(cached.latest, "1.1.0");
    assert.equal(calls, beforeCache);

    globalThis.fetch = async () => { calls++; return Response.json({ tag_name: "1.0.3" }); };
    const current = await checkForUpdates(true, false);
    assert.equal(current.status, "current");
    assert.equal(current.latest, "1.0.3");

    globalThis.fetch = async () => { calls++; throw new Error("offline"); };
    await assert.rejects(checkForUpdates(true, false), /offline/);

    console.log("OK: semantic order, available and current states, 24-hour cache, one notification per version and offline errors.");
} finally {
    globalThis.fetch = originalFetch;
}
