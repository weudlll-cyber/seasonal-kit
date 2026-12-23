// @vitest-environment jsdom
/**
 * @file   src/contentBelow.test.ts
 * @brief  Tests of ./contentBelow: what counts as content under a box's visible bottom edge (v0.67.2, K227).
 *
 * Responsibility: jsdom has no layout, so each element's rectangle is set by hand: a box 100 px high at the top
 *                 of the page, its rows below. Padding, a margin and an empty band are no content; a cut row,
 *                 an image, a rule and a control are.
 * Source:         new in the kit (v0.67.2).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { contentBelow } from './contentBelow.js';

const rect = (top: number, bottom: number): DOMRect =>
  ({
    top,
    bottom,
    left: 0,
    right: 100,
    width: bottom > top ? 100 : 0,
    height: bottom - top,
  }) as DOMRect;

function put(el: HTMLElement, top: number, bottom: number): HTMLElement {
  el.getBoundingClientRect = () => rect(top, bottom);
  return el;
}

// A box 0 to 100 with the given children as [tag, top, bottom, text].
function box(kids: [string, number, number, string?][], height = 100): HTMLElement {
  const root = put(document.createElement('div'), 0, height);
  Object.defineProperty(root, 'clientHeight', { value: height });
  for (const [tag, top, bottom, text] of kids) {
    const kid = put(document.createElement(tag), top, bottom);
    if (text !== undefined) kid.textContent = text;
    root.append(kid);
  }
  document.body.append(root);
  return root;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('contentBelow', () => {
  it('has nothing to ask a box with no layout, so the scroll test stands', () => {
    const plain = document.createElement('div');
    document.body.append(plain);
    expect(contentBelow(plain)).toBe(true);
  });

  it('counts a row the edge cuts', () => {
    expect(contentBelow(box([['p', 80, 124, 'last']]))).toBe(true);
  });

  it('counts a row that lies wholly below', () => {
    expect(contentBelow(box([['p', 100, 124, 'next']]))).toBe(true);
  });

  it('does not count an empty band or a row of blanks', () => {
    expect(
      contentBelow(
        box([
          ['p', 76, 100, 'last'],
          ['div', 100, 110],
          ['p', 110, 120, '  '],
        ]),
      ),
    ).toBe(false);
  });

  it('counts rows that run out of a container ending above the edge (a flex child with min-height 0)', () => {
    const root = box([['div', 0, 90]]);
    const part = root.children[0] as HTMLElement;
    Object.defineProperty(part, 'clientHeight', { value: 90 });
    Object.defineProperty(part, 'scrollHeight', { value: 400 });
    part.append(put(document.createElement('p'), 300, 330));
    (part.lastChild as HTMLElement).textContent = 'a row far below';
    expect(contentBelow(root)).toBe(true);
  });

  it('ignores a zero-height element and one that is not drawn', () => {
    const root = box([['p', 76, 100, 'last']]);
    root.append(put(document.createElement('hr'), 110, 110));
    const hidden = document.createElement('p');
    hidden.textContent = 'hidden';
    root.append(hidden);
    expect(contentBelow(root)).toBe(false);
  });
});

describe('contentBelow, what is content', () => {
  it('counts an image, a control and a rule that draws a border or a ground', () => {
    expect(contentBelow(box([['img', 100, 140]]))).toBe(true);
    expect(contentBelow(box([['input', 100, 140]]))).toBe(true);
    const bar = box([['div', 100, 110]]);
    (bar.firstElementChild as HTMLElement).style.backgroundColor = 'rgb(10, 20, 30)';
    expect(contentBelow(bar)).toBe(true);
    const rule = box([['div', 100, 103]]);
    (rule.firstElementChild as HTMLElement).style.borderTop = '1px solid rgb(10, 20, 30)';
    expect(contentBelow(rule)).toBe(true);
    const lit = box([['div', 100, 103]]);
    (lit.firstElementChild as HTMLElement).style.boxShadow = '0 0 2px rgb(0, 0, 0)';
    expect(contentBelow(lit)).toBe(true);
  });
});

describe('contentBelow, what draws', () => {
  it.each([
    'img',
    'svg',
    'canvas',
    'video',
    'iframe',
    'input',
    'textarea',
    'select',
    'progress',
    'meter',
  ])('counts a %s below the edge, which has no text of its own', (tag) => {
    expect(contentBelow(box([[tag, 100, 140]]))).toBe(true);
  });

  it.each(['Top', 'Right', 'Bottom', 'Left'])(
    'counts a border on the %s side, and not a clear or absent one',
    (side) => {
      const line = box([['div', 100, 103]]);
      const el = line.firstElementChild as HTMLElement;
      el.style.setProperty(`border-${side.toLowerCase()}`, '1px solid rgb(10, 20, 30)');
      expect(contentBelow(line)).toBe(true);
      el.style.setProperty(`border-${side.toLowerCase()}-color`, 'transparent');
      expect(contentBelow(line)).toBe(false);
      el.style.setProperty(`border-${side.toLowerCase()}`, '1px none rgb(10, 20, 30)');
      expect(contentBelow(line)).toBe(false);
    },
  );
});

describe('contentBelow, containers and the page', () => {
  it('judges a container by what it holds, not by its own padding or ground', () => {
    const root = box([['section', 60, 130]]);
    const card = root.firstElementChild as HTMLElement;
    card.style.backgroundColor = 'rgb(10, 20, 30)';
    const row = put(document.createElement('p'), 60, 100);
    row.textContent = 'inside';
    card.append(row);
    expect(contentBelow(root)).toBe(false);
    const next = put(document.createElement('p'), 100, 124);
    next.textContent = 'more';
    card.append(next);
    expect(contentBelow(root)).toBe(true);
  });

  it('looks through display: contents', () => {
    const root = box([['div', 0, 0]]);
    const wrap = root.firstElementChild as HTMLElement;
    wrap.style.display = 'contents';
    const row = put(document.createElement('p'), 100, 124);
    row.textContent = 'inside';
    wrap.append(row);
    expect(contentBelow(root)).toBe(true);
  });

  it('asks the window for the page itself', () => {
    const root = document.documentElement;
    root.getBoundingClientRect = () => rect(0, 400);
    Object.defineProperty(root, 'clientHeight', { value: 100, configurable: true });
    const row = put(document.createElement('p'), 100, 124);
    row.textContent = 'low';
    document.body.append(row);
    document.body.getBoundingClientRect = () => rect(0, 124);
    expect(contentBelow(root)).toBe(true);
  });
});
