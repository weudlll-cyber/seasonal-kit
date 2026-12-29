/**
 * @file   showcase/fitTrailingPadding.spec.ts
 * @brief  A fitted card whose last part has padding after it never settles on a scale its box cannot hold (K284).
 *
 * Responsibility: Cases' start card in registration (1024 x 600, DPR 1.5, full board) was reported as marked "fit" with its
 *                 content 4 px over the box (scale 0.76 to 0.82; the last part's bottom plus 19.7 px of padding that follows
 *                 it against 218.7 px of room). The case is rebuilt here: a card whose padding, gap and text follow `--fit`,
 *                 its last part a list with padding after it, at fractional heights (the room is fractional at DPR 1.5),
 *                 and the same root fitted again after its height or content changed (so the scale of the last fitting
 *                 is the start of the next). After each fitting the card's content must not be taller than the card.
 *                 On the head of v0.68.0 the fault was not found (K284); this is its guard.
 * Depends on: @playwright/test, ./shipped.js
 * Source:     new in the kit (v0.68.0, kit fault KF-9).
 */
import { expect, test } from './csp.js';
import { fitScript } from './shipped.js';

test.use({ deviceScaleFactor: 1.5 });

const CARD =
  '<style>#root{box-sizing:border-box;width:380px;overflow-y:auto;display:flex;flex-direction:column;justify-content:center;' +
  'gap:calc(var(--fit,1)*12px);padding:calc(var(--fit,1)*24px) 24px;font-size:calc(var(--fit,1)*16px)}' +
  '#root h1{margin:0;font-size:calc(var(--fit,1)*40px)}#root p{margin:0}' +
  '#root ul{margin:0;padding:0 0 calc(var(--fit,1)*10px);list-style:none;font-size:calc(var(--fit,1)*14px)}' +
  '#root li{padding:calc(var(--fit,1)*3px) 0}</style>' +
  '<main id="root"><h1>Winter</h1><p>Every guess counts twice, so think before you press it.</p>' +
  '<ul><li>Shared number between 1 and 100</li><li>Cooldown 3 s between guesses</li></ul></main>';

// In the page: one fitting of the same root at a height and with so many extra rules in the list.
const RUN =
  'window.run = (height, extra) => { const ul = root.querySelector("ul"); ' +
  'ul.querySelectorAll(".x").forEach((e) => e.remove()); ' +
  'for (let i = 0; i < extra; i += 1) { const li = document.createElement("li"); li.className = "x"; ' +
  'li.textContent = "Extra rule " + i; ul.append(li); } ' +
  'root.style.height = height + "px"; const scale = settle(root, root, 0.5, 1); ' +
  'return { scale, over: root.scrollHeight - root.clientHeight }; };';

interface Run {
  scale: number;
  over: number;
}

// Heights from the tall to the short, from the short to the tall, and the tall to the short again with more rules:
// fractions that differ at each step, so the room is seldom a whole pixel.
function steps(): Array<[number, number]> {
  const all: Array<[number, number]> = [];
  for (let h = 300; h >= 150; h -= 5.3) all.push([h, 0]);
  for (let h = 150; h <= 300; h += 5.7) all.push([h, 1]);
  for (let h = 300; h >= 150; h -= 4.9) all.push([h, 2]);
  return all;
}

test('a card with padding after its last part never settles over its box', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.setContent(CARD);
  await page.addScriptTag({ type: 'module', content: `${fitScript()}\n${RUN}` });
  const over: string[] = [];
  for (const [height, extra] of steps()) {
    const run = await page.evaluate(
      ([h, e]) => (window as unknown as { run: (a: number, b: number) => Run }).run(h, e),
      [height, extra] as const,
    );
    if (run.over > 0.5)
      over.push(
        `${height.toFixed(1)} px, ${String(extra)} extra: scale ${String(run.scale)}, ${String(run.over)} px over`,
      );
  }
  expect(over).toEqual([]);
});
