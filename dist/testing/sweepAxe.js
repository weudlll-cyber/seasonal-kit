// What axe checks in a sweep: the WCAG 2.0 to 2.2 A and AA rules, and the two rules about
// landmarks that the docked screen is held to in the kit's own browser check (since v0.39.0).
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
export const AXE_LANDMARK_RULES = ['region', 'landmark-main-is-top-level'];
// In the page: those of the selectors whose element the open phone chat sheet is painted over in
// part. The sheet's own controls are not among them. Self-contained: it goes into the page as
// source text.
export function underOpenSheet(selectors) {
    const sheet = document.querySelector('.sk-chat-dock[data-sk-view="phone"][data-sk-open="true"] .sk-chat-dock-body');
    if (sheet === null)
        return [];
    const over = sheet.getBoundingClientRect();
    return selectors.filter((selector) => {
        const el = document.querySelector(selector);
        if (el === null || sheet.contains(el))
            return false;
        const box = el.getBoundingClientRect();
        const left = Math.max(box.left, over.left);
        const right = Math.min(box.right, over.right);
        const top = Math.max(box.top, over.top);
        const bottom = Math.min(box.bottom, over.bottom);
        if (right - left < 1 || bottom - top < 1)
            return false;
        // The sheet, not something above it, is what is seen where the two meet.
        return sheet.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
    });
}
// A target of a finding as one selector of this page; null for one inside a frame or a shadow root.
const plain = (target) => target.length === 1 && typeof target[0] === 'string' ? target[0] : null;
// The finding without the controls the open sheet covers in part.
async function withoutCovered(page, found) {
    if (found.id !== 'target-size')
        return found;
    const selectors = found.nodes.flatMap((node) => plain(node.target) ?? []);
    const covered = new Set(await page.evaluate(underOpenSheet, selectors));
    return {
        ...found,
        nodes: found.nodes.filter((node) => !covered.has(plain(node.target) ?? '')),
    };
}
export function axeFinder(builder, options = {}) {
    return async (page) => {
        const tagged = new builder({ page }).options({
            runOnly: { type: 'tag', values: AXE_TAGS },
            rules: Object.fromEntries(AXE_LANDMARK_RULES.map((id) => [id, { enabled: true }])),
        });
        const result = await (options.exclude ?? [])
            .reduce((axe, selector) => axe.exclude(selector), tagged)
            .analyze();
        const judged = [];
        for (const found of result.violations)
            judged.push(await withoutCovered(page, found));
        return judged
            .filter((v) => v.nodes.length > 0)
            .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.map(String).join(' ')).join(', ')}`);
    };
}
