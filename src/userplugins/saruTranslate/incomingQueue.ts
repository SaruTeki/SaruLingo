/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const pending = new Set<{ run(): Promise<void>; priority(): number; }>();
let active = 0;
let scheduled = false;

function pump() {
    scheduled = false;
    while (active < 2 && pending.size) {
        const job = [...pending].sort((a, b) => a.priority() - b.priority())[0];
        pending.delete(job);
        active++;
        void Promise.resolve().then(job.run).catch(() => undefined).finally(() => { active--; schedule(); });
    }
}

function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(pump);
}

export function queueIncomingTranslation(run: () => Promise<void>, priority: () => number) {
    const job = { run, priority };
    pending.add(job); schedule();
    return () => { pending.delete(job); };
}

const watches = new Map<Element, (visible: boolean) => void>();
let observer: IntersectionObserver | undefined;

export function watchIncomingVisibility(element: Element, update: (visible: boolean) => void) {
    if (typeof IntersectionObserver === "undefined") { update(true); return () => undefined; }
    observer ??= new IntersectionObserver(entries => {
        for (const entry of entries) watches.get(entry.target)?.(entry.isIntersecting);
    });
    watches.set(element, update); observer.observe(element);
    return () => {
        observer?.unobserve(element); watches.delete(element);
        if (!watches.size) { observer?.disconnect(); observer = undefined; }
    };
}
