/**
 * @file   src/testing/captureStill.ts
 * @brief  Waits until a page is still: the condition `capture` takes a picture under, in place of a set time (K309).
 *
 * Responsibility: `waitStill(page, limitMs)` reads the page every animation frame (the text and the box of every
 *                 element outside `[data-sk-volatile]`, and the paint that decides its look: colour, background,
 *                 opacity, transform; a part that runs an animation is left out, as the picture is taken with animations
 *                 disabled) and answers `true` once `STILL_FRAMES` frames in a row read the same, `false`
 *                 when the page has not come to rest by `limitMs`. A page that rewrites itself every few
 *                 milliseconds (a clock, a timer, a random value the stand-in does not pin) never rests. The limit
 *                 only ends a wait that cannot end otherwise; a page at rest is answered in `STILL_FRAMES` frames.
 *                 A change that comes less often than every `STILL_FRAMES` frames (a clock of whole seconds) is not
 *                 seen: such a part is marked `data-sk-volatile`, as the HANDBOOK says.
 * Depends on:     @playwright/test (types)
 * Used by:        ./capture
 * Source:         new in the kit (K309; a page at rest also waits two frames for the raster of its images, K361), replacing the fixed wait of K270's two pictures a moment apart.
 */
import type { Page } from '@playwright/test';

// Frames in a row that read the same: the layout, then its paint, then a frame to see that nothing came after.
const STILL_FRAMES = 3;

// Decoded is not rastered: `decode()` answers for the image's own size, and the raster at the size it is drawn at,
// on the window's device scale, is made by the frames after it (an emblem at 1.5 was taken from an earlier raster,
// K361). Two frames are waited for, the second one drawn. Run in the page.
const twoFrames = (): Promise<void> =>
  new Promise((done) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        done();
      });
    });
  });

export async function waitStill(page: Page, limitMs: number): Promise<boolean> {
  if (!(await resting(page, limitMs))) return false;
  await page.evaluate(twoFrames);
  return true;
}

function resting(page: Page, limitMs: number): Promise<boolean> {
  return page.evaluate(
    ({ frames, limit }) =>
      new Promise<boolean>((resolve) => {
        // One string for what a person sees of the page, without the parts marked volatile and without the parts
        // that run an animation (the picture is taken with animations disabled, which puts them at their start).
        const read = (): string => {
          const animated = new Set(
            document.getAnimations().map((a) => (a.effect as KeyframeEffect | null)?.target),
          );
          const parts: string[] = [`${String(scrollX)},${String(scrollY)}`];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
            acceptNode: (el) =>
              (el as Element).hasAttribute('data-sk-volatile') || animated.has(el as Element)
                ? NodeFilter.FILTER_REJECT
                : NodeFilter.FILTER_ACCEPT,
          });
          for (
            let el = walker.nextNode() as Element | null;
            el;
            el = walker.nextNode() as Element | null
          ) {
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE);
            parts.push(
              [r.x, r.y, r.width, r.height, s.color, s.backgroundColor, s.opacity, s.transform]
                .concat(own.map((n) => n.textContent ?? ''))
                .join('|'),
            );
          }
          return parts.join('\n');
        };
        // A picture on its way (not yet loaded; a lazy one that has not been asked for is not waited for).
        const asked = (): HTMLImageElement[] =>
          [...document.images].filter((i) => i.complete || i.getAttribute('loading') !== 'lazy');
        const loading = (): boolean => asked().some((i) => !i.complete);
        // Loaded is not drawn: the decode is waited for, so the picture is not taken from a half-made draw (K332).
        const broken = (): void => undefined;
        const decoded = (): Promise<unknown> =>
          Promise.all(asked().map((i) => i.decode().catch(broken)));
        const began = performance.now();
        let last = read();
        let same = 0;
        const frame = (): void => {
          const now = read();
          same = now === last ? same + 1 : 0;
          last = now;
          if (same >= frames && !loading()) void decoded().then(resolve.bind(null, true));
          else if (performance.now() - began >= limit) resolve(false);
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }),
    { frames: STILL_FRAMES, limit: limitMs },
  );
}
