/**
 * @file   src/fitMemory.ts
 * @brief  What a fitting leaves to the next one: its scale, and the screen's shape at that scale.
 *
 * Responsibility: a screen is often fitted again although nothing that decides its scale changed
 *                 (a game names a new signature, a font loads). `keep(root, box, scale, used)` notes
 *                 the scale, the box's size, what the parts took and the size of every element of the
 *                 screen; `recall(root, box)` gives the scale back while the root still has it, and
 *                 says whether nothing on the screen became smaller since (`holds`): then no larger
 *                 scale can fit, so the standing one is the answer and ./fitSettle writes nothing.
 *                 What lies inside a box that scrolls by design does not count: only the box does.
 * Source:         new in the kit (v0.64.0, DECISIONS K180).
 */

import type { Fitting } from './fitMeasure.js';

// The rounding of a layout in a zoomed or 150 % window: less than this is no smaller.
const SAME_PX = 0.5;

interface Kept {
  readonly box: HTMLElement;
  readonly room: string;
  readonly scale: number;
  readonly used: number;
  // Whether the width was the tighter side, so that `used` is a width (./fitMeasure).
  readonly wide: boolean;
  readonly ceiling: number;
  readonly shape: readonly number[];
}

const kept = new WeakMap<HTMLElement, Kept>();

const roomOf = (box: HTMLElement): string =>
  `${String(box.clientWidth)}x${String(box.clientHeight)}`;

// The width and height of every element of the screen, as laid out (a transform does not count).
function shapeOf(root: Element, out: number[] = []): number[] {
  for (const child of root.children) {
    const { offsetWidth, offsetHeight } = child as HTMLElement;
    out.push(offsetWidth || 0, offsetHeight || 0);
    if (!/auto|scroll/.test(getComputedStyle(child).overflowY)) shapeOf(child, out);
  }
  return out;
}

export function forget(root: HTMLElement): void {
  kept.delete(root);
}

export function keep(
  root: HTMLElement,
  box: HTMLElement,
  fitted: Pick<Kept, 'scale' | 'used' | 'wide' | 'ceiling'>,
): void {
  kept.set(root, { ...fitted, box, room: roomOf(box), shape: shapeOf(root) });
}

export interface Recalled {
  readonly scale: number;
  // Whether, with the parts taking what `now` measures and `ceiling`
  // allowed, it is still the largest: the same side decides (since v0.65.0: a width and a height are
  // no measure of one another), nothing is smaller than it was, and it was not the ceiling that
  // stopped it below this one.
  readonly holds: (now: Fitting, ceiling: number) => boolean;
}

export function recall(root: HTMLElement, box: HTMLElement): Recalled | null {
  const last = kept.get(root);
  if (last === undefined || last.box !== box) return null;
  if (root.style.getPropertyValue('--fit') !== String(last.scale)) return null;
  return {
    scale: last.scale,
    holds: ({ used, wide = false }, ceiling) => {
      if (last.scale >= last.ceiling && ceiling > last.ceiling) return false;
      if (wide !== last.wide || roomOf(box) !== last.room) return false;
      if (used < last.used - SAME_PX) return false;
      const now = shapeOf(root);
      return (
        now.length === last.shape.length &&
        now.every((size, i) => size >= (last.shape[i] ?? 0) - SAME_PX)
      );
    },
  };
}
