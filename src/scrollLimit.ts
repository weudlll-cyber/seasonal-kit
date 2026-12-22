/**
 * @file   src/scrollLimit.ts
 * @brief  Whether something limits a scroll box's height, so that a strip could be wanted at all (v0.66.11, K207).
 *
 * Responsibility: `limited(box)` is false for a box whose height is its content's: with its own height and maximum,
 *                 and what its parent holds it by (a column flex's basis, a row flex's or a grid's alignment) released for the moment it is as high as it is now (within a pixel), so no room
 *                 is short for its content and nothing can scroll; what lies past its edge then is only something
 *                 moved by a transform or an animation (Bingo's standings: a row that slides up is 1 to 18 px past
 *                 the box for half a second). The strip is a border, and the box of such a height follows its content,
 *                 so the strip made it 22 px higher each time it came and lower each time it went (Bingo at 390 x 844:
 *                 1123 against 1101 px, the page jumping with it). A box that is limited keeps its height whether
 *                 the strip shows or not (it is `border-box`). The release is one forced layout, written and taken
 *                 back in one step, only asked where the box looks taller than itself.
 * Used by:        ./scrollMore
 * Source:         new in the kit (owner decision of 2026-12-22, K207; found in Bingo's pre-test round).
 */

// What holds a box's height besides its own: in a column flex its basis, in a row flex and in a grid its alignment
// across (a column flex's alignment is the width: released, the text would wrap anew and the height with it).
function holdersOf(box: HTMLElement): ReadonlyArray<readonly [string, string]> {
  const parent = box.parentElement;
  if (parent === null) return [];
  const { display, flexDirection } = getComputedStyle(parent);
  if (/flex/.test(display)) {
    return flexDirection.startsWith('column') ? [['flex', 'none']] : [['align-self', 'start']];
  }
  return /grid/.test(display) ? [['align-self', 'start']] : [];
}

export function limited(box: HTMLElement): boolean {
  // The page is as high as its content, and scrolls in the window: it is limited by the window.
  if (box === box.ownerDocument.documentElement) return true;
  const before = box.offsetHeight;
  const at = box.scrollTop;
  // A box with no layout (not shown, or a test's DOM) has no height to compare: it stays as it was judged.
  if (before === 0) return true;
  const released: ReadonlyArray<readonly [string, string]> = [
    ['height', 'auto'],
    ['max-height', 'none'],
    ...holdersOf(box),
  ];
  const kept = released.map(
    ([name]) =>
      [name, box.style.getPropertyValue(name), box.style.getPropertyPriority(name)] as const,
  );
  for (const [name, value] of released) box.style.setProperty(name, value, 'important');
  const free = box.offsetHeight;
  for (const [name, value, priority] of kept) {
    if (value === '') box.style.removeProperty(name);
    else box.style.setProperty(name, value, priority);
  }
  // Released, the box cannot scroll and the browser pulls its position up: a measure leaves it where it found it.
  if (box.scrollTop !== at) box.scrollTop = at;
  return Math.abs(free - before) > 1;
}
