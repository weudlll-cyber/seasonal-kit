/**
 * @file   src/foldRoom.ts
 * @brief  What the heading fold (and the least rows) set on elements through the CSSOM, taken back or lifted.
 *
 * Responsibility: `set(box, element, property, value)` writes an inline style and remembers what stood there,
 *                 under the box; `takeBack(box)` restores all of it before every pass; `liftRoom(box)` restores
 *                 it for the moment the fit measures and returns what sets it again (./fitMeasure,
 *                 ./leastRows).
 * Depends on:     nothing
 * Used by:        ./foldHeadings, ./fitMeasure, ./leastRows
 * Source:         ./wholeRowsRoom (v0.65.0), cut down in v0.67.0 to what is left of it once the whole-rows cut
 *                 is gone.
 */

type Change = readonly [element: HTMLElement, property: string, value: string];

// What each box has set, with what stood there before.
const changes = new WeakMap<HTMLElement, Change[]>();

// Sets `value` on `element`, to be taken back or lifted with what `box` has set.
export function set(box: HTMLElement, element: HTMLElement, property: string, value: string): void {
  const list = changes.get(box) ?? [];
  list.push([element, property, element.style.getPropertyValue(property)]);
  changes.set(box, list);
  element.style.setProperty(property, value);
}

const write = (element: HTMLElement, property: string, value: string): void => {
  if (value === '') element.style.removeProperty(property);
  else element.style.setProperty(property, value);
};

export function takeBack(box: HTMLElement): void {
  for (const [element, property, before] of [...(changes.get(box) ?? [])].reverse()) {
    write(element, property, before);
  }
  changes.delete(box);
}

// Takes it back for the moment; the returned function sets it again.
export function liftRoom(box: HTMLElement): () => void {
  const list = changes.get(box) ?? [];
  const now = list.map(
    ([element, property]) => [element, property, element.style.getPropertyValue(property)] as const,
  );
  for (const [element, property, before] of [...list].reverse()) write(element, property, before);
  return () => {
    for (const [element, property, value] of now) write(element, property, value);
  };
}

// Lifts what the fold set in `root`, `box` and every scroll box in them while the fit measures (./fitMeasure);
// the returned function sets it all again.
export function liftAround(root: HTMLElement, box: HTMLElement): () => void {
  const boxes = new Set([box, ...box.querySelectorAll<HTMLElement>('.sk-scroll-box'), root]);
  const again = [...boxes].map((each) => liftRoom(each));
  return () => {
    for (const put of again) put();
  };
}
