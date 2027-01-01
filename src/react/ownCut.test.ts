// @vitest-environment jsdom
/**
 * @file   src/react/ownCut.test.ts
 * @brief  Whole rows above a held own row, and the scrollbar's width for the foot shadow (K365).
 *
 * Responsibility: with the geometry of a box and its rows given by hand (jsdom lays nothing out), `markOwnHeld` marks as cut
 *                 (`data-sk-own-cut`) the rows before a row held at the foot that lie under the band above it or cross its
 *                 top, stops at the first row that is whole above the band, and marks none where the row is held at the
 *                 head, at its own place or no more held; it takes the marks off when the row is released and with the watch.
 *                 It gives the box `--sk-scrollbar`, the width the box's scrollbar takes (the foot shadow stops there), and
 *                 takes it off with the watch.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (K365).
 */
import { describe, expect, it } from 'vitest';

import { markOwnHeld, watchOwnHeld } from './ownHeld.js';

const rect = (top: number, height: number): DOMRect =>
  ({ top, bottom: top + height, height, left: 0, right: 100, width: 100 }) as DOMRect;

function setNumber(el: HTMLElement, name: string, value: number): void {
  Object.defineProperty(el, name, { value, configurable: true });
}

// A box 200 high at y 0 with 400 of content, scrolled to `scrollTop`, and the own row after four rows that are each 20 high
// and end at 137, 157, 177 (the row's own top in its own place) and 120: the band above the row is 22.
function build(
  scrollTop: number,
  rowTop: number,
): { box: HTMLElement; row: HTMLElement; before: HTMLElement[] } {
  const box = document.createElement('div');
  box.className = 'sk-scroll-box';
  box.style.overflowY = 'auto';
  box.style.setProperty('--sk-own-gap', '3px');
  const tops = [97, 117, 137, 157];
  const before = tops.map((top) => {
    const el = document.createElement('p');
    el.getBoundingClientRect = () => rect(top, 20);
    return el;
  });
  const row = document.createElement('p');
  row.setAttribute('data-sk-own', '');
  row.style.setProperty('--sk-own-gap', '3px');
  row.style.setProperty('--sk-own-band', '22px');
  row.getBoundingClientRect = () => rect(rowTop, 20);
  box.append(...before, row);
  document.body.append(box);
  box.getBoundingClientRect = () => rect(0, 200);
  setNumber(box, 'offsetHeight', 200);
  setNumber(box, 'clientHeight', 200);
  setNumber(box, 'clientTop', 0);
  setNumber(box, 'scrollHeight', 400);
  setNumber(box, 'scrollTop', scrollTop);
  return { box, row, before };
}

const cut = (els: HTMLElement[]): boolean[] => els.map((el) => el.hasAttribute('data-sk-own-cut'));

describe('markOwnHeld draws out the rows above a row held at the foot that are not whole', () => {
  it('marks the rows under the band and the one that crosses its top, and stops at the first whole row', () => {
    const { box, before } = build(0, 177);
    markOwnHeld(box);
    // The line is 177 - 22 = 155: the rows ending at 177 and 157 are cut, the one ending at 137 is whole, and so is the first.
    expect(cut(before)).toEqual([false, false, true, true]);
  });

  it('marks none where the row is held at the head, and none where it stands at its own place', () => {
    const top = build(50, 3);
    markOwnHeld(top.box);
    expect(cut(top.before)).toEqual([false, false, false, false]);
    const own = build(50, 90);
    markOwnHeld(own.box);
    expect(cut(own.before)).toEqual([false, false, false, false]);
  });

  it('takes the marks off when the row is released, and lets a row that is whole again show', () => {
    const { box, row, before } = build(0, 177);
    markOwnHeld(box);
    expect(cut(before)).toEqual([false, false, true, true]);
    row.getBoundingClientRect = () => rect(90, 20);
    markOwnHeld(box);
    expect(cut(before)).toEqual([false, false, false, false]);
  });

  it('skips a row that has no size and goes on to the rows before it', () => {
    const { box, before } = build(0, 177);
    (before[3] as HTMLElement).getBoundingClientRect = () => rect(157, 0);
    markOwnHeld(box);
    expect(cut(before)).toEqual([false, false, true, false]);
  });

  it('reads no band as 0: only a row that crosses the row’s top is cut', () => {
    const { box, row, before } = build(0, 177);
    row.style.removeProperty('--sk-own-band');
    markOwnHeld(box);
    // Line 177: the row ending at 177 is not over it, the one ending at 157 is above it.
    expect(cut(before)).toEqual([false, false, false, false]);
  });

  it('leaves a row of a nested box to that box, and takes all marks off with the watch', () => {
    const { box, row, before } = build(0, 177);
    const inner = document.createElement('div');
    inner.className = 'sk-scroll-box';
    const other = document.createElement('p');
    other.setAttribute('data-sk-own-cut', '');
    inner.append(other);
    box.append(inner);
    const stop = watchOwnHeld(box);
    expect(cut(before)).toEqual([false, false, true, true]);
    expect(other.hasAttribute('data-sk-own-cut'), 'a nested box’s mark is its own').toBe(true);
    stop();
    expect(cut(before)).toEqual([false, false, false, false]);
    expect(row.hasAttribute('data-sk-own-held')).toBe(false);
  });
});

describe('markOwnHeld gives the box the width of its scrollbar', () => {
  it('sets `--sk-scrollbar` to what the box lacks between its full and its client width, and 0 where it has none', () => {
    const { box } = build(0, 90);
    setNumber(box, 'offsetWidth', 120);
    setNumber(box, 'clientWidth', 110);
    markOwnHeld(box);
    expect(box.style.getPropertyValue('--sk-scrollbar')).toBe('10px');
    setNumber(box, 'clientWidth', 120);
    markOwnHeld(box);
    expect(box.style.getPropertyValue('--sk-scrollbar')).toBe('0px');
  });

  it('does not count the box’s border, and takes the property off with the watch', () => {
    const { box } = build(0, 90);
    setNumber(box, 'offsetWidth', 120);
    setNumber(box, 'clientWidth', 108);
    setNumber(box, 'clientLeft', 1);
    const stop = watchOwnHeld(box);
    expect(box.style.getPropertyValue('--sk-scrollbar'), '120 less 108 less two borders').toBe(
      '10px',
    );
    stop();
    expect(box.style.getPropertyValue('--sk-scrollbar')).toBe('');
  });
});
