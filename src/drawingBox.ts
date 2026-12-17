/**
 * @file   src/drawingBox.ts
 * @brief  The box a game's own drawing may fill, on a fitted or docked screen (K197).
 *
 * Responsibility: `watchDrawingBox(el, { least }, onBox)` marks an element `data-sk-draw` and says its
 *                 width and height, the screen's scale, the least height it may have at that scale and
 *                 the height in sight around it (the docked screen's content box, else the window):
 *                 at once, on each new size (in the next frame, never inside an observer's delivery)
 *                 and right after each fitting (./refit), and only where one of them changed. The kit's
 *                 rule (../css/fit.css) contains the element's size, so what the game draws in it adds
 *                 nothing to the screen: the fit counts the least height alone, and drawing cannot make
 *                 the box grow. A least height that changed is told to the fit, which looks again.
 * Used by:        ./react/useDrawingBox
 * Source:         new in the kit; it replaces what Cases (apps/web/src/stage/useArenaLayout.ts) and
 *                 Mini Games (packages/ui/src/scene/useBox.ts) measure themselves.
 */
import { afterFit, DRAW_EVENT } from './refit.js';

export interface DrawingBox {
  // The box inside its border, in CSS px: what the drawing may fill.
  readonly width: number;
  readonly height: number;
  // The screen's scale `--fit` (1 where the screen is not fitted).
  readonly fit: number;
  // The least height at this scale, in CSS px: the box is never lower.
  readonly least: number;
  // The height seen at once, in CSS px: the docked screen's content box, never more than what the
  // window shows (a browser bar and a keyboard taken off), or the window's alone where nothing is
  // docked (since v0.66.1). A box that takes its height from what it holds says nothing about this.
  readonly inSight: number;
}

export interface DrawingBoxOptions {
  // The least height at a scale of 1, in px, or what it is at the box's width. The width alone may
  // decide it: a least that follows the height would follow itself.
  readonly least?: number | ((width: number) => number) | undefined;
}

const LEAST = '--sk-draw-least';

// Writes the least height at a scale of 1 and, where it is a new one, says so to the fit.
function setLeast(el: HTMLElement, px: number): void {
  const value = `${String(px)}px`;
  if (el.style.getPropertyValue(LEAST) === value) return;
  el.style.setProperty(LEAST, value);
  el.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
}

// A pinch zoom shows less without changing what there is room for, so its factor is taken back.
function inSightOf(main: Element | null): number {
  const view = window.visualViewport;
  const seen = view ? view.height * view.scale : window.innerHeight;
  return Math.round(main === null ? seen : Math.min(main.clientHeight, seen));
}

function read(
  el: HTMLElement,
  main: Element | null,
  least: NonNullable<DrawingBoxOptions['least']>,
): DrawingBox {
  const width = el.clientWidth;
  const at1 = Math.ceil(typeof least === 'function' ? least(width) : least);
  setLeast(el, at1);
  const fit = parseFloat(getComputedStyle(el).getPropertyValue('--fit')) || 1;
  const inSight = inSightOf(main);
  return { width, height: el.clientHeight, fit, least: Math.round(at1 * fit), inSight };
}

export function watchDrawingBox(
  el: HTMLElement,
  options: DrawingBoxOptions,
  onBox: (box: DrawingBox) => void,
): () => void {
  el.setAttribute('data-sk-draw', '');
  let said = '';
  let frame = 0;
  const main = el.closest('.sk-docked-main');
  const look = (): void => {
    const box = read(el, main, options.least ?? 0);
    const now = [box.width, box.height, box.fit, box.least, box.inSight].join(' ');
    // An element that is not laid out (no width) has no box to say.
    if (now === said || box.width <= 0) return;
    said = now;
    onBox(box);
  };
  const soon = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(look);
  };
  // Browsers only; a test's DOM may have no ResizeObserver.
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
  sizes?.observe(el);
  // A height alone can change what is in sight and nothing of the box (a browser bar, the dock).
  if (main !== null) sizes?.observe(main);
  window.visualViewport?.addEventListener('resize', soon);
  window.addEventListener('resize', soon);
  const unfit = afterFit(el, look);
  look();
  return () => {
    cancelAnimationFrame(frame);
    sizes?.disconnect();
    window.visualViewport?.removeEventListener('resize', soon);
    window.removeEventListener('resize', soon);
    unfit();
  };
}
