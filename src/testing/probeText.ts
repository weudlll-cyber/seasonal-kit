/**
 * @file   src/testing/probeText.ts
 * @brief  The probe's rule on text sizes: every visible text has one of the kit's four sizes.
 *
 * Responsibility: in-page functions ./probe runs, given ./probeBase's helpers (`b`).
 *                 `offScaleText` names each visible element whose own text is set in none of
 *                 `--sk-font-size-small`, `-body`, `-lead` and `-title` as the page resolves them
 *                 at its window width and root font, inside the element's own parent so a page
 *                 zoom (CSS `zoom` on the root) changes tokens and text alike (since v0.58.0; half a
 *                 pixel apart is the same). Inside a
 *                 fitted root scaled away from 1 (../fit.ts, `data-sk-fit-scale`) a size also passes
 *                 scaled, or at the text floor where the scaled one would be under it, and the
 *                 title's also at the display floor: these are the scaled text tokens of
 *                 ../../css/fit.css (`--sk-fit-font-size-*`, since v0.49.0, K136), accepted for
 *                 every game, so none lists its scaled sizes. Since v0.60.2 a size also passes at the
 *                 scale the page gives the kit's bars (`--sk-bar-scale`, ../../css/fit.css, resolved
 *                 where the element is: the app header, the game bar and the phase strip grow by it
 *                 since v0.60.0 and v0.60.1, each size never past the next larger token, and the
 *                 header may take a scale of its own between 1 and the page's, which the in-page
 *                 `useHeaderFold` sets so that it keeps one row). Left out: the kit's own parts with a size of
 *                 their own (`kitSizes`), what a game declares (./probe `intendedTextSizes`) and
 *                 what that holds, text drawn in SVG (its size is in the drawing's units),
 *                 and a page that sets no such token. Like ./probeBase they are put into the page
 *                 as source text.
 * Depends on:     ./probeBase
 * Source:         new in the kit: the handbook asked for the four sizes and nothing checked it.
 */
import type { Base, Steps } from './probeBase.js';

// The kit's parts whose size is their own: the start card's title, the result frame's headline
// and the game bar's count (its badge floor).
function kitSizes(): string {
  return '.sk-start-head h1, .sk-result-head > :is(h1, h2, h3, h4, h5, h6):first-child, .sk-bar-badge';
}

// The size in px of each CSS size inside its element (a floor is an expression, `max(14px, 0.875rem)`).
// All the spans of a call are put in before the first is read (since v0.61.0): one style pass for the
// call (`resolvedAlike` asks a few parents at a time), where one a span made a pass of the probe take
// most of a second on a large screen.
function resolved(asks: readonly (readonly [Element, string])[]): number[] {
  const boxes = asks.map(([parent, size]) => {
    const box = document.createElement('span');
    box.style.fontSize = size;
    parent.append(box);
    return box;
  });
  const sizes = boxes.map((box) => Number.parseFloat(getComputedStyle(box).fontSize));
  for (const box of boxes) box.remove();
  return sizes;
}

// The four size tokens, smallest first, as custom-property names; the one list `hasTokens` and
// `inParents` both read (in the page, with the others of `TEXT`).
function tokenNames(): string[] {
  return ['small', 'body', 'lead', 'title'].map((name) => `--sk-font-size-${name}`);
}

// True where the page sets all four tokens inside `parent`.
function hasTokens(parent: Element): boolean {
  const style = getComputedStyle(parent);
  return tokenNames().every((name) => style.getPropertyValue(name).trim() !== '');
}

// What decides how a `var()` size resolves inside an element: the variables' own text, the font and
// the page zoom there. Empty where one is in container units, which depend on the box itself.
function sizeKey(b: Base, el: Element, names: readonly string[]): string {
  const style = getComputedStyle(el);
  const values = names.map((name) => style.getPropertyValue(name));
  if (values.some((value) => /\dcq/.test(value))) return '';
  const zoom = (el as { currentCSSZoom?: number }).currentCSSZoom ?? b.unit(el);
  return [...values, style.fontSize, style.fontFamily, zoom].join('|');
}

// The `sizes` in px inside each element, measured once for all that resolve them alike (since
// v0.62.1: a box a size for every element made a pass of the probe stall a played match).
function* resolvedAlike(
  b: Base,
  els: readonly Element[],
  names: readonly string[],
  sizes: readonly string[],
): Steps<Map<Element, number[]>> {
  const alike = new Map<string | Element, Element[]>();
  for (const el of els) {
    yield;
    const key = sizeKey(b, el, names) || el;
    alike.set(key, [...(alike.get(key) ?? []), el]);
  }
  // A few elements' boxes at a time, so a large page is not held for all of them at once. The one
  // measured for the others is one still on the page: it may have gone in a pause.
  const groups = [...alike.values()];
  const measured = new Map<Element, number[]>();
  for (let i = 0; i < groups.length; i += 4) {
    yield;
    const some = groups.slice(i, i + 4);
    const ones = some.map((group) => group.find((el) => el.isConnected) ?? document.body);
    const px = resolved(ones.flatMap((el) => sizes.map((size) => [el, size] as const)));
    some.forEach((group, n) => {
      const own = px.slice(n * sizes.length, (n + 1) * sizes.length);
      for (const el of group) measured.set(el, own);
    });
  }
  return measured;
}

// What each parent resolves: the four tokens, smallest first (so under the same page zoom as the text
// judged there, since v0.58.0), and the kit bars' scale there, `--sk-bar-scale` (1 where nothing sets
// it), so a header that took a scale of its own is read as it is.
function* inParents(
  b: Base,
  parents: readonly Element[],
): Steps<Map<Element, { tokens: number[]; bar: number }>> {
  const names = tokenNames();
  const sizes = [...names.map((name) => `var(${name})`), 'calc(var(--sk-bar-scale, 1) * 1000px)'];
  const px = yield* resolvedAlike(b, parents, [...names, '--sk-bar-scale'], sizes);
  return new Map(
    parents.map((parent) => {
      const at = px.get(parent) ?? [];
      return [parent, { tokens: at.slice(0, 4), bar: (at[4] ?? 1000) / 1000 }];
    }),
  );
}

// The sizes an element's text may have: the tokens, and under a scale what the kit's own rules make
// of them (../../css/fit.css): the fitted root's, or outside one the page's fit, and the bars' (`bar`,
// since v0.60.2).
// `floors`: the text and display floor as the element has them (a component may set its own).
function allowedSizes(
  el: Element,
  tokens: readonly number[],
  bar: number,
  floors: readonly number[],
): number[] {
  const root = el.closest('[data-sk-fit-scale]');
  // Outside a fitted root the scale is the page's fit, published on <html> (../fitPage.ts, since
  // v0.60.0; an attribute since v0.64.0).
  const page = document.documentElement.getAttribute('data-sk-fit-page') ?? '';
  const own = root === null ? parseFloat(page) : Number(root.getAttribute('data-sk-fit-scale'));
  const scales = [own, bar].filter((scale) => Number.isFinite(scale) && scale !== 1);
  // Below 1 the token times the scale; above 1 (since v0.58.0, K158) the same, but never past the
  // next larger token (the title's is the ceiling's): css/fit.css `--sk-fit-font-size-*`.
  const scaled = scales.flatMap((scale) =>
    tokens.map((size, i) => Math.min(size * scale, tokens[i + 1] ?? Infinity)),
  );
  if (scaled.length === 0) return [...tokens];
  return [
    ...tokens,
    ...scaled,
    ...scaled.map((size) => Math.max(size, floors[0] ?? 0)),
    ...scales.map((_, i) => Math.max(scaled[(i + 1) * tokens.length - 1] ?? 0, floors[1] ?? 0)),
  ];
}

// The HTML elements with text of their own that a reader sees, `own` and what it holds left out.
function* seenTexts(b: Base, own: string): Steps<Element[]> {
  const texts: Element[] = [];
  for (const el of document.body.querySelectorAll('*')) {
    yield;
    const html = el.namespaceURI === 'http://www.w3.org/1999/xhtml' && el.closest(own) === null;
    if (html && b.textBoxes(el).length > 0 && b.shown(el)) texts.push(el);
  }
  return texts;
}

function* offScaleText(b: Base, meant: readonly string[] = []): Steps<string[]> {
  if (!hasTokens(document.body)) return [];
  // The kit's own parts and a game's declared ones, with what they hold.
  const own = [kitSizes(), ...meant].join(', ');
  const texts = yield* seenTexts(b, own);
  const parentOf = (el: Element): Element => el.parentElement ?? document.body;
  // The tokens as each parent resolves them: a page zoom on a root changes both sides alike.
  const parents: Element[] = [];
  // What a parent's sizes rest on, as it is before they are read (a header may take another scale).
  const stamp = (parent: Element): string =>
    sizeKey(b, parent, ['--sk-font-size-small', '--sk-font-size-title', '--sk-bar-scale']);
  const stamps = new Map<Element, string>();
  for (const parent of new Set(texts.map(parentOf))) {
    yield;
    stamps.set(parent, stamp(parent));
    if (hasTokens(parent)) parents.push(parent);
  }
  const byParent = yield* inParents(b, parents);
  // Whether an element's size is one it may have, with these floors.
  const fits = (el: Element, size: number, floors: readonly number[]): boolean => {
    const seen = byParent.get(parentOf(el)) ?? { tokens: [], bar: 1 };
    const may = allowedSizes(el, seen.tokens, seen.bar, floors);
    return may.some((allowed) => Math.abs(allowed - size) <= 0.5);
  };
  // Floors are resolved only for what no size fits without them: most text needs none.
  const sizeOf = new Map<Element, number>();
  const odd: Element[] = [];
  for (const el of texts) {
    yield;
    const size = Number.parseFloat(getComputedStyle(el).fontSize);
    sizeOf.set(el, size);
    if (!fits(el, size, [])) odd.push(el);
  }
  const names = ['--sk-floor-text', '--sk-floor-display'];
  const sizes = names.map((name) => `var(${name})`);
  const floors = yield* resolvedAlike(b, odd, names, sizes);
  // The judgment is one read with no pause in it: a text that left the page, or whose size or
  // whose parent's sizes changed since they were read, is judged in the next pass (a finding rests
  // on one moment), and what is judged is judged against the page as it is now.
  const unchanged = (el: Element, size: number): boolean =>
    el.isConnected && stamps.get(parentOf(el)) === stamp(parentOf(el)) && size === sizeOf.get(el);
  const found: string[] = [];
  for (const el of odd) {
    const size = Number.parseFloat(getComputedStyle(el).fontSize);
    if (!unchanged(el, size) || fits(el, size, floors.get(el) ?? [])) continue;
    found.push(b.marked(el, `${b.nameOf(el)} ${String(Math.round(size * 10) / 10)}px`));
  }
  return found;
}

// The rule as one object, in the order the page defines its parts.
export const TEXT = {
  kitSizes,
  tokenNames,
  resolved,
  hasTokens,
  sizeKey,
  resolvedAlike,
  inParents,
  allowedSizes,
  seenTexts,
  offScaleText,
};
export type Text = typeof TEXT;
