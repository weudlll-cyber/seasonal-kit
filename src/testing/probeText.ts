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
import type { Base } from './probeBase.js';

// The kit's parts whose size is their own: the start card's title, the result frame's headline
// and the game bar's count (its badge floor).
function kitSizes(): string {
  return '.sk-start-head h1, .sk-result-head > :is(h1, h2, h3, h4, h5, h6):first-child, .sk-bar-badge';
}

// A custom property's size in px as the page resolves it inside `parent` (a floor is an
// expression, `max(14px, 0.875rem)`), 0 where it is not set there.
function sizeIn(parent: Element, name: string): number {
  if (getComputedStyle(parent).getPropertyValue(name).trim() === '') return 0;
  const box = document.createElement('span');
  parent.append(box);
  box.style.fontSize = `var(${name})`;
  const px = Number.parseFloat(getComputedStyle(box).fontSize);
  box.remove();
  return px;
}

// The four tokens in px, smallest first, resolved inside `parent` (so under the same page zoom as the
// text judged there, since v0.58.0); none where the page does not set them all.
function textTokens(parent: Element = document.body): number[] {
  const sizes = ['small', 'body', 'lead', 'title'].map((name) =>
    sizeIn(parent, `--sk-font-size-${name}`),
  );
  return sizes.includes(0) ? [] : sizes;
}

// The scale the kit's bars have inside `parent`, `--sk-bar-scale` as the page resolves it there (1
// where nothing sets it), so a header that took a scale of its own is read as it is.
function barScale(parent: Element): number {
  const box = document.createElement('span');
  parent.append(box);
  box.style.fontSize = 'calc(var(--sk-bar-scale, 1) * 1000px)';
  const px = Number.parseFloat(getComputedStyle(box).fontSize);
  box.remove();
  return px / 1000;
}

// The sizes an element's text may have: the tokens, and under a scale what the kit's own rules make
// of them (../../css/fit.css): the fitted root's, or outside one the page's fit, and the bars' (`bar`,
// since v0.60.2).
function allowedSizes(el: Element, tokens: readonly number[], bar = 1): number[] {
  const root = el.closest('[data-sk-fit-scale]');
  // Outside a fitted root the scale is the page's fit, `--sk-fit-page` on <html> (../fitPage.ts,
  // since v0.60.0).
  const page = getComputedStyle(document.documentElement).getPropertyValue('--sk-fit-page');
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
    // The floors as the element has them: a component may set its own.
    ...scaled.map((size) => Math.max(size, sizeIn(el, '--sk-floor-text'))),
    ...scales.map((_, i) =>
      Math.max(scaled[(i + 1) * tokens.length - 1] ?? 0, sizeIn(el, '--sk-floor-display')),
    ),
  ];
}

function offScaleText(b: Base, meant: readonly string[] = []): string[] {
  if (textTokens().length === 0) return [];
  // The tokens as each parent resolves them: a page zoom on a root changes both sides alike.
  const byParent = new Map<Element, { tokens: number[]; bar: number }>();
  // The kit's own parts and a game's declared ones, with what they hold.
  const own = [kitSizes(), ...meant].join(', ');
  return [...document.body.querySelectorAll('*')].flatMap((el) => {
    if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || el.closest(own) !== null) {
      return [];
    }
    if (!b.shown(el) || b.textBoxes(el).length === 0) return [];
    const parent = el.parentElement ?? document.body;
    const seen = byParent.get(parent) ?? { tokens: textTokens(parent), bar: barScale(parent) };
    byParent.set(parent, seen);
    const size = Number.parseFloat(getComputedStyle(el).fontSize);
    if (
      allowedSizes(el, seen.tokens, seen.bar).some((allowed) => Math.abs(allowed - size) <= 0.5)
    ) {
      return [];
    }
    return [b.marked(el, `${b.nameOf(el)} ${String(Math.round(size * 10) / 10)}px`)];
  });
}

// The rule as one object, in the order the page defines its parts.
export const TEXT = { kitSizes, sizeIn, textTokens, barScale, allowedSizes, offScaleText };
export type Text = typeof TEXT;
