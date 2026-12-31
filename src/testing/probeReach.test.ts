// @vitest-environment jsdom
/**
 * @file   src/testing/probeReach.test.ts
 * @brief  What a pointer can reach: the probe measures a control's clearance against what a held own row's plate leaves of
 *         the neighbour, not against the part that lies under it (K318).
 *
 * Responsibility: a row held at the foot or the head of its scrolling box paints a plate over the rows that scroll under
 *                 it; a control of such a row is no neighbour where the plate covers it, so the own row's link is not
 *                 judged "touching" it (`reachBox`, `plateOf`, `uncovered` in ./probeBase, read by ./probeTargets); a
 *                 neighbour that stays reachable beside or above the plate is still a neighbour, and a row that is not
 *                 held covers nothing. The boxes are given by attributes, as in ./probeRules.test.ts. The same in a
 *                 real browser, with the kit's own list and plate: showcase/ownReach.spec.ts.
 * Depends on:     vitest, jsdom, ../../tests/jsdomBoxes
 * Source:         new in the kit (K318), from Bingo's report on v0.68.0 (44 smallTargets findings on the held own row).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { installBoxes } from '../../tests/jsdomBoxes.js';

import { runProbe } from './probe.js';

beforeAll(() => {
  installBoxes();
  const sizes: Record<string, number> = {
    clientWidth: 400,
    clientHeight: 100,
    scrollWidth: 100,
    scrollHeight: 100,
  };
  for (const [name, value] of Object.entries(sizes)) {
    Object.defineProperty(Element.prototype, name, { configurable: true, get: () => value });
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

// A scrolling box 60 px high with a dense list in it; a row is `data-box="0 top 200 24"`, its link 80 x 24.
const row = (top: number, over = ''): string =>
  `<li ${over} data-box="0 ${String(top)} 200 24"><a href="#r${String(top)}" style="display: block" data-box="0 ${String(top)} 80 24">r${String(top)}</a></li>`;
const list = (rows: string): string =>
  `<div style="overflow: auto" data-box="0 0 200 60"><ol class="sk-dense-list" style="--sk-dense-list: 1">${rows}</ol></div>`;
const small = (html: string): readonly string[] => {
  document.body.innerHTML = html;
  return runProbe(44).smallTargets;
};

const FOOT = 'data-sk-own data-sk-own-held="foot"';
const HEAD = 'data-sk-own data-sk-own-held="top"';

describe('a held own row and the row under its plate', () => {
  it('is no neighbour of the own link where the plate covers it, held at the foot', () => {
    // The own row stands 3 px from the box's foot (33..57); the row that scrolls under it (40..64) is cut by the box
    // and lies, as far as it is seen (40..60), under the row and its gap.
    expect(small(list(`${row(40)}${row(33, FOOT)}`))).toEqual([]);
  });

  it('is no neighbour of the own link where the plate covers it, held at the head', () => {
    // The own row stands 3 px from the box's head (3..27); the row under it (-4..20) is cut by the box.
    expect(small(list(`${row(-4)}${row(3, HEAD)}`))).toEqual([]);
  });

  it('finds the own link at once where the same row is not held: nothing is covered then', () => {
    expect(small(list(`${row(40)}${row(33, 'data-sk-own')}`))).toHaveLength(1);
  });

  it('still finds a neighbour that stays reachable beside the plate', () => {
    // 8..32 ends 1 px above the own row; the plate (30..60) takes the last 2 px, 3 px are left: under 3.5.
    const found = small(list(`${row(8)}${row(33, FOOT)}`));
    expect(found).toHaveLength(2);
    expect(found.join()).toContain('r33');
  });

  it('still finds two links of the own row that stand too close to each other', () => {
    const own = `<li ${FOOT} data-box="0 33 200 24"><a href="#x" style="display: block" data-box="0 33 80 24">x</a><a href="#y" style="display: block" data-box="82 33 80 24">y</a></li>`;
    expect(small(list(own))).toHaveLength(2);
  });
});
