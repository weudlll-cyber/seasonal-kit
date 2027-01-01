const MOST = 300;
export async function partsOf(page) {
    const all = await page.evaluate(() => {
        const ratio = window.devicePixelRatio;
        const wide = Math.round(window.innerWidth * ratio);
        const high = Math.round(window.innerHeight * ratio);
        const found = [];
        for (const el of document.querySelectorAll('[data-testid],[data-sk-part],[data-sk-block]')) {
            const box = el.getBoundingClientRect();
            const id = el.getAttribute('data-testid');
            const part = el.getAttribute('data-sk-part');
            const block = el.getAttribute('data-sk-block');
            const name = id ?? (part === null ? `block:${block ?? ''}` : `part:${part}`);
            const [left, top] = [
                Math.max(0, Math.round(box.left * ratio)),
                Math.max(0, Math.round(box.top * ratio)),
            ];
            const [right, bottom] = [
                Math.min(wide, Math.round(box.right * ratio)) - 1,
                Math.min(high, Math.round(box.bottom * ratio)) - 1,
            ];
            if (right > left && bottom > top)
                found.push({ name, left, top, right, bottom });
        }
        return found;
    });
    const area = (p) => (p.right - p.left) * (p.bottom - p.top);
    return all.length <= MOST ? all : [...all].sort((a, b) => area(b) - area(a)).slice(0, MOST);
}
