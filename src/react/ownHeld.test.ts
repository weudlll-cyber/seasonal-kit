// @vitest-environment jsdom
/**
 * @file   src/react/ownHeld.test.ts
 * @brief  The mark on the own row while it is held at an edge of its box (v0.68.0, K292, KF-18).
 *
 * Responsibility: with the geometry of a box and its rows given by hand (jsdom lays nothing out), `markOwnHeld` marks a row
 *                 stuck at the top (scrolled, its rectangle at the box's top plus the gap) and one stuck at the foot (content
 *                 below, its rectangle at the box's foot minus the gap), and leaves a row at its own place, a box that
 *                 does not scroll and a row of a nested box alone; `watchOwnHeld` marks on a scroll, takes the marks off
 *                 when the last watcher goes and counts two watchers of one box as one. A held row gets its corner
 *                 (`--sk-own-corner`, K303), read from its four computed roundings, and loses it when it is released.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { markOwnHeld, watchOwnHeld } from './ownHeld.js';

const rect = (top: number, height: number): DOMRect =>
  ({ top, bottom: top + height, height, left: 0, right: 100, width: 100 }) as DOMRect;

function setNumber(el: HTMLElement, name: string, value: number): void {
  Object.defineProperty(el, name, { value, configurable: true });
}

// A box 200 high at y 0 with a gap of 3 px, scrolled to `scrollTop` of 400 high content; one own row at `rowTop`.
function build(scrollTop: number, rowTop: number): { box: HTMLElement; row: HTMLElement } {
  const box = document.createElement('div');
  box.className = 'sk-scroll-box';
  box.style.overflowY = 'auto';
  box.style.setProperty('--sk-own-gap', '3px');
  const row = document.createElement('p');
  row.setAttribute('data-sk-own', '');
  row.style.setProperty('--sk-own-gap', '3px');
  box.append(row);
  document.body.append(box);
  box.getBoundingClientRect = () => rect(0, 200);
  setNumber(box, 'offsetHeight', 200);
  setNumber(box, 'clientHeight', 200);
  setNumber(box, 'clientTop', 0);
  setNumber(box, 'scrollHeight', 400);
  setNumber(box, 'scrollTop', scrollTop);
  row.getBoundingClientRect = () => rect(rowTop, 20);
  return { box, row };
}

const held = (row: HTMLElement): boolean => row.hasAttribute('data-sk-own-held');

describe('markOwnHeld', () => {
  it('marks a row stuck at the top: the box is scrolled and the row stands at the gap', () => {
    const { box, row } = build(50, 3);
    markOwnHeld(box);
    expect(held(row)).toBe(true);
    expect(row.getAttribute('data-sk-own-held'), 'and the mark says which edge').toBe('top');
  });

  it('marks a row stuck at the foot: content lies below and the row ends at the foot minus the gap', () => {
    const { box, row } = build(0, 177);
    markOwnHeld(box);
    expect(held(row)).toBe(true);
    expect(row.getAttribute('data-sk-own-held'), 'and the mark says which edge').toBe('foot');
  });

  it('leaves a row at its own place in the middle of the list alone, and takes a mark off it', () => {
    const { box, row } = build(50, 90);
    row.setAttribute('data-sk-own-held', '');
    markOwnHeld(box);
    expect(held(row)).toBe(false);
  });

  it('marks nothing where the box does not scroll', () => {
    const { box, row } = build(0, 0);
    setNumber(box, 'scrollHeight', 200);
    markOwnHeld(box);
    expect(held(row)).toBe(false);
  });

  it('leaves a row without a size alone and takes a row of a nested box for that box', () => {
    const { box, row } = build(50, 3);
    row.getBoundingClientRect = () => rect(3, 0);
    const inner = document.createElement('div');
    inner.className = 'sk-scroll-box';
    const nested = document.createElement('p');
    nested.setAttribute('data-sk-own', '');
    nested.getBoundingClientRect = () => rect(3, 20);
    inner.append(nested);
    box.append(inner);
    markOwnHeld(box);
    expect(held(row)).toBe(false);
    expect(held(nested)).toBe(false);
  });

  it('reads a box with no height as unscaled, and a gap that is no length as 0', () => {
    const { box, row } = build(50, 0);
    setNumber(box, 'offsetHeight', 0);
    row.style.setProperty('--sk-own-gap', 'wide');
    markOwnHeld(box);
    expect(held(row)).toBe(true);
  });
});

// A box the phone's every-row rule opens (`overflow: visible`, 400 high, never scrolls) inside a scroller 200 high at y 0
// (a game's own container, KF-26), scrolled to `scrollTop` of 400 high content; one own row at `rowTop`.
function buildOpened(
  scrollTop: number,
  rowTop: number,
): { outer: HTMLElement; box: HTMLElement; row: HTMLElement } {
  const outer = document.createElement('div');
  outer.style.overflowY = 'auto';
  const { box, row } = build(0, rowTop);
  box.style.overflowY = 'visible';
  setNumber(box, 'scrollHeight', 400);
  setNumber(box, 'clientHeight', 400);
  setNumber(box, 'offsetHeight', 400);
  box.getBoundingClientRect = () => rect(-scrollTop, 400);
  outer.append(box);
  document.body.append(outer);
  outer.getBoundingClientRect = () => rect(0, 200);
  setNumber(outer, 'clientHeight', 200);
  setNumber(outer, 'clientTop', 0);
  setNumber(outer, 'scrollHeight', 400);
  setNumber(outer, 'scrollTop', scrollTop);
  return { outer, box, row };
}

const numbers = (row: HTMLElement): string[] => [
  row.style.getPropertyValue('--sk-own-held-top'),
  row.style.getPropertyValue('--sk-own-held-foot'),
];

describe('markOwnHeld where the box does not scroll but a scroller around it does (KF-26)', () => {
  it('marks a row held at the foot of that scroller, and gives the row the held numbers the box cannot', () => {
    const { box, row } = buildOpened(0, 177);
    markOwnHeld(box);
    expect(row.getAttribute('data-sk-own-held')).toBe('foot');
    expect(numbers(row)).toEqual(['0', '1']);
  });

  it('marks a row held at the head of that scroller', () => {
    const { box, row } = buildOpened(50, 3);
    markOwnHeld(box);
    expect(row.getAttribute('data-sk-own-held')).toBe('top');
    expect(numbers(row)).toEqual(['1', '0']);
  });

  it('takes the mark and the numbers off a row at its own place', () => {
    const { box, row } = buildOpened(50, 3);
    markOwnHeld(box);
    row.getBoundingClientRect = () => rect(90, 20);
    markOwnHeld(box);
    expect(held(row)).toBe(false);
    expect(numbers(row)).toEqual(['', '']);
  });

  it('reads the page where no ancestor scrolls', () => {
    const { box, row } = build(0, 177);
    box.style.overflowY = 'visible';
    setNumber(document.documentElement, 'clientHeight', 200);
    setNumber(document.documentElement, 'scrollHeight', 400);
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    markOwnHeld(box);
    expect(row.getAttribute('data-sk-own-held')).toBe('foot');
    Object.defineProperty(window, 'scrollY', { value: 50, configurable: true });
    row.getBoundingClientRect = () => rect(3, 20);
    markOwnHeld(box);
    expect(row.getAttribute('data-sk-own-held')).toBe('top');
  });

  it('hears that scroller scroll, and no other, and clears the numbers when the watch ends', () => {
    const { outer, box, row } = buildOpened(0, 90);
    const stop = watchOwnHeld(box);
    expect(held(row)).toBe(false);
    row.getBoundingClientRect = () => rect(177, 20);
    const elsewhere = document.createElement('div');
    document.body.append(elsewhere);
    elsewhere.dispatchEvent(new Event('scroll'));
    expect(held(row), 'a scroll elsewhere says nothing').toBe(false);
    outer.dispatchEvent(new Event('scroll'));
    expect(row.getAttribute('data-sk-own-held')).toBe('foot');
    stop();
    expect(held(row)).toBe(false);
    expect(numbers(row)).toEqual(['', '']);
  });
});

const corner = (row: HTMLElement): string => row.style.getPropertyValue('--sk-own-corner');

// A held row (stuck at the top of a box 200 high) of `width` x `height`, whose four corners are rounded as `radii` says.
function heldRounded(
  radii: Partial<Record<'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight', string>>,
  size = { width: 100, height: 40 },
): { box: HTMLElement; row: HTMLElement } {
  const { box, row } = build(50, 3);
  setNumber(row, 'offsetWidth', size.width);
  setNumber(row, 'offsetHeight', size.height);
  row.style.borderTopLeftRadius = radii.topLeft ?? '0px';
  row.style.borderTopRightRadius = radii.topRight ?? '0px';
  row.style.borderBottomLeftRadius = radii.bottomLeft ?? '0px';
  row.style.borderBottomRightRadius = radii.bottomRight ?? '0px';
  return { box, row };
}

describe('markOwnHeld gives the held row its corner for the plate (K303, KF-27)', () => {
  it('sets the largest of the four roundings, in px, and takes it off a row that is not held', () => {
    const { box, row } = heldRounded({ topLeft: '10px', bottomRight: '16px' });
    markOwnHeld(box);
    expect(corner(row)).toBe('16px');
    row.getBoundingClientRect = () => rect(90, 20);
    markOwnHeld(box);
    expect(corner(row), 'a row at its own place has none').toBe('');
  });

  it('reads a percentage of the row’s own size, and the first part of an ellipse as its width', () => {
    const { box, row } = heldRounded({ topLeft: '25%', topRight: '8px 30%' });
    markOwnHeld(box);
    expect(corner(row), '25 % of 100 px is the largest, and half the 40 px height is 20').toBe(
      '20px',
    );
    const wide = heldRounded({ topRight: '8px 50%' }, { width: 100, height: 80 });
    markOwnHeld(wide.box);
    expect(corner(wide.row), 'the ellipse’s 50 % is of the height').toBe('40px');
  });

  it('is never more than half the row’s shorter side', () => {
    const { box, row } = heldRounded({ topLeft: '30px' });
    markOwnHeld(box);
    expect(corner(row)).toBe('20px');
  });

  it('is 0 for a square row, and is taken off with the watch', () => {
    const { box, row } = heldRounded({});
    const stop = watchOwnHeld(box);
    expect(corner(row)).toBe('0px');
    stop();
    expect(corner(row)).toBe('');
  });
});

describe('watchOwnHeld', () => {
  it('marks at the start and on a scroll, and takes the marks off with the last watcher', () => {
    const { box, row } = build(0, 90);
    const stop = watchOwnHeld(box);
    const again = watchOwnHeld(box);
    expect(held(row)).toBe(false);
    setNumber(box, 'scrollTop', 50);
    row.getBoundingClientRect = () => rect(3, 20);
    box.dispatchEvent(new Event('scroll'));
    expect(held(row)).toBe(true);
    stop();
    expect(held(row)).toBe(true);
    again();
    expect(held(row)).toBe(false);
    // A watcher that went is not heard any more.
    row.setAttribute('data-sk-own-held', '');
    box.dispatchEvent(new Event('scroll'));
    expect(held(row)).toBe(true);
  });
});
