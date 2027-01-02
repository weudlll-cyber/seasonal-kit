/**
 * @file   src/testing/probeBlocks.ts
 * @brief  The probe's rule for the kit's base blocks: no block gets less space than its minimum (K263).
 *
 * Responsibility: `shortBlocks` finds each shown element that carries `data-sk-block="<name>"` (the
 *                 root of a base block, set by the kit's own component) and judges its box against
 *                 `blockLeast(name)`, the table of docs/HANDBOOK.md "Where a part stops shrinking or
 *                 growing": a least height and width in px, and for a part that fills its place
 *                 (`fills`: a banner its row's width, the help panel the whole play area) that it does
 *                 fill it. A block that is hidden (`display: none`, a closed layer) is not judged. An
 *                 unknown name is a finding too, so a block cannot be added without its minimum. The
 *                 finding names the block, the box it got and the least. Only measures the box of the
 *                 block as a whole; the controls inside are held by ./probeTargets' 44 px rule.
 *                 Like ./probeBase they are put into the page as source text, so `blockLeast` keeps its
 *                 table inside its own body.
 * Depends on:     ./probeBase (types)
 * Source:         new in the kit (K263).
 */
import type { Base, Steps } from './probeBase.js';

// What a block needs at the least, in px (0: no least), by the name in `data-sk-block`; `fills` says
// what it must fill of the place it stands in. Heights: a button 44 (`--sk-hit-target`), a line of
// the 14 px text floor at line height 1.4 (19.6, 19 with rounding).
function blockLeast(name: string): { height: number; width: number; fills: string } | null {
  const table: Record<string, { height: number; width: number; fills: string }> = {
    'action-button': { height: 44, width: 44, fills: '' },
    confirm: { height: 44, width: 44, fills: '' },
    'field-message': { height: 19, width: 0, fills: '' },
    'action-message': { height: 19, width: 0, fills: '' },
    banner: { height: 44, width: 0, fills: 'width' },
    'load-state': { height: 19, width: 0, fills: '' },
    'help-button': { height: 44, width: 44, fills: '' },
    'help-panel': { height: 44, width: 44, fills: 'both' },
    'crash-screen': { height: 44, width: 44, fills: 'both' },
    // A head line of 14 px text (19) and three lines of the body (3 x 19.6, 58) are 77; the part's padding comes on top.
    panel: { height: 77, width: 0, fills: '' },
    // A panel that shows no head (no title and no aside: its `label` names it) has no head line: the three lines of the body.
    'panel-headless': { height: 58, width: 0, fills: '' },
    // One row at the least pitch: a fitted game screen may set a lower row height than the list's 36 px, never below the 24 px target floor (K374).
    ranking: { height: 24, width: 0, fills: '' },
    // One row of the rows form at the least pitch (24 px, as the ranking); the steps form is higher, never lower.
    podium: { height: 24, width: 0, fills: '' },
  };
  return table[name] ?? null;
}

// What of the place a block stands in it must fill, in px: the parent's content width for a row, the
// whole play area for a layer over it (the docked screen's content box, else the window).
function fillShort(el: Element, fills: string, box: DOMRect): string {
  if (fills === 'width') {
    const parent = el.parentElement;
    if (parent === null) return '';
    const style = getComputedStyle(parent);
    const room =
      parent.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    return box.width < room - 1 ? ` (the row is ${String(Math.round(room))} wide)` : '';
  }
  if (fills === 'both') {
    // A layer over the docked screen's play area (`.sk-docked-layer`, ../react/dockedLayer), else over the window.
    const area = document.querySelector('.sk-docked-main')?.getBoundingClientRect();
    const place = {
      width: area?.width ?? document.documentElement.clientWidth,
      height: area?.height ?? document.documentElement.clientHeight,
    };
    const short = box.width < place.width - 1 || box.height < place.height - 1;
    return short
      ? ` (the place is ${String(Math.round(place.width))}x${String(Math.round(place.height))})`
      : '';
  }
  return '';
}

function* shortBlocks(b: Base): Steps<string[]> {
  const found: string[] = [];
  for (const el of document.body.querySelectorAll('[data-sk-block]')) {
    yield;
    const name = el.getAttribute('data-sk-block') ?? '';
    // The head line is part of a panel's least only where the panel draws a head (./Panel: a title or an aside).
    const headless = name === 'panel' && el.querySelector(':scope > .sk-panel-head') === null;
    const least = blockLeast(headless ? 'panel-headless' : name);
    if (!b.shown(el)) continue;
    if (least === null) {
      found.push(b.marked(el, `${name}: a block with no minimum space in the kit`));
      continue;
    }
    const box = el.getBoundingClientRect();
    // Half a pixel of rounding, as for the other sizes.
    const small = box.height < least.height - 0.5 || box.width < least.width - 0.5;
    const fill = fillShort(el, least.fills, box);
    if (small || fill !== '') {
      const got = `${String(Math.round(box.width))}x${String(Math.round(box.height))}`;
      const need = `${String(least.width)}x${String(least.height)}`;
      found.push(b.marked(el, `${name} ${got}, least ${need}${fill}`));
    }
  }
  return found;
}

export const BLOCKS = { blockLeast, fillShort, shortBlocks };
export type Blocks = typeof BLOCKS;
