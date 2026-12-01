/**
 * @file   src/testing/probeTargets.ts
 * @brief  The probe's rule for small controls, and the one place a smaller one passes.
 *
 * Responsibility: `smallTargets` is a control under the least size (a link in running text is
 *                 exempt; a checkbox or radio in a label is measured by the label). Since v0.44.0
 *                 one only partly seen, at the edge of its scrolling box or the window
 *                 (`partlySeen`), is not judged in that look. `denseEnough`:
 *                 a link or, since v0.39.0, a button in a dense list (`.sk-dense-list`, K112,
 *                 K117) passes at 24 px with 4 px clear of every other control seen at the same
 *                 time, and nowhere else. A control hidden
 *                 or scrolled out of view is no neighbour (since v0.39.0), nor is one past the
 *                 window's edge from it. A small control in a dense list whose stylesheet is not
 *                 loaded says so (`missingStyle`). `declared` (since v0.42.0): a control a game
 *                 names by selector (./probe `intendedTargets`) passes at 24 px, never under
 *                 (K33).
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase
 * Source:         ./probeRules, moved here (v0.39.0); the neighbours' fix from Bingo Royale's
 *                 report on v0.38.0.
 */
import type { Base } from './probeBase.js';

// True when two controls can be seen at the same time: neither hidden or scrolled out of its
// box, and both in the window or both past it (they come into it together).
export function seenTogether(b: Base, one: Element, other: Element): boolean {
  const boxes = [one, other].map((el) => (b.shown(el) ? b.seenBox(el) : null));
  if (boxes.some((box) => box === null || b.isEmpty(box))) return false;
  return b.inSight(one) === b.inSight(other);
}

// A dense list's link or button: 24 px high and wide, and 4 px (half a pixel of rounding) clear
// all round.
export function denseEnough(b: Base, el: Element, r: DOMRect): boolean {
  if (!el.matches('a, button, [role=button]') || el.closest('.sk-dense-list') === null) {
    return false;
  }
  if (Math.min(r.width, r.height) < 23.5) return false;
  return b.controls().every((other) => {
    if (other === el || !seenTogether(b, el, other)) return true;
    const o = b.seenBox(other);
    return (
      o.top - r.bottom >= 3.5 ||
      r.top - o.bottom >= 3.5 ||
      o.left - r.right >= 3.5 ||
      r.left - o.right >= 3.5
    );
  });
}

// A game can name the class without the stylesheet and get no error: the finding says which.
export function missingStyle(el: Element): string {
  const list = el.closest('.sk-dense-list');
  if (list === null || getComputedStyle(list).getPropertyValue('--sk-dense-list') !== '') {
    return '';
  }
  return ' (.sk-dense-list has no style here: load @seasonal/kit/components.css)';
}

// A control a game declared smaller than the least size, still 24 px or more (half a pixel of
// rounding, K33). The selector may name the control or the label that is its target.
export function declared(
  el: Element,
  target: Element,
  r: DOMRect,
  meant: readonly string[],
): boolean {
  if (Math.min(r.width, r.height) < 23.5) return false;
  return meant.some((selector) => el.matches(selector) || target.matches(selector));
}

// True when only part of a control can be seen: its scrolling box or the window's edge runs
// through it. Its size is judged where it is whole, not against what lies past that edge (since
// v0.44.0). One of which nothing is seen is no such case and is judged as it is.
export function partlySeen(b: Base, el: Element, r: DOMRect): boolean {
  const seen = b.meet(b.meet(r, b.clipsOf(el).scroll), b.windowBox());
  if (b.isEmpty(seen)) return false;
  // Half a pixel of rounding, as for the sizes.
  return (
    seen.top - r.top > 0.5 ||
    seen.left - r.left > 0.5 ||
    r.bottom - seen.bottom > 0.5 ||
    r.right - seen.right > 0.5
  );
}

export function smallTargets(b: Base, least: number, meant: readonly string[] = []): string[] {
  return b.controls().flatMap((el) => {
    const boxed = el.matches('input[type=checkbox], input[type=radio]');
    const target = (boxed ? el.closest('label') : null) ?? el;
    if (!b.shown(target) || b.inText(el)) return [];
    const r = target.getBoundingClientRect();
    if (partlySeen(b, target, r)) return [];
    if (Math.min(r.width, r.height) >= least - 0.5 || denseEnough(b, target, r)) return [];
    if (declared(el, target, r, meant)) return [];
    const size = `${String(Math.round(r.width))}x${String(Math.round(r.height))}`;
    return [b.marked(target, `${b.nameOf(target)} ${size}${missingStyle(target)}`)];
  });
}

// The rules as one object, in the order the page defines them.
export const TARGETS = {
  seenTogether,
  denseEnough,
  missingStyle,
  declared,
  partlySeen,
  smallTargets,
};
export type Targets = typeof TARGETS;
