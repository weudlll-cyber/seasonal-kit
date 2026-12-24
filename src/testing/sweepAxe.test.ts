// @vitest-environment jsdom
/**
 * @file   src/testing/sweepAxe.test.ts
 * @brief  The sweep's axe runs the kit's rules and leaves out one finding: a target under the open
 *         chat sheet.
 *
 * Responsibility: `axeFinder` runs the WCAG tags and landmark rules and names rule and targets;
 *                 a `target-size` finding loses the controls the open phone sheet is painted over
 *                 in part, and no others, and goes where none is left; every other rule stays; a
 *                 `color-contrast` finding on an element that was moving during the run (an
 *                 animation or a transition began on it or around it) is looked at again once the
 *                 screen is still, and only the second run's findings are reported, while a
 *                 finding of another rule, or on an element that did not move, runs axe once.
 *                 On real layout: showcase/dock-sheet.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         the first test moved from ./sweep.test.ts (v0.43.0).
 */
import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { axeFinder, dimmedBySign, underOpenSheet } from './sweepAxe.js';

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
    expect(await axeFinder(Builder)(here)).toEqual(['label: input, #a b']);
    expect(told.excluded).toEqual([]);
    await axeFinder(Builder, { exclude: ['iframe.chat', '#ad'] })(here);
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

// A builder whose answers come one run after another; `during` happens inside a run.
function runs(answers: { id: string; nodes: { target: unknown[] }[] }[][], during: () => void) {
  let count = 0;
  class Builder {
    options(): this {
      return this;
    }
    exclude(): this {
      return this;
    }
    analyze() {
      during();
      return Promise.resolve({
        violations: answers[Math.min(count++, answers.length - 1)] ?? [],
      });
    }
  }
  return { Builder, runs: () => count };
}
const fade =
  (target: string, type = 'animationstart'): (() => void) =>
  () => {
    document.querySelector(target)?.dispatchEvent(new Event(type, { bubbles: true }));
  };
const contrast = (target: string) => [{ id: 'color-contrast', nodes: [{ target: [target] }] }];

describe('a contrast finding on an element that was moving during the run (v0.47.0)', () => {
  it('looks again once the screen is still, and reports only the second run', async () => {
    document.body.innerHTML = '<div id="card"><p id="fade">a card fading in</p></div>';
    const two = runs(
      [contrast('#fade'), [{ id: 'label', nodes: [{ target: ['input'] }] }]],
      fade('#fade'),
    );
    expect(await axeFinder(two.Builder)(here)).toEqual(['label: input']);
    expect(two.runs()).toBe(2);
    // Nothing is left of the first run's finding when the second finds none.
    document.body.innerHTML = '<div id="card"><p id="fade">fading</p></div>';
    const clean = runs([contrast('#fade'), []], fade('#fade', 'transitionrun'));
    expect(await axeFinder(clean.Builder)(here)).toEqual([]);
  });

  it('counts motion on an element around the finding, and one begun in the run only', async () => {
    document.body.innerHTML = '<div id="card"><p id="fade">fading</p></div>';
    const around = runs([contrast('#fade'), []], fade('#card'));
    expect(await axeFinder(around.Builder)(here)).toEqual([]);
    expect(around.runs()).toBe(2);
    // The listeners are gone after the run: motion between two looks is no motion of the next.
    document.querySelector('#card')?.dispatchEvent(new Event('animationstart', { bubbles: true }));
    const still = runs([contrast('#fade')], () => undefined);
    expect(await axeFinder(still.Builder)(here)).toEqual(['color-contrast: #fade']);
    expect(still.runs()).toBe(1);
  });

  it('runs axe once for a contrast finding that did not move, or a finding of another rule', async () => {
    document.body.innerHTML = '<p id="still">text</p><p id="fade">fading</p>';
    const other = runs([contrast('#still')], fade('#fade'));
    expect(await axeFinder(other.Builder)(here)).toEqual(['color-contrast: #still']);
    expect(other.runs()).toBe(1);
    const label = runs([[{ id: 'label', nodes: [{ target: ['#fade'] }] }]], fade('#fade'));
    expect(await axeFinder(label.Builder)(here)).toEqual(['label: #fade']);
    expect(label.runs()).toBe(1);
  });

  it('knows a running animation by its target, where the browser can list them', async () => {
    document.body.innerHTML = '<div id="card"><p id="fade">fading</p></div>';
    const card = document.querySelector('#card');
    document.getAnimations = () => [{ effect: { target: card } } as unknown as Animation];
    try {
      const run = runs([contrast('#fade'), []], () => undefined);
      expect(await axeFinder(run.Builder)(here)).toEqual([]);
      expect(run.runs()).toBe(2);
    } finally {
      Reflect.deleteProperty(document, 'getAnimations');
    }
  });
});

describe('an animation a scroll drives is no motion of the screen (v0.67.4)', () => {
  it('does not excuse a contrast finding on the element it runs on', async () => {
    document.body.innerHTML = '<div id="card"><p id="fade">fading</p></div>';
    const card = document.querySelector('#card');
    document.getAnimations = () => [
      { effect: { target: card }, timeline: { source: document.body } } as unknown as Animation,
    ];
    try {
      const run = runs([contrast('#fade')], () => undefined);
      // One run, not two: nothing was moving, so the finding is the screen's.
      expect(await axeFinder(run.Builder)(here)).toEqual(['color-contrast: #fade']);
      expect(run.runs()).toBe(1);
    } finally {
      Reflect.deleteProperty(document, 'getAnimations');
    }
  });
});

describe("a contrast finding on text the sign's fade has dimmed (v0.67.4)", () => {
  // jsdom has no animations: the page says what it computes for each element.
  function computes(styles: Record<string, { animationName: string; opacity: string }>): void {
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
      (el) => (styles[el.id] ?? { animationName: 'none', opacity: '1' }) as CSSStyleDeclaration,
    );
  }
  afterEach(() => vi.restoreAllMocks());

  it('is left out, as only half of a row the strip covers is read, and axe runs once', async () => {
    document.body.innerHTML =
      '<p id="dim">under the words</p><p id="whole">in</p><p id="other">x</p>';
    computes({
      dim: { animationName: 'sk-sign-enter', opacity: '0.3' },
      whole: { animationName: 'sk-sign-enter', opacity: '1' },
      other: { animationName: 'pulse', opacity: '0.3' },
    });
    const found = ['#dim', '#whole', '#other'].map((target) => ({ target: [target] }));
    const run = runs([[{ id: 'color-contrast', nodes: found }], []], () => undefined);
    // Only the one in the fade goes: whole in, its contrast is real; another animation is none of the kit's.
    expect(await axeFinder(run.Builder)(here)).toEqual(['color-contrast: #whole, #other']);
    expect(run.runs()).toBe(1);
  });

  it('finds no element that is not there', () => {
    document.body.innerHTML = '';
    expect(dimmedBySign(['#gone'])).toEqual([]);
  });
});
