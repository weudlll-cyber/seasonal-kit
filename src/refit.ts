/**
 * @file   src/refit.ts
 * @brief  What a part redoes in the same step as a fit, and when more fonts have loaded: one list, one listener
 *         (v0.64.0).
 *
 * Responsibility: a fit changes row heights and box heights; what measures them (a list's least rows
 *                 ./leastRows, a drawing's or a pin's sight ./sightWatch, a result's long words
 *                 ./react/useLongWords) heard of it from their size observers only a frame later, so one
 *                 frame was painted with the old measure. `afterFit(box, redo)` puts a box's redo on the
 *                 list and returns the take-off; `refitted(root, box)` runs those of the fitted box, the
 *                 root and every scroll box, drawing box and pinned part in it, in the order of the
 *                 calls. ./fit calls it after each fitting, never inside an observer's delivery.
 *                 A web font that swaps in changes row heights the same way, and that is heard in one
 *                 place: `whenFonts(redo)` calls `redo` once the fonts that are loading have (`ready`) and each
 *                 time more of them have loaded (`loadingdone`), through the one listener this module keeps
 *                 while anyone waits. Each redo of `afterFit` is on it, and so are ./fit's own refit and
 *                 ./react/useLeastRows's placings floor.
 *                 The names of the events the fit and its neighbours send and hear are here too.
 * Used by:        ./fit, ./leastRows, ./sightWatch, ./fitPage, ./viewMarks, ./react/useLongWords,
 *                 ./react/useHeaderFold, ./testing/sweep, ./testing/compareCapture
 * Source:         new in the kit.
 */
// What a drawing box (./drawingBox) and a list's least rows (./leastRows) tell the fit when a least
// height changes (./fit listens on the fitted box).
export const DRAW_EVENT = 'sk-draw';

// A game or a test asks for one more fitting: `document.dispatchEvent(new Event('sk-refit'))` (v0.66.4,
// HANDBOOK "Asking for a refit"). For a change the fit cannot see, a rule edited through the CSS object
// model (`sheet.insertRule`, `rule.style.setProperty`); a style or link element added, taken away or
// rewritten is seen without it (./fit).
export const REFIT_EVENT = 'sk-refit';

// The page's fit was published (./fitPage, heard by ./react/useHeaderFold), and the root font size changed
// (sent by a game's own size control, a sweep or a capture; heard by ./viewMarks). Event names are kept
// here so a sender and a listener cannot differ.
export const PAGE_FIT_EVENT = 'sk-fit-page';
export const ROOT_FONT_EVENT = 'sk-root-font';

// The one signal that a fit is not done (K281): a fitted root carries this mark from the moment a change of its box's
// size, the page's content, the style sheets, the root font or the fonts has asked for a fitting until the last fitting
// that comes of it has run (./fit); a list carries it from the moment its own measure is asked for until it has run
// (./leastRows). `data-sk-fit-scale` is set at the first fitting and stays, so it says nothing of a refit. The testing
// tools wait for no element in the page to have it (./testing/sweepMotion), never a fixed time.
export const FIT_PENDING = 'data-sk-fit-pending';

// Who hears of the fonts, and the font set the one listener is on (a DOM without one, a test's, has none).
const waiting = new Set<() => void>();
let listening: FontFaceSet | null = null;

const fontsDone = (): void => {
  for (const redo of [...waiting]) redo();
};

export function whenFonts(redo: () => void): () => void {
  const fonts = (document as { fonts?: FontFaceSet }).fonts;
  if (fonts === undefined) return () => undefined;
  if (listening === null) {
    listening = fonts;
    fonts.addEventListener('loadingdone', fontsDone);
  }
  waiting.add(redo);
  // The fonts that were loading when the page asked: done once `ready` settles (`loadingdone` only
  // reports loads that follow).
  void fonts.ready.then(() => {
    if (waiting.has(redo)) redo();
  });
  return () => {
    waiting.delete(redo);
    if (waiting.size === 0 && listening !== null) {
      listening.removeEventListener('loadingdone', fontsDone);
      listening = null;
    }
  };
}

const redone = new WeakMap<Element, Set<() => void>>();

export function afterFit(box: Element, redo: () => void): () => void {
  const list = redone.get(box) ?? new Set();
  redone.set(box, list.add(redo));
  const unwait = whenFonts(redo);
  return () => {
    list.delete(redo);
    unwait();
  };
}

export function refitted(root: Element, box: Element): void {
  for (const each of new Set([
    box,
    root,
    ...root.querySelectorAll('.sk-scroll-box, [data-sk-draw], [data-sk-pin]'),
  ])) {
    for (const redo of redone.get(each) ?? []) redo();
  }
}
