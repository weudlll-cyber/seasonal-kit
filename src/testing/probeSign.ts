/**
 * @file   src/testing/probeSign.ts
 * @brief  The probe's findings about the "More below" sign (K170, v0.60.4): content under it, and a box
 *         whose outer height depends on it.
 *
 * Responsibility: `signOverlaps(b)` runs in the browser. For each scrolling box the kit marks
 *                 (`data-sk-scrolls="true"`) it takes the sign's box, the bottom strip of the box
 *                 (`--sk-scroll-fade-height` high, an overlay since v0.67.0): a visible element of the box's own content (a
 *                 descendant with text or a picture) painted there is "content under the sign" (G1: 0 px).
 *                 An overlay laid over the box from outside, an open header menu, is not the box's content
 *                 (since v0.63.0). It is worked out from the layout and scrolls nothing (since v0.63.0):
 *                 what is in the box's flow scrolls under the sign and clears it at the end of the
 *                 list, so only what is positioned out of that flow is looked at, and it is
 *                 where it is whatever the box is scrolled to.
 *                 `signJumps(b)` flips `data-sk-more` and `data-sk-scrolls` of each such box for a moment
 *                 and reads its outer height: a box that changes height is one whose size depends on the
 *                 sign, which is how a box that follows its content resized on every frame (G2: 0 px).
 *                 The flip can clamp a box scrolled to its end, so every scroll position is put back.
 *                 Put into the page as source text, like ./probe's other parts: they use nothing
 *                 imported.
 * Source:         new in the kit (owner order of 2026-12-11, K170).
 */
import type { Base, Steps } from './probeBase.js';

// Put into the page as source text, a rule holds its helpers inside itself.
export function* signOverlaps(b: Base): Steps<string[]> {
  // Text of its own or a picture: what a reader sees as content, not a wrapper or a background.
  const isContent = (el: Element): boolean =>
    /^(IMG|SVG|CANVAS|VIDEO|INPUT|SELECT|TEXTAREA)$/i.test(el.tagName) ||
    [...el.childNodes].some(
      (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '',
    );
  // The sign's box in window px, or null where the box has none: the bottom strip of the box's outer box,
  // as high as `--sk-scroll-fade-height` says (the sign is an overlay since v0.67.0, not a border).
  const signBox = (box: Element) => {
    const s = getComputedStyle(box);
    const strip = Number.parseFloat(s.getPropertyValue('--sk-scroll-fade-height')) || 0;
    if (strip <= 0) return null;
    const r = box.getBoundingClientRect();
    return {
      top: r.bottom - strip,
      bottom: r.bottom,
      left: r.left + Number.parseFloat(s.borderLeftWidth),
      right: r.right - Number.parseFloat(s.borderRightWidth),
    };
  };
  // What of the box's content its clip may not hold back: what is positioned out of its flow, and
  // what that holds. Everything else is cut at the scrollport, above the strip.
  function* loose(box: Element): Steps<Element[]> {
    const out = new Set<Element>();
    for (const el of box.querySelectorAll('*')) {
      yield;
      const held = el.parentElement !== null && out.has(el.parentElement);
      if (held || /absolute|fixed/.test(getComputedStyle(el).position)) out.add(el);
    }
    return [...out];
  }
  // True where the element is painted in the sign's box: by the layout first, and only for one that
  // reaches it by asking what lies there.
  const reaches = (el: Element, sign: NonNullable<ReturnType<typeof signBox>>): boolean => {
    const both = b.meet(el.getBoundingClientRect(), sign);
    if (both.right - both.left < 1 || both.bottom - both.top < 1) return false;
    const x = (both.left + both.right) / 2;
    const y = (both.top + both.bottom) / 2;
    return b.shown(el) && document.elementsFromPoint(x, y).includes(el);
  };
  const found: string[] = [];
  for (const box of document.body.querySelectorAll('[data-sk-scrolls="true"]')) {
    if (!b.shown(box)) continue;
    if (signBox(box) === null) continue;
    for (const el of yield* loose(box)) {
      yield;
      // Read for each part: the box may have moved in the pause before it.
      const sign = signBox(box);
      if (sign !== null && isContent(el) && reaches(el, sign)) {
        found.push(`${b.nameOf(box)}: ${b.nameOf(el)} lies under the sign`);
      }
    }
  }
  return found;
}

// A box whose outer height changes when its marks are flipped: its size depends on the sign.
export function* signJumps(b: Base): Steps<string[]> {
  const found: string[] = [];
  const marks = ['data-sk-more', 'data-sk-scrolls'];
  for (const box of document.body.querySelectorAll('[data-sk-scrolls="true"]')) {
    if (!b.shown(box)) continue;
    // A break before the flips, never between them and their putting back.
    yield;
    const before = box.getBoundingClientRect().height;
    const kept = marks.map((m) => box.getAttribute(m));
    // Where each box from here up is scrolled to.
    const scrolled: [Element, number][] = [];
    for (let n: Element | null = box; n; n = n.parentElement) scrolled.push([n, n.scrollTop]);
    for (const m of marks) box.setAttribute(m, 'false');
    const after = box.getBoundingClientRect().height;
    marks.forEach((m, i) => {
      const was = kept[i] ?? null;
      if (was === null) box.removeAttribute(m);
      else box.setAttribute(m, was);
    });
    for (const [n, top] of scrolled) if (n.scrollTop !== top) n.scrollTop = top;
    if (Math.abs(after - before) > 1) {
      found.push(
        `${b.nameOf(box)}: ${String(Math.round(before))} px with the sign as it is, ${String(Math.round(after))} px with it flipped`,
      );
    }
  }
  return found;
}

type Edges = { left: number; right: number; top: number; bottom: number };

// The words ("More below", G6): their box lies inside the scroll box's own bottom strip, and inside what of the box
// shows. They are `position: fixed`, so an ancestor that makes a containing block (a transform, a filter, a perspective
// or a `contain` of layout or paint; a `container-type` makes none, as Chromium resolves it) moves them, and no scroll container clips them.
// `visible` is what of the box shows: its box cut by every ancestor that clips.
export function* signWords(b: Base): Steps<string[]> {
  const num = Number.parseFloat;
  const makesBlock = (s: CSSStyleDeclaration): boolean =>
    [s.transform, s.filter, s.perspective, s.backdropFilter].some((v) => !!v && v !== 'none') ||
    /layout|paint|strict|content/.test(s.contain) ||
    /transform|filter|perspective/.test(s.willChange);
  // The padding box of the words' containing block: the viewport unless an ancestor (or the box) makes one.
  const blockOf = (box: Element) => {
    for (let n: Element | null = box; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (!makesBlock(s)) continue;
      const r = n.getBoundingClientRect();
      return {
        left: r.left + num(s.borderLeftWidth),
        bottom: r.bottom - num(s.borderBottomWidth),
      };
    }
    return { left: 0, bottom: document.documentElement.clientHeight };
  };
  const visible = (box: Element): Edges => {
    const r = box.getBoundingClientRect();
    const v = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    for (let n = box.parentElement; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const c = n.getBoundingClientRect();
      for (const k of ['left', 'top'] as const) v[k] = Math.max(v[k], c[k]);
      for (const k of ['right', 'bottom'] as const) v[k] = Math.min(v[k], c[k]);
    }
    return v;
  };
  const found: string[] = [];
  for (const box of document.body.querySelectorAll('[data-sk-more="true"]')) {
    if (!b.shown(box)) continue;
    yield;
    const words = getComputedStyle(box, '::after');
    if (box.getAttribute('data-sk-edge') === 'cut' && words.content === 'none') continue;
    const cb = blockOf(box);
    const left = cb.left + num(words.left);
    const bottom = cb.bottom - num(words.bottom);
    const rect = { left, right: left + num(words.width), top: bottom - num(words.height), bottom };
    const r = box.getBoundingClientRect();
    const gap = num(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height')) || 0;
    const within = (o: Edges): boolean =>
      rect.left >= o.left - 1 &&
      rect.right <= o.right + 1 &&
      rect.top >= o.top - 1 &&
      rect.bottom <= o.bottom + 1;
    const show = visible(box);
    const strip = { left: r.left, right: r.right, top: r.bottom - gap, bottom: r.bottom };
    let wrong = within(strip) ? '' : "lie outside the box's bottom strip";
    if (wrong === '' && !within(show)) wrong = "show outside the box's visible part";
    const px = (e: Edges): string => `${String(Math.round(e.top))}-${String(Math.round(e.bottom))}`;
    if (wrong !== '')
      found.push(
        `${b.nameOf(box)}: the words ${wrong} (y: words ${px(rect)}, box ${px(r)}, shows ${px(show)})`,
      );
  }
  return found;
}

export const SIGN = { signOverlaps, signJumps, signWords };

export type Sign = typeof SIGN;
