/**
 * @file   src/react/useResultBox.ts
 * @brief  React hook: the result's first part is as high as the box it scrolls in (v0.52.1, K138).
 *
 * Responsibility: put on the first part (a ref callback), it finds the nearest ancestor that
 *                 scrolls vertically (`overflow-y` auto or scroll; the page itself is none) at any
 *                 depth, with any landmark between (a game's own `<main>`), and sets
 *                 `--sk-result-box` on the first part: that box's client height less where the
 *                 first part starts in it (a bar above it, padding), the box's bottom padding and,
 *                 since v0.64.0, what the part's wrappers add under it and the "More below" strip
 *                 where something follows the part.
 *                 css/frames.css uses it as the first part's height. Before the measure, without
 *                 script, in the page, or where no height can be taken, the property is absent and
 *                 the CSS keeps `100dvh - var(--sk-result-top)` as before. It measures again when
 *                 the box, the first part or anything in the box changes size, class or style.
 *                 A box as tall as the window or taller, or one whose height follows its content
 *                 (it would grow with the first part, without end), is no measure: the property
 *                 goes and the hook stops looking at that box. It sets the property only when the
 *                 value differs. Since v0.64.2 it also marks the part `data-sk-reveal-whole` where the
 *                 reveal is to show whole: its least heights alone are over that box, or, since v0.64.4,
 *                 the page goes on under it and the reveal is higher than its share (./resultFloors); its value
 *                 is `after` where the placings then stand before the reveal (v0.64.5, K138). It also sets the part's least
 *                 height as `--sk-first-min` (K186), in the page too, which css/frames.css takes as
 *                 `min-height`: Firefox sizes `min-content` on the grid to the head alone. Reused: the ResizeObserver and MutationObserver pair and the
 *                 ref-callback form of ./useScrollTabStop and ./useLeastRows.
 *
 *                 Why it is not folded into the fit (./useFitScale, ../fit; looked at for K261, follow-on h):
 *                 the fit chooses a scale for a root the kit marks, from the room that root has. This hook
 *                 gives a height to the first part, from the room of a box that is the game's own and that
 *                 the kit does not mark, so the fit has no root there and no room to read. Three things stop
 *                 it: (1) the box has to be found (the nearest ancestor that scrolls, any landmark between),
 *                 and in CSS alone only a box that is a size container (`container-type: size`) gives its
 *                 height to its children, which would change every game's layout; (2) the part's least
 *                 height (`--sk-first-min`, ./resultFloors) must be a measured px value, as Firefox sizes
 *                 `min-content` on the grid to the head alone; (3) the reveal's "whole" mark depends on both.
 *                 Where the frame is `fitted` the fit still scales what is inside the part, so the two do
 *                 not size the same thing: this one the part's height, the fit its content's scale.
 * Source:         new in the kit; Seasonal Mini Games sweep run 47226553425 and Seasonal Cases
 *                 SC-N23 (2026-12-04).
 */
import { useCallback, type RefCallback } from 'react';

import { px } from '../px.js';
import { floorsHeight, revealWhole } from './resultFloors.js';

const PROPERTY = '--sk-result-box';
// The part's least height (K186, ./resultFloors): css/frames.css takes it as `min-height`.
const LEAST = '--sk-first-min';
// Marked where the reveal is to show whole (since v0.64.2, ./resultFloors).
const WHOLE = 'data-sk-reveal-whole';

// The nearest ancestor that scrolls vertically; the document is the page, not a box.
function scrollBoxOf(el: HTMLElement): HTMLElement | null {
  for (let up = el.parentElement; up !== null; up = up.parentElement) {
    if (up === document.body || up === document.documentElement) return null;
    if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up;
  }
  return null;
}

// What the part's wrappers add under it, up to the box: its margin and their padding and border
// (since v0.64.0: a game's padded <main> made a result that fits scroll by those few px).
function under(box: HTMLElement, part: HTMLElement): number {
  let sum = 0;
  for (let el: HTMLElement = part; el !== box; el = el.parentElement ?? box) {
    const style = getComputedStyle(el);
    sum += px(style.marginBottom);
    if (el !== part) sum += px(style.paddingBottom) + px(style.borderBottomWidth);
  }
  return sum;
}

// Whether anything flows below the part in the box (a result's further cards): then the box
// scrolls whatever the part's height is.
function followed(box: HTMLElement, part: HTMLElement): boolean {
  const end = part.getBoundingClientRect().bottom - 1;
  for (let el: HTMLElement = part; el !== box; el = el.parentElement ?? box) {
    for (let next = el.nextElementSibling; next !== null; next = next.nextElementSibling) {
      if (/absolute|fixed/.test(getComputedStyle(next).position)) continue;
      const r = next.getBoundingClientRect();
      if (r.height > 0 && r.top >= end) return true;
    }
  }
  return false;
}

// What the box has for the part, from the part's top down to the box's padding edge, or null. The
// "More below" strip counts only where something follows the part: not whether it shows now, so
// the answer cannot switch back and forth with it (since v0.64.0).
function roomIn(box: HTMLElement, part: HTMLElement): number | null {
  const start =
    part.getBoundingClientRect().top -
    box.getBoundingClientRect().top -
    box.clientTop +
    box.scrollTop;
  const tail = px(getComputedStyle(box).paddingBottom) + under(box, part);
  const room = Math.floor(box.clientHeight - start - tail);
  return room > 0 ? room : null;
}

// The room of a part in the page, where no box holds it: the window below where the part starts
// (css/frames.css: 100dvh less --sk-result-top).
const inPage = (part: HTMLElement): number =>
  document.documentElement.clientHeight - part.getBoundingClientRect().top - window.scrollY;

// A custom property on the part, written only when the value differs; '' takes it away.
function put(part: HTMLElement, name: string, value: string): void {
  if (part.style.getPropertyValue(name) === value) return;
  if (value === '') part.style.removeProperty(name);
  else part.style.setProperty(name, value);
}

// Where the page scrolls anyway, a reveal higher than its share shows whole (./resultFloors).
function markWhole(part: HTMLElement, value: string, box: HTMLElement | null): void {
  const measured = value === '' ? null : Number.parseFloat(value);
  const room = box === null ? inPage(part) : measured;
  const goesOn = room !== null && followed(box ?? document.body, part);
  const whole = room === null ? null : revealWhole(part, room, goesOn);
  if (part.getAttribute(WHOLE) === whole) return;
  if (whole === null) part.removeAttribute(WHOLE);
  else part.setAttribute(WHOLE, whole);
}

function watch(part: HTMLElement): (() => void) | undefined {
  if (typeof ResizeObserver === 'undefined') return undefined;
  // A box that has been as tall as the window is not looked at again (see the header).
  let given: HTMLElement | null = null;
  // `undefined` until the first look, so a part in the page (no box) is watched too (its least height).
  let watched: HTMLElement | null | undefined;
  const set = (value: string, box: HTMLElement | null): void => {
    const least = floorsHeight(part);
    put(part, LEAST, least === null ? '' : `${String(Math.ceil(least))}px`);
    markWhole(part, value, box);
    put(part, PROPERTY, value);
  };
  // The value for the box there is now, or '' for none.
  const valueFor = (box: HTMLElement | null): string => {
    if (box === null || box === given) return '';
    const room = roomIn(box, part);
    if (room === null) return '';
    if (box.clientHeight >= document.documentElement.clientHeight) {
      given = box;
      return '';
    }
    return `${String(room)}px`;
  };
  const measure = (): void => {
    const box = scrollBoxOf(part);
    if (box !== watched) {
      watched = box;
      look(box);
    }
    set(valueFor(box), box);
  };
  const sizes = new ResizeObserver(measure);
  const content = new MutationObserver(measure);
  // The part, and the box with what is in it: a bar above the part, the box's own size.
  function look(box: HTMLElement | null): void {
    sizes.disconnect();
    content.disconnect();
    sizes.observe(part);
    const head = part.querySelector(':scope > .sk-result-head');
    if (head !== null) sizes.observe(head);
    if (box === null) return;
    sizes.observe(box);
    content.observe(box, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
  }
  measure();
  return () => {
    sizes.disconnect();
    content.disconnect();
    part.style.removeProperty(PROPERTY);
    part.style.removeProperty(LEAST);
    part.removeAttribute(WHOLE);
  };
}

export function useResultBox(): RefCallback<HTMLElement> {
  return useCallback((part: HTMLElement | null) => (part === null ? undefined : watch(part)), []);
}
