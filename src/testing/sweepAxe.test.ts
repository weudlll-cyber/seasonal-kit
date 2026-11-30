// @vitest-environment jsdom
/**
 * @file   src/testing/sweepAxe.test.ts
 * @brief  The sweep's axe runs the kit's rules and leaves out one finding: a target under the open
 *         chat sheet.
 *
 * Responsibility: `axeFinder` runs the WCAG tags and landmark rules and names rule and targets;
 *                 a `target-size` finding loses the controls the open phone sheet is painted over
 *                 in part, and no others, and goes where none is left; every other rule stays.
 *                 On real layout: showcase/dock-sheet.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         the first test moved from ./sweep.test.ts (v0.43.0).
 */
import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it } from 'vitest';

import { axeFinder, underOpenSheet } from './sweepAxe.js';

// A builder that answers with these violations and keeps what it was told.
function builderOf(violations: { id: string; nodes: { target: unknown[] }[] }[]) {
  const told = { run: undefined as unknown, excluded: [] as string[] };
  class Builder {
    options(given: unknown): this {
      told.run = given;
      return this;
    }
    exclude(selector: string): this {
      told.excluded.push(selector);
      return this;
    }
    analyze() {
      return Promise.resolve({ violations });
    }
  }
  return { Builder, told };
}

// A page that runs its functions here.
const here = {
  evaluate: (fn: (arg: unknown) => unknown, arg: unknown) => Promise.resolve(fn(arg)),
} as unknown as Page;

describe('axeFinder', () => {
  it('runs the WCAG tags and the landmark rules, and names each rule with its targets', async () => {
    const { Builder, told } = builderOf([
      { id: 'label', nodes: [{ target: ['input'] }, { target: ['#a', 'b'] }] },
    ]);
    expect(await axeFinder(Builder)({} as Page)).toEqual(['label: input, #a b']);
    expect(told.excluded).toEqual([]);
    await axeFinder(Builder, { exclude: ['iframe.chat', '#ad'] })({} as Page);
    expect(told.excluded).toEqual(['iframe.chat', '#ad']);
    expect(told.run).toEqual({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
      rules: { region: { enabled: true }, 'landmark-main-is-top-level': { enabled: true } },
    });
  });
});

// jsdom lays nothing out: each element's box is `data-box="left top width height"`, and what is
// painted at a point is the last element there.
function layOut(html: string): void {
  document.body.innerHTML = html;
  const boxed = [...document.querySelectorAll<HTMLElement>('[data-box]')];
  for (const el of boxed) {
    const [x = 0, y = 0, w = 0, h = 0] = (el.dataset['box'] ?? '').split(' ').map(Number);
    el.getBoundingClientRect = () =>
      ({ left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }) as DOMRect;
  }
  document.elementFromPoint = (px, py) =>
    boxed.findLast((el) => {
      const r = el.getBoundingClientRect();
      return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
    }) ?? null;
}

const docked = (open: string, view = 'phone'): string =>
  '<button id="half" data-box="0 80 44 44">a</button>' +
  '<button id="clear" data-box="0 0 20 20">b</button>' +
  '<button id="above" data-box="100 80 44 44">c</button>' +
  `<section class="sk-chat-dock" data-sk-view="${view}" data-sk-open="${open}">` +
  '<div class="sk-chat-dock-body" data-box="0 100 300 200">' +
  '<button id="close" data-box="200 110 20 20">Close</button></div></section>' +
  '<p id="toast" data-box="90 90 80 80">on top of the sheet</p>';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('target size under the open chat sheet', () => {
  const all = ['#half', '#clear', '#above', '#close', '#gone'];

  it('names only a control the sheet itself is painted over', () => {
    layOut(docked('true'));
    expect(underOpenSheet(all)).toEqual(['#half']);
  });

  it('names none where the sheet is shut, or the view is a desktop', () => {
    layOut(docked('false'));
    expect(underOpenSheet(all)).toEqual([]);
    layOut(docked('true', 'desktop'));
    expect(underOpenSheet(all)).toEqual([]);
  });

  it('leaves those out of target-size alone, and drops a finding with none left', async () => {
    layOut(docked('true'));
    const nodes = [{ target: ['#half'] }, { target: ['#clear'] }, { target: ['iframe', '#half'] }];
    const mixed = builderOf([
      { id: 'target-size', nodes },
      { id: 'color-contrast', nodes: [{ target: ['#half'] }] },
    ]);
    expect(await axeFinder(mixed.Builder)(here)).toEqual([
      'target-size: #clear, iframe #half',
      'color-contrast: #half',
    ]);
    const only = builderOf([{ id: 'target-size', nodes: [{ target: ['#half'] }] }]);
    expect(await axeFinder(only.Builder)(here)).toEqual([]);
  });
});
