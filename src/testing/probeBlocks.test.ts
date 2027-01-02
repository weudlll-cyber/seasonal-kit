// @vitest-environment jsdom
/**
 * @file   src/testing/probeBlocks.test.ts
 * @brief  The probe's `shortBlocks`: a base block under its minimum space is a finding (K263).
 *
 * Responsibility: a block as high and wide as its minimum passes; one under it is named with the box it
 *                 got and the least; a hidden block is not judged; a name with no minimum is a finding;
 *                 a banner narrower than its row and a layer smaller than its place are named, one that
 *                 fills them is not; the table holds every block the kit draws.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (K263).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { BLOCKS } from './probeBlocks.js';
import { runProbe } from './probe.js';

// `data-box="left top width height"` is an element's layout.
const boxOf = (el: Element): DOMRect => {
  const [x = 0, y = 0, w = 0, h = 0] = (el.getAttribute('data-box') ?? '')
    .split(' ')
    .filter(Boolean)
    .map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    return boxOf(this);
  };
  Element.prototype.checkVisibility = function visible(this: Element) {
    return this.getAttribute('data-hidden') === null;
  };
  for (const [name, value] of [
    ['clientWidth', 1000],
    ['clientHeight', 800],
  ] as const) {
    Object.defineProperty(document.documentElement, name, { configurable: true, value });
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

const found = (html: string): readonly string[] => {
  document.body.innerHTML = html;
  return runProbe(44).shortBlocks;
};

describe('shortBlocks', () => {
  it('passes a block that has its minimum space', () => {
    expect(found('<div data-sk-block="action-button" data-box="0 0 90 44"></div>')).toEqual([]);
    expect(found('<p data-sk-block="action-message" data-box="0 0 200 19"></p>')).toEqual([]);
  });

  it('names a block under its least height or width, with the box it got', () => {
    const [one] = found('<div data-sk-block="action-button" data-box="0 0 90 30"></div>');
    expect(one).toContain('action-button 90x30, least 44x44');
    expect(found('<div data-sk-block="help-button" data-box="0 0 30 44"></div>')).toHaveLength(1);
  });

  it('does not judge a hidden block, and names a block with no minimum', () => {
    expect(found('<div data-sk-block="banner" data-hidden data-box="0 0 5 5"></div>')).toEqual([]);
    expect(found('<div data-sk-block="mystery" data-box="0 0 90 44"></div>')[0]).toContain(
      'mystery: a block with no minimum space in the kit',
    );
  });

  it('names a banner narrower than its row and one that fills it passes', () => {
    const row = (width: number): string =>
      `<section data-box="0 0 600 100"><div data-sk-block="banner" data-box="0 0 ${String(width)} 44"></div></section>`;
    document.body.innerHTML = row(300);
    const section = document.querySelector('section') as HTMLElement;
    Object.defineProperty(section, 'clientWidth', { configurable: true, value: 600 });
    expect(runProbe(44).shortBlocks[0]).toContain(
      'banner 300x44, least 0x44 (the row is 600 wide)',
    );
    document.body.innerHTML = row(600);
    Object.defineProperty(document.querySelector('section'), 'clientWidth', {
      configurable: true,
      value: 600,
    });
    expect(runProbe(44).shortBlocks).toEqual([]);
  });

  it('names a layer smaller than the play area it covers', () => {
    const layer = (width: number): string =>
      `<div class="sk-docked-main" data-box="0 0 600 400"></div>` +
      `<div data-sk-block="help-panel" data-box="0 0 ${String(width)} 400"></div>`;
    expect(found(layer(500))[0]).toContain('(the place is 600x400)');
    expect(found(layer(600))).toEqual([]);
  });

  it('judges a layer with no docked screen against the window', () => {
    expect(found('<div data-sk-block="help-panel" data-box="0 0 500 800"></div>')[0]).toContain(
      '(the place is 1000x800)',
    );
  });
});

describe('shortBlocks: a panel', () => {
  const panel = (box: string, head: boolean): string =>
    `<section data-sk-block="panel" data-box="${box}">${head ? '<header class="sk-panel-head"></header>' : ''}</section>`;

  it('names a panel under a head line and three lines of body, with the box it got (K322)', () => {
    expect(found(panel('0 0 300 120', true))).toEqual([]);
    expect(found(panel('0 0 300 60', true))[0]).toContain('panel 300x60, least 0x77');
  });

  // Bingo's finding on v0.70.0: an untitled panel is 66 px, and the check asked 77, the head line it does not draw.
  it('asks a panel that draws no head only for its three lines of body (K370, BACKLOG 374)', () => {
    expect(found(panel('0 0 300 66', false))).toEqual([]);
    expect(found(panel('0 0 300 40', false))[0]).toContain('panel 300x40, least 0x58');
    // The same box with a head is short.
    expect(found(panel('0 0 300 66', true))[0]).toContain('panel 300x66, least 0x77');
  });
});

describe('shortBlocks: a ranking and a podium', () => {
  const list = (name: string, height: number): string =>
    `<ol data-sk-block="${name}" data-box="0 0 300 ${String(height)}"></ol>`;

  // Bingo's compact recap sets a fit-driven row height: 31 px. The dense pitch is 24 px (K117), so that is allowed (K374).
  it.each(['ranking', 'podium'])(
    'lets a %s row go to a fitted screen pitch, never below the 24 px target floor (K374)',
    (name) => {
      expect(found(list(name, 36))).toEqual([]);
      expect(found(list(name, 31))).toEqual([]);
      expect(found(list(name, 24))).toEqual([]);
      expect(found(list(name, 20))[0]).toContain(`${name} 300x20, least 0x24`);
    },
  );
});

describe('blockLeast', () => {
  it('holds the minimum of every block the kit draws, and only blocks it draws', () => {
    const dir = resolve('src/react') + sep;
    const drawn = new Set<string>();
    for (const file of readdirSync(dir).filter(
      (f) => f.endsWith('.tsx') && !f.includes('.test.'),
    )) {
      for (const hit of readFileSync(dir + file, 'utf8').matchAll(/data-sk-block="([a-z-]+)"/g)) {
        drawn.add(hit[1] ?? '');
      }
    }
    expect(drawn.size).toBeGreaterThan(0);
    for (const name of drawn) expect(BLOCKS.blockLeast(name), name).not.toBeNull();
    expect(BLOCKS.blockLeast('nothing')).toBeNull();
  });
});
