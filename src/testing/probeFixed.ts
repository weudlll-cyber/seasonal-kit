/**
 * @file   src/testing/probeFixed.ts
 * @brief  The probe's finding `fixedOverlaps` (K168, v0.60.3): two fixed parts of a fitted root whose
 *         boxes overlap.
 *
 * Responsibility: `fixedOverlaps(b)` runs in the browser. The fixed parts of a fitted root
 *                 (`[data-sk-fit-fixed]`, else its children) take their own room one after another; where
 *                 two of them lie over each other by more than 1 px on both axes, a layout squeezed one
 *                 (a grid row of `auto` beside a row of `1fr` under a height it is given shrinks below
 *                 its content: a head of 58 px in 15, Mini Games' result room at 1279x663) and the fit
 *                 counted the screen as fitting. A part that is out of the flow on purpose (positioned
 *                 `absolute`, `fixed` or `sticky`), one inside the other and one with no box (`display:
 *                 contents`, hidden, text only for screen readers) are no pair. It is a finding of the
 *                 screen, not of the fit: ./probe names it, the fit's measure counts the root at its
 *                 natural height (../fitMeasure) so that the scale takes the parts' full height.
 *                 Put into the page as source text, like ./probe's other parts: it holds no constant
 *                 of the module (1 px is the rounding).
 *                 `collapsedParts(b)`, the same way: a fitted root or fixed part laid out with no height while
 *                 content stands in it (a grid row squeezed to 0 px) is "content in a collapsed box", since
 *                 the fit's measure counts such a box as not fitting (../fitMeasure `collapsed`).
 * Source:         new in the kit (Mini Games, round 15 and 16, kit finding; owner brief of 2026-12-11).
 */
import type { Base, Steps } from './probeBase.js';

export function* fixedOverlaps(b: Base): Steps<string[]> {
  const found: string[] = [];
  for (const root of document.body.querySelectorAll('[data-sk-fit-scale]')) {
    if (!b.shown(root)) continue;
    const marked = [...root.querySelectorAll('[data-sk-fit-fixed]')];
    const parts = (marked.length > 0 ? marked : [...root.children]).filter(
      (part) =>
        b.shown(part) &&
        part.getBoundingClientRect().height > 0 &&
        !/absolute|fixed|sticky/.test(getComputedStyle(part).position),
    );
    const pairs = parts.flatMap((part, i) => parts.slice(i + 1).map((other) => [part, other]));
    for (const [part, other] of pairs) {
      yield;
      if (part === undefined || other === undefined) continue;
      if (part.contains(other) || other.contains(part)) continue;
      const [a, c] = [part.getBoundingClientRect(), other.getBoundingClientRect()];
      const wide = Math.min(a.right, c.right) - Math.max(a.left, c.left);
      const tall = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
      if (wide > 1 && tall > 1) {
        found.push(
          `${b.nameOf(root)}: ${b.nameOf(part)} lies over ${b.nameOf(other)} by ${String(Math.round(tall))} px`,
        );
      }
    }
  }
  return found;
}

// A fitted root or one of its fixed parts that is laid out with no height while content stands in it
// (a grid row squeezed to 0 px, a flex item shrunk away): the content is not seen and the fit may not
// call the screen fitting. A finding of the screen, as the fit's own measure counts it as not fitting.
export function* collapsedParts(b: Base): Steps<string[]> {
  const found: string[] = [];
  for (const root of document.body.querySelectorAll('[data-sk-fit-scale]')) {
    // Not `b.shown`: a box with no height is what is looked for.
    if (!root.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const marked = [...root.querySelectorAll('[data-sk-fit-fixed]')];
    for (const part of [root, ...(marked.length > 0 ? marked : root.children)]) {
      yield;
      const content = part.scrollHeight;
      if (part.clientHeight > 1 || content - part.clientHeight <= 1) continue;
      if (part.getClientRects().length === 0) continue;
      found.push(
        `${b.nameOf(part)} is ${String(part.clientHeight)} px high with ${String(content)} px of content`,
      );
    }
  }
  return found;
}

// The in-page parts this file puts into the probe, by name (./probe injects them with the others).
export const FIXED = { fixedOverlaps, collapsedParts };

export type Fixed = typeof FIXED;
