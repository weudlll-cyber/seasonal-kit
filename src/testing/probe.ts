/**
 * @file   src/testing/probe.ts
 * @brief  One in-page measurement of a screen: overflow, cut text, small and overlapping
 *         controls, a fitted root whose content does not fit it, text of a size of its own.
 *
 * Responsibility: `probe(page)` runs in the browser and returns what is wrong with the screen as
 *                 it is now (an overlap declared in `meant`, with a decision number, is not wrong;
 *                 one without a number is refused, since v0.39.0):
 *                 - `hScroll`: the page scrolls sideways;
 *                 - `outside`: the outermost boxes reaching past the window's sides, and (since
 *                   v0.36.0) past its top, or past its bottom where nothing scrolls to them;
 *                 - `cut`: visible text an ancestor's `overflow: hidden` or `clip` cuts (an
 *                   ellipsis on purpose is no cut, since v0.60.6; ./probeRules `endsInEllipsis`);
 *                 - `smallTargets`: a control (link, button, field, summary, button role) under
 *                   `targetPx` (44) in either direction. A link inside running text is exempt, as
 *                   WCAG 2.5.8 exempts it; a checkbox or radio in a label is measured by the
 *                   label; one a game declares in `intendedTargets`, with its decision's number,
 *                   passes at 24 px or more (since v0.42.0); a link or button in a `.sk-dense-list` passes at 24 px with room around it
 *                   (since v0.36.0, K112); one only partly seen at the edge of its scrolling box or
 *                   the window is judged in a look where it is whole (since v0.44.0);
 *                 - `overlaps` (since v0.36.0): a control lying over or under a part beside it;
 *                 - `clippedFits`: a fitted root (`[data-sk-fit-scale]`, ../fit.ts) with a part
 *                   outside its padding box, where it is cut: even at its floor it does not fit
 *                   (a root that scrolls hides nothing, since v0.36.0). The tallest letters of a
 *                   first line may stand above its line box by the font's ascent there, where the
 *                   line height is smaller than the font (since v0.42.0). SVG content counts by what
 *                   is drawn (since v0.60.6: a shape's own box through its transform, a group none);
 *                 - `fitScrolls` (since v0.60.0, K168): a screen the fit marked `data-sk-fit="scroll"`
 *                   (../fitScroll.ts, the last resort at the scale floor) in a window of 1024x600 CSS
 *                   px or more, at the default root font, in the desktop layout: there it must fit;
 *                   a phone, a smaller window and a larger font may scroll;
 *                 - `fixedOverlaps` (since v0.60.3, K168): two fixed parts of a fitted root whose boxes
 *                   overlap by more than 1 px (./probeFixed);
 *                 - `signOverlaps`, `signJumps`, `signWords` (since v0.60.4, K170): content that lies under the
 *                   "More below" sign's box at rest, half way or at the end of the scroll, a box whose outer
 *                   height changes when the sign's marks flip, and words that lie outside the box's bottom
 *                   strip or outside what of the box shows (./probeSign);
 *                 - `moving` (since v0.60.3): set by `probe` itself, which waits up to 2 s for every
 *                   animation and transition that ends before it measures (a list gliding to new places
 *                   is not overlapping), and says so here where something still ran;
 *                 - `textSizes` (since v0.41.0): visible text in none of the four `--sk-font-size-`
 *                   tokens (./probeText), apart from the components a game declares in
 *                   `intendedTextSizes`, each with its decision's number (since v0.42.0).
 *                 Hidden elements and text only for screen readers (a 1 px box) are left out. A
 *                 finding about an element of which nothing is in the window and unclipped ends
 *                 with " (not visible)" (since v0.39.0).
 *                 `wholeCount(page, selector)` (since v0.38.0) counts the elements wholly in
 *                 sight, for the sweep's floors (./sweepFloors); with `leading` (since v0.41.0)
 *                 only the first ones, up to the first that is not.
 *                 The in-page functions (./probeBase, ./probeRules, ./probeTargets, ./probeText
 *                 and those below) are put into the page as source text and call each other by name.
 * Depends on:     ./decision, ./probeBase, ./probeFixed, ./probeRules, ./probeTargets, ./probeText,
 *                 ./sweepMotion;
 *                 @playwright/test (types)
 * Source:         seasonal-bingo-royale e2e/acceptance/fitProbe.ts at 8d20904 (`clipsOf`,
 *                 `readable`, the text fragments, `cutText`, `wideBoxes`, the injection).
 *                 Generalised: touch targets and fitted roots added; its text floor and card
 *                 cells stay in the game.
 */
import type { Page } from '@playwright/test';

import { needsNumber } from './decision.js';
import { BASE, type Base, type Rect } from './probeBase.js';
import { FIXED, type Fixed } from './probeFixed.js';
import { SIGN, type Sign } from './probeSign.js';
import { RULES, type Meant, type Rules } from './probeRules.js';
import { TARGETS, type Targets } from './probeTargets.js';
import { TEXT, type Text } from './probeText.js';
import { motionEnded, stillMoving, type IntendedMotion } from './sweepMotion.js';

export interface Probe {
  readonly hScroll: boolean;
  readonly outside: readonly string[];
  readonly cut: readonly string[];
  readonly smallTargets: readonly string[];
  readonly overlaps: readonly string[];
  readonly clippedFits: readonly string[];
  readonly fitScrolls: readonly string[];
  readonly fixedOverlaps: readonly string[];
  readonly collapsedFits: readonly string[];
  readonly signOverlaps: readonly string[];
  readonly signJumps: readonly string[];
  readonly signWords: readonly string[];
  // Set by `probe` only: animations or transitions still running when it gave up waiting for them.
  readonly moving: readonly string[];
  readonly textSizes: readonly string[];
}

// An overlap a game's owner decided on, with the decision's number.
export interface IntendedOverlap extends Meant {
  readonly decision: string;
}

// A part a game's owner decided is of a size of its own, by selector, with the decision's number.
export interface IntendedPart {
  readonly selector: string;
  readonly decision: string;
}

// What a game declares for every screen alike (since v0.42.0).
export interface ProbeDeclarations {
  // Components whose text size follows the component by design: each, and what it holds, is not
  // judged against the four text sizes.
  readonly intendedTextSizes?: readonly IntendedPart[];
  // Controls smaller than `targetPx` by design: each passes at 24 px or more, never under it.
  readonly intendedTargets?: readonly IntendedPart[];
  // Parts an owner decided keep moving (./sweepMotion): the probe does not wait for them (since v0.60.3).
  readonly intendedMotion?: readonly IntendedMotion[];
}

// Everything declared, as the page's measurement takes it.
export interface Declared extends ProbeDeclarations {
  readonly overlaps?: readonly Meant[];
}

// True when a box between the element and the root, the root included, scrolls: its content is
// reachable.
function clipsInside(el: Element, root: Element): boolean {
  for (let a = el.parentElement; a !== null; a = a.parentElement) {
    const style = getComputedStyle(a);
    if (/auto|scroll/.test(`${style.overflowX} ${style.overflowY}`)) return true;
    if (a === root) break;
  }
  return false;
}

// How far the font of a first line stands above its line box: half of what the text's box is
// taller than the line height. None where the line height is `normal`.
function ascentRise(el: Element, first: Rect): number {
  const line = Number.parseFloat(getComputedStyle(el).lineHeight);
  return line > 0 ? Math.max(0, (first.bottom - first.top - line) / 2) : 0;
}

// The first part of a fitted root that reaches outside its padding box, where `overflow: hidden`
// cuts. Content that only runs into the root's own padding is still seen, so it does not count.
function outsideOf(b: Base, root: Element): string | null {
  const box = root.getBoundingClientRect();
  // The root's client box is in page px, its rect in window px: one unit under a page zoom.
  const u = b.unit(root);
  const left = box.left + root.clientLeft * u;
  const top = box.top + root.clientTop * u;
  for (const el of root.querySelectorAll('*')) {
    if (!b.shown(el)) continue;
    const past = (r: Rect, above = 0): boolean =>
      r.left < left - 1.5 ||
      r.top < top - 1.5 - above ||
      r.right > left + root.clientWidth * u + 1.5 ||
      r.bottom > top + root.clientHeight * u + 1.5;
    const [first, ...rest] = b.textBoxes(el);
    const own = b.drawnBox(el);
    const rise = first === undefined ? 0 : ascentRise(el, first);
    // An inline element's own box is as high as its font, like its first line's.
    const inline = getComputedStyle(el).display === 'inline';
    const over =
      (own !== null && past(own, inline ? rise : 0)) ||
      rest.some((r) => past(r)) ||
      (first !== undefined && past(first, rise));
    if (over && !clipsInside(el, root)) return b.nameOf(el);
  }
  return null;
}

function clippedFits(b: Base): string[] {
  return [...document.body.querySelectorAll('[data-sk-fit-scale]')].flatMap((root) => {
    const part = b.shown(root) ? outsideOf(b, root) : null;
    return part === null ? [] : [`${b.nameOf(root)} cuts ${part}`];
  });
}

// Fitted screens that scroll where the guarantee says they fit: a desktop window of 1024x600 or
// more at the default root font (K168). Counted by the box that scrolls, the page's included.
function fitScrolls(b: Base): string[] {
  const html = document.documentElement;
  const plain = parseFloat(getComputedStyle(html).fontSize) <= 16;
  const room = window.innerWidth >= 1024 && window.innerHeight >= 600;
  if (!plain || !room || html.getAttribute('data-sk-view') === 'phone') return [];
  return [...document.querySelectorAll('[data-sk-fit="scroll"]')].map(
    (e) => `${b.nameOf(e)} scrolls`,
  );
}

// The whole measurement, as the page runs it (exported for the unit tests, not from the entry).
export function runProbe(
  targetPx: number,
  b: Base = BASE,
  r: Rules & Targets & Text & Fixed & Sign = { ...RULES, ...TARGETS, ...TEXT, ...FIXED, ...SIGN },
  declared: Declared = {},
): Omit<Probe, 'moving'> {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const page = document.scrollingElement ?? document.documentElement;
  const cut = [...document.body.querySelectorAll('*')].flatMap((el) => {
    if (!b.shown(el)) return [];
    const boxes = b.textBoxes(el);
    return boxes.length > 0 && r.isCut(b, el, boxes) ? [b.marked(el, b.nameOf(el))] : [];
  });
  return {
    hScroll: page.scrollWidth > width + 1,
    outside: [...r.wideBoxes(b, width), ...r.edgeBoxes(b, height)],
    cut,
    smallTargets: r.smallTargets(
      b,
      targetPx,
      (declared.intendedTargets ?? []).map((part) => part.selector),
    ),
    overlaps: r.overlaps(b, declared.overlaps ?? []),
    clippedFits: clippedFits(b),
    fitScrolls: fitScrolls(b),
    fixedOverlaps: r.fixedOverlaps(b),
    collapsedFits: r.collapsedParts(b),
    signOverlaps: r.signOverlaps(b),
    signJumps: r.signJumps(b),
    signWords: r.signWords(b),
    textSizes: r.offScaleText(
      b,
      (declared.intendedTextSizes ?? []).map((part) => part.selector),
    ),
  };
}

// Every function the page needs, in one place: their source is what is injected, each as a
// constant of its own name.
const OWN = [clipsInside, ascentRise, outsideOf, clippedFits, fitScrolls, runProbe];

// One expression: define the parts in the page, then run `call` there.
export function inPage(call: string): string {
  const rules = { ...RULES, ...TARGETS, ...TEXT, ...FIXED, ...SIGN };
  const parts = [...Object.entries(BASE), ...Object.entries(rules)];
  const body = [
    ...parts.map(([name, part]) => `const ${name} = ${part.toString()};`),
    ...OWN.map((part) => `const ${part.name} = ${part.toString()};`),
    `const base = { ${Object.keys(BASE).join(', ')} };`,
    `const rules = { ${Object.keys(rules).join(', ')} };`,
  ].join('\n');
  return `(() => {\n${body}\nreturn ${call};\n})()`;
}

// The most the probe waits for a screen to stop moving before it measures it anyway.
const WAIT_MS = 2000;

// What a game declares, checked (every decision has its number) and as the text the page takes.
export function declaredText(
  meant: readonly IntendedOverlap[],
  declared: ProbeDeclarations,
): string {
  for (const m of meant) {
    needsNumber(`the intended overlap of "${m.control}" over "${m.over}"`, m.decision);
  }
  const { intendedTextSizes = [], intendedTargets = [] } = declared;
  for (const [what, parts] of [
    ['text size', intendedTextSizes],
    ['target', intendedTargets],
  ] as const) {
    for (const part of parts) {
      needsNumber(`the intended ${what} of "${part.selector}"`, part.decision);
    }
  }
  // Only what the page needs: the sweep hands its options over, functions and all.
  return JSON.stringify({ overlaps: meant, intendedTextSizes, intendedTargets });
}

export async function probe(
  page: Page,
  targetPx = 44,
  meant: readonly IntendedOverlap[] = [],
  declared: ProbeDeclarations = {},
): Promise<Probe> {
  const all = declaredText(meant, declared);
  const { intendedMotion = [] } = declared;
  // What glides or fades is measured where it stops, not on its way (Bingo: rows of a ranked list gliding
  // to new places read as overlapping controls). No quiet moment is waited for: at once where nothing moves.
  const moving = await motionEnded(page, intendedMotion, WAIT_MS, 0);
  const seen: Omit<Probe, 'moving'> = await page.evaluate(
    inPage(`runProbe(${String(targetPx)}, base, rules, ${all})`),
  );
  return { ...seen, moving: typeof moving === 'string' ? [stillMoving(moving, WAIT_MS)] : [] };
}

export async function wholeCount(page: Page, selector: string, leading = false): Promise<number> {
  return page.evaluate(inPage(`wholeItems(base, ${JSON.stringify(selector)}, ${String(leading)})`));
}
