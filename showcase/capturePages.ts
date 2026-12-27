/**
 * @file   showcase/capturePages.ts
 * @brief  Small pages of their own that the capture specs take: a box, a clock, a broken screen, a dated and
 *         random drawing, a ceremony that ends on time, and a screen that follows the colour scheme.
 *
 * Responsibility: each is a screen `capture` opens with `setContent`, so a spec proves one rule of the tool on
 *                 a page that shows nothing else. Never shipped.
 * Depends on:     ../src/testing/capture, ../src/testing/sweep (types)
 * Source:         the screens of `compare.spec.ts` (v0.51.0 to v0.60.6), moved here when the spec was split.
 */
import type { CaptureScreen } from '../src/testing/capture.js';
import type { SweepScreen } from '../src/testing/sweep.js';

// A blue box `left` px from the edge: a screen that changes when the box moves.
export const box = (left: number): SweepScreen => ({
  name: 'The box',
  open: (page) =>
    page.setContent(
      `<body style="margin:0"><div style="position:absolute;left:${String(left)}px;top:40px;width:120px;height:60px;background:#114477"></div></body>`,
    ),
});

// A page that is never the same twice.
export const clock: SweepScreen = {
  name: 'The clock',
  open: (page) =>
    page.setContent(
      '<body><p id="c"></p><script>setInterval(() => { c.textContent = String(performance.now()); }, 20);</script></body>',
    ),
};

export const broken: SweepScreen = {
  name: 'The broken one',
  open: () => Promise.reject(new Error('no such page\nand a call log')),
};

// A clock on Date.now(), a random drawing and a counter marked volatile: the tool's effect, not data.
export const dated: SweepScreen = {
  name: 'Dated',
  open: (page) =>
    page.setContent(
      '<body><p id="d"></p><p id="v" data-sk-volatile></p><div id="r" style="display:flex"></div><script>const r = document.getElementById("r"); for (let i = 0; i < 30; i++) { const s = document.createElement("div"); s.style.cssText = "width:" + (10 + Math.random() * 40) + "px;height:20px;background:#114477"; r.append(s); } setInterval(() => { d.textContent = new Date(Date.now()).toISOString(); v.textContent = String(Math.random()); }, 20);</script></body>',
    ),
};

// A ceremony that ends 5 s after it started, by the page's clock: with time held it never ends.
export const ceremony = (advanceClockMs?: number): SweepScreen => ({
  name: 'Ceremony',
  ...(advanceClockMs === undefined ? {} : { advanceClockMs }),
  open: (page) =>
    page.setContent(
      '<body><p id="s"></p><script>const t0 = Date.now(); setInterval(() => { s.textContent = Date.now() - t0 >= 5000 ? "the end" : "running"; }, 20);</script></body>',
    ),
});

// A screen that follows the colour scheme the browser is given, and has an embedded form.
const themedPage = (word: string): string =>
  `<style>body{margin:0;background:#fff}@media (prefers-color-scheme: dark){body{background:#000}}</style><body><p id="m">${word}</p></body>`;

export const themed: CaptureScreen = {
  name: 'Themed',
  open: (page) => page.setContent(themedPage('alone')),
  openEmbedded: (page) => page.setContent(themedPage('embedded')),
};
