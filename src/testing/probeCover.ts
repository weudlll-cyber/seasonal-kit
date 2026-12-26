/**
 * @file   src/testing/probeCover.ts
 * @brief  Three faults a reader sees and the other rules did not (since v0.64.0): a part lying over
 *         text or a control, a panel with nothing in it, the same row twice.
 *
 * Responsibility: in-page functions ./probe runs, each given ./probeBase's helpers (`b`):
 *                 - `coveredParts`: an opaque part (an image, a drawing, a box with a background)
 *                   painted over a text or a control it does not hold, at two or more of five points.
 *                   Parts meant to lie over others are none: dialogs, menus, popovers (what is opened
 *                   over the page, `opened`, whatever box holds it), the docked
 *                   chat, a sticky row or head, and what a game declares (`meant`). A drawing that
 *                   takes no pointer covers all the same (./probeWhole `takeAllPointers`).
 *                 - `emptyPanels`: a panel that shows its heading and its controls, and none of the
 *                   rows or content it holds or has a list for. Content a box around the panel has
 *                   scrolled out of view is not missing: a panel cut from outside, or wholly past the
 *                   view, is judged only where it has no content at all.
 *                 - `twinRows`: a list row seen twice in one panel, one of them pinned (positioned, or
 *                   alone in a list of its own), the other in the list.
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase (types), ./probeRules (types)
 * Source:         new in the kit (Bingo's three faults seen in pictures, 2026-12-14, BACKLOG 174).
 */
import type { Base, Rect, Steps } from './probeBase.js';
import type { Meant, Rules } from './probeRules.js';

// Layers that lie over a screen by design, as a selector.
function layers(): string {
  return 'dialog, [role=dialog], [role=menu], [role=tooltip], [popover], [aria-modal=true], .sk-menu, .sk-dev-menu-panel, .sk-chat-dock';
}

// What is opened to lie over the page, the kit's own open header menu and development menu included
// (since v0.64.4, owner decision of 2026-12-16): no game declares them.
function opened(): string {
  return 'dialog[open], [popover], [aria-modal=true], .sk-menu[data-sk-open=true], .sk-dev-menu-panel';
}

// Whether an element paints what is under it away: a picture or drawing, or a box whose background
// is (nearly) solid.
function solid(el: Element): boolean {
  if (el instanceof SVGElement || /^(IMG|VIDEO|CANVAS)$/.test(el.tagName)) return true;
  const style = getComputedStyle(el);
  if (Number(style.opacity || 1) < 0.9) return false;
  if (style.backgroundImage.startsWith('url(')) return true;
  const colour = style.backgroundColor;
  if (colour === '' || colour === 'transparent') return false;
  const alpha = /^rgba\([^)]*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(colour);
  return alpha === null || Number(alpha[1] ?? alpha[2]) >= 0.9;
}

// The part painted at a point over `target`, where it is one that hides it: the outermost solid box
// between the element hit and the box that holds both. Null where the target itself is seen.
function coverAt(b: Base, target: Element, x: number, y: number): Element | null {
  // Browsers only; a test's DOM may have no hit test.
  const hit =
    typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null;
  if (hit === null || target.contains(hit) || hit.contains(target) || !b.shown(hit)) return null;
  // What is seen there is something opened over the page, whatever solid box holds it (the header
  // around its menu): by design, over the docked chat too.
  const over = hit.closest(opened());
  if (over !== null && !over.contains(target)) return null;
  let cover: Element | null = null;
  for (let a: Element | null = hit; a !== null && !a.contains(target); a = a.parentElement) {
    if (solid(a)) cover = a;
  }
  return cover;
}

// Whether a cover lies there by design: a layer (`layers`), a sticky part (rows scroll under it) or
// an overlap the game's owner decided on.
function byDesign(r: Rules, cover: Element, target: Element, meant: readonly Meant[]): boolean {
  if (cover.closest(layers()) !== null && target.closest(layers()) === null) return true;
  for (let a: Element | null = cover; a !== null && !a.contains(target); a = a.parentElement) {
    if (getComputedStyle(a).position === 'sticky') return true;
  }
  return r.isMeant(meant, cover, target) || r.isMeant(meant, target, cover);
}

// The part over two or more of five points of a box: its corners' insides and its middle.
function coverOf(b: Base, target: Element, box: Rect): Element | null {
  const [left, right] = [box.left + 1, box.right - 1];
  const [top, bottom] = [box.top + 1, box.bottom - 1];
  const points = [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
    [(left + right) / 2, (top + bottom) / 2],
  ] as const;
  const seen = new Map<Element, number>();
  for (const [x, y] of points) {
    const cover = coverAt(b, target, x, y);
    if (cover === null) continue;
    const times = (seen.get(cover) ?? 0) + 1;
    if (times >= 2) return cover;
    seen.set(cover, times);
  }
  return null;
}

// A text or a control as it is seen: what may lie under another part.
interface Target {
  readonly el: Element;
  readonly box: Rect;
}

// How many targets are hit-tested in one step: one, so a step is as long as one target's five
// `elementFromPoint` calls and the pass pauses between any two (BACKLOG 171: a step of 40 took 1178 ms
// on a game's screen). A function, as every part of the probe is: the page gets them by name.
function batch(): number {
  return 1;
}

// Each piece of an element's text, or a control's box, as far as the reader sees it.
function targetsOf(b: Base, el: Element, control: boolean): Target[] {
  const boxes = control ? [el.getBoundingClientRect()] : b.textBoxes(el);
  if (boxes.length === 0 || !b.shown(el)) return [];
  const view = b.meet(b.seenBox(el), b.windowBox());
  return boxes.map((box) => ({ el, box: b.meet(box, view) })).filter(({ box }) => !b.isEmpty(box));
}

// An element with something to hit-test, noted in one slice of the pass and tested in a later one.
interface Pick {
  readonly el: Element;
  readonly control: boolean;
}

// What a whole pass shares: the parts that take no pointer and the game's declared overlaps.
interface Run {
  readonly passing: readonly HTMLElement[];
  readonly meant: readonly Meant[];
}

// Whether a part's box meets any of the targets' boxes (what is not near one cannot lie over it).
function near(el: Element, targets: readonly Target[]): boolean {
  const o = el.getBoundingClientRect();
  return targets.some(
    ({ box }) =>
      o.left < box.right && o.right > box.left && o.top < box.bottom && o.bottom > box.top,
  );
}

// The findings of some elements, while the parts that take no pointer and are near one of them take
// one; then each gets its own rule back. Their boxes are read here, in the same step as the hit test:
// the page renders between two steps, and an element gone or moved since would have everything lying
// over it.
function hitTest(b: Base, r: Rules, run: Run, picks: readonly Pick[]): string[] {
  const { passing, meant } = run;
  const targets: Target[] = picks
    .filter(({ el }) => el.isConnected)
    .flatMap(({ el, control }) => targetsOf(b, el, control));
  const lifted = passing.filter((el) => near(el, targets));
  const before = lifted.map((el) => el.style.getPropertyValue('pointer-events'));
  for (const el of lifted) el.style.setProperty('pointer-events', 'auto', 'important');
  const found = targets.flatMap(({ el, box }) => {
    const cover = coverOf(b, el, box);
    if (cover === null || byDesign(r, cover, el, meant)) return [];
    return [b.marked(el, `${b.nameOf(cover)} lies over ${b.nameOf(el)}`)];
  });
  for (const [i, el] of lifted.entries()) el.style.setProperty('pointer-events', before[i] ?? '');
  return found;
}

function* coveredParts(b: Base, r: Rules, meant: readonly Meant[]): Steps<string[]> {
  const picks: Pick[] = [];
  const passing: HTMLElement[] = [];
  const controls = new Set(b.controls());
  for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
    yield;
    // A part that takes no pointer is not hit: it takes one while the points are asked.
    if (getComputedStyle(el).pointerEvents === 'none' && solid(el)) passing.push(el);
    const control = controls.has(el);
    if (targetsOf(b, el, control).length > 0) picks.push({ el, control });
  }
  const found = new Set<string>();
  for (let from = 0; from < picks.length; from += batch()) {
    yield;
    for (const one of hitTest(b, r, { passing, meant }, picks.slice(from, from + batch()))) {
      found.add(one);
    }
  }
  return [...found];
}

// Whether a panel holds content beside `aside` (its heading and controls), and whether any is seen.
function contentOf(b: Base, panel: Element, aside: readonly Element[]): 'seen' | 'hidden' | 'none' {
  const holds = [panel, ...panel.querySelectorAll('*')].filter(
    (el) =>
      !aside.some((a) => a.contains(el)) &&
      (/^(IMG|SVG|CANVAS|VIDEO)$/i.test(el.tagName) ||
        [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '')),
  );
  if (holds.some((el) => b.shown(el) && !b.isEmpty(b.seenBox(el)))) return 'seen';
  return holds.length > 0 ? 'hidden' : 'none';
}

// Whether the window or a box around an element shows less than all of it.
function cutFromOutside(b: Base, el: Element): boolean {
  const box = el.getBoundingClientRect();
  const seen = b.meet(b.seenBox(el), b.windowBox());
  return seen.right - seen.left < box.width - 1 || seen.bottom - seen.top < box.height - 1;
}

function* emptyPanels(b: Base): Steps<string[]> {
  const found: string[] = [];
  const panels = '.sk-panel, section, aside, [role=region], dialog, [role=dialog]';
  for (const panel of document.body.querySelectorAll(panels)) {
    yield;
    const heading = panel.querySelector('h1, h2, h3, h4, h5, h6, [role=heading]');
    if (heading === null || !b.shown(panel) || !b.shown(heading)) continue;
    const controls = b.controls().filter((el) => panel.contains(el) && b.shown(el));
    if (controls.length === 0) continue;
    const content = contentOf(b, panel, [heading, ...controls]);
    const list = panel.querySelector('ul, ol, table, tbody, [role=list]') !== null;
    const missing = content === 'hidden' ? !cutFromOutside(b, panel) : content === 'none' && list;
    if (missing) {
      found.push(b.marked(panel, `${b.nameOf(panel)}: a heading and controls, no rows or content`));
    }
  }
  return found;
}

// A row's kind and its first two pieces of text: a rank and a name, say.
function rowKey(row: Element): string {
  const walk = document.createTreeWalker(row, 4);
  const pieces: string[] = [];
  for (let n = walk.nextNode(); n !== null && pieces.length < 2; n = walk.nextNode()) {
    const text = (n.textContent ?? '').trim();
    if (text !== '') pieces.push(text);
  }
  return pieces.length === 0 ? '' : `${row.tagName}.${row.classList[0] ?? ''}|${pieces.join('|')}`;
}

// Pinned: positioned out of its place (the row or its list), or the only row of a list of its own.
function isPinned(row: Element): boolean {
  const list = row.parentElement;
  const positioned = [row, list].some(
    (el) => el !== null && /sticky|fixed|absolute/.test(getComputedStyle(el).position),
  );
  return positioned || list?.children.length === 1;
}

// Whether the reader sees at least half of a row's height.
function halfSeen(b: Base, row: Element): boolean {
  const seen = b.meet(b.seenBox(row), b.windowBox());
  return seen.bottom - seen.top >= row.getBoundingClientRect().height / 2 && !b.isEmpty(seen);
}

function* twinRows(b: Base): Steps<string[]> {
  const panel = (el: Element): Element =>
    el.closest('.sk-panel, section, aside, [role=region], dialog') ?? document.body;
  const rows: Element[] = [];
  for (const row of document.body.querySelectorAll('li, tr, [role=row], [role=listitem]')) {
    yield;
    if (b.shown(row) && halfSeen(b, row) && rowKey(row) !== '') rows.push(row);
  }
  const found: string[] = [];
  for (const pin of rows.filter(isPinned)) {
    yield;
    const twin = rows.find(
      (row) =>
        row !== pin &&
        !isPinned(row) &&
        row.parentElement !== pin.parentElement &&
        rowKey(row) === rowKey(pin) &&
        panel(row) === panel(pin),
    );
    if (twin !== undefined) {
      found.push(`${b.nameOf(twin)}: the same row twice, in the list and pinned`);
    }
  }
  return found;
}

// The in-page parts this file puts into the probe, by name (./probe injects them with the others).
export const COVER = {
  layers,
  solid,
  opened,
  coverAt,
  byDesign,
  coverOf,
  batch,
  near,
  targetsOf,
  hitTest,
  coveredParts,
  contentOf,
  cutFromOutside,
  emptyPanels,
  rowKey,
  isPinned,
  halfSeen,
  twinRows,
};

export type Cover = typeof COVER;
