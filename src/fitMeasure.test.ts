// @vitest-environment jsdom
/**
 * @file   src/fitMeasure.test.ts
 * @brief  What `measure` counts of a part (K168, v0.60.3): a box that scrolls by design, and a root
 *         whose layout squeezes its parts.
 *
 * Responsibility: - a part with a box inside that scrolls by design (`overflow` auto or scroll, its own
 *                   limit: Cases' opening card, a `max-height` in %) counts by its own box, not by the
 *                   content inside it; a box that clips (`hidden`, `clip`) still counts what it hides;
 *                 - a root laid out in a box it does not fill, whose parts a grid of `auto` beside `1fr`
 *                   squeezes over one another, counts at its natural height (its height turned off for
 *                   the measure, the style it was given put back); a root that is the box itself does not.
 *                 jsdom lays nothing out: the boxes and their sizes are stated.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { measure, spilledOver, type Fitting } from './fitMeasure.js';

function size(el: Element, name: 'scrollHeight' | 'clientHeight', value: number): void {
  Object.defineProperty(el, name, { configurable: true, get: () => value });
}

// A box 1000 px high holding a root with one part 200 px high; inside the part a card whose content is
// 500 px high in a box of 200, with the given overflow.
function cardIn(overflow: string): { root: HTMLElement; box: HTMLElement } {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  const card = document.createElement('div');
  card.style.overflowY = overflow;
  part.append(card);
  root.append(part);
  box.append(root);
  document.body.append(box);
  size(box, 'clientHeight', 1000);
  size(card, 'scrollHeight', 500);
  size(card, 'clientHeight', 200);
  part.getBoundingClientRect = () => new DOMRect(0, 0, 100, 200);
  return { root, box };
}

describe('a part that scrolls by design counts by its own box', () => {
  it.each(['auto', 'scroll'])('overflow %s: the content inside it is reached, not hidden', (o) => {
    const { root, box } = cardIn(o);
    expect(measure(root, box).used).toBe(200);
  });

  it.each(['hidden', 'clip'])('overflow %s: what it hides still counts', (o) => {
    const { root, box } = cardIn(o);
    expect(measure(root, box).used).toBe(500);
  });
});

// A box 200 px high: a part of 100 px with text, then an empty part that ends at the box's edge and is
// as high as `high` says while its style is as given.
function floored(high: (style: CSSStyleDeclaration) => number): Fitting {
  const box = document.createElement('div');
  box.innerHTML = '<div><p>words</p><span></span></div>';
  document.body.append(box);
  const root = box.firstElementChild as HTMLElement;
  const [words, floor] = [...root.children] as [HTMLElement, HTMLElement];
  size(box, 'clientHeight', 200);
  words.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  floor.getBoundingClientRect = () => new DOMRect(0, 100, 100, high(floor.style));
  root.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  return measure(root, box);
}

// BACKLOG 170: Mini Games' `.room-result-floor`, the least row its lists need.
describe('an empty part at the box’s edge', () => {
  // What the browser says the part's height is set to.
  const set = (height: string): void => {
    Object.defineProperty(HTMLElement.prototype, 'computedStyleMap', {
      configurable: true,
      value: () => ({ get: () => height }),
    });
  };
  afterEach(() => {
    delete (HTMLElement.prototype as { computedStyleMap?: unknown }).computedStyleMap;
  });
  const high = (style: CSSStyleDeclaration): number => (style.height === 'auto' ? 0 : 100);

  it('counts with its own height, which the measure leaves it', () => {
    set('100px');
    expect(floored(high).used).toBe(200);
  });

  it('of a height in % is measured without it, as the box\x27s own height', () => {
    set('100%');
    expect(floored(high).used).toBe(100);
  });

  it('is measured as before where the browser cannot say what the height is set to', () => {
    expect(floored(high).used).toBe(100);
  });

  it('that only a flex layout stretches counts as the nothing it holds', () => {
    expect(floored((style) => (style.getPropertyValue('flex') !== '' ? 0 : 100)).used).toBe(100);
  });
});

// A box 600 px high, a flex column: a stage that grows over a bar of 50 px. Grown, the stage takes the
// 550 px the bar leaves; without its growth it is 200 px, its least height.
function column(inside = ''): { root: HTMLElement; box: HTMLElement; stage: HTMLElement } {
  const box = document.createElement('div');
  box.style.display = 'flex';
  box.style.flexDirection = 'column';
  box.innerHTML = `<div style="flex-grow: 1">${inside}</div><nav></nav>`;
  document.body.append(box);
  const [stage, bar] = [...box.children] as [HTMLElement, HTMLElement];
  const tall = (): number => (stage.style.getPropertyValue('flex') === '' ? 550 : 200);
  size(box, 'clientHeight', 600);
  stage.getBoundingClientRect = () => new DOMRect(0, 0, 100, tall());
  bar.getBoundingClientRect = () => new DOMRect(0, tall(), 100, 50);
  return { root: box, box, stage };
}

describe('a part that grows into the room a column leaves counts without that growth', () => {
  it('above another part: the screen is its least height and the bar, not the whole box', () => {
    const { root, box, stage } = column();
    expect(measure(root, box).used).toBe(250);
    expect(stage.style.getPropertyValue('flex')).toBe('');
    expect(stage.style.getPropertyValue('height')).toBe('');
  });

  it('keeps it where it holds a box that scrolls by design: its content is reached there', () => {
    const { root, box } = column('<ul style="overflow-y: auto"></ul>');
    expect(measure(root, box).used).toBe(600);
  });

  it('leaves a drawing as it is, which has no layout style of this kind to turn off', () => {
    const { root, box } = column();
    const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    drawing.style.flexGrow = '1';
    drawing.getBoundingClientRect = () => new DOMRect(0, 0, 100, 0);
    box.prepend(drawing);
    expect(measure(root, box).used).toBe(250);
  });

  it('puts a scrolled box back where it was, though shorter content moved it', () => {
    const { root, box, stage } = column();
    let at = 40;
    Object.defineProperty(box, 'scrollTop', {
      configurable: true,
      get: () => (stage.style.getPropertyValue('flex') === '' ? at : 0),
      set: (value: number) => {
        at = value;
      },
    });
    const set = vi.spyOn(stage.style, 'removeProperty').mockImplementation((name) => {
      // The browser clamps a scroll position past shorter content.
      at = 0;
      set.mockRestore();
      return stage.style.removeProperty(name);
    });
    measure(root, box);
    expect(at).toBe(40);
  });

  it('is left alone outside a column', () => {
    const { root, box } = column();
    box.style.flexDirection = 'row';
    expect(measure(root, box).used).toBe(600);
  });
});

// A root laid out 100 px high (its parts squeezed) that is 300 px high at its natural height.
function squeezed(): { root: HTMLElement; box: HTMLElement } {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  root.append(part);
  box.append(root);
  document.body.append(box);
  size(box, 'clientHeight', 1000);
  part.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  root.getBoundingClientRect = () =>
    new DOMRect(0, 0, 100, root.style.getPropertyValue('height') === 'auto' ? 300 : 100);
  return { root, box };
}

describe('a root whose layout squeezes its parts counts at its natural height', () => {
  it('is 300 px, not the 100 px the squeezed parts reach', () => {
    const { root, box } = squeezed();
    expect(measure(root, box).used).toBe(300);
  });

  it('takes the own height of the root as the room where its content is taller (Bingo §28)', () => {
    const { root, box } = squeezed();
    expect(measure(root, box).room).toBe(100);
  });

  it('keeps the room of the box for a root that is as high as its content', () => {
    const { root, box } = squeezed();
    root.getBoundingClientRect = () => new DOMRect(0, 0, 100, 300);
    expect(measure(root, box).room).toBe(1000);
  });

  it('puts back the style the root was given', () => {
    const { root, box } = squeezed();
    root.style.setProperty('height', '100%', 'important');
    root.style.setProperty('flex', '1');
    const flex = root.style.getPropertyValue('flex');
    measure(root, box);
    expect(root.style.getPropertyValue('height')).toBe('100%');
    expect(root.style.getPropertyPriority('height')).toBe('important');
    expect(root.style.getPropertyValue('flex')).toBe(flex);
    expect(root.style.getPropertyValue('align-self')).toBe('');
  });

  it('is not asked of a root that is the box itself', () => {
    const { root } = squeezed();
    expect(measure(root, root).used).toBe(100);
  });
});

// A root that is its own box, laid out 0 px high while 463 px of content stand in it: Mini Games' scene
// object in a grid row of 0 px, 1280x720 at a 32 px root font. Its one part is squeezed to 0 px as well.
function collapsedRoot(laidOut: boolean): HTMLElement {
  const root = document.createElement('div');
  const part = document.createElement('div');
  root.append(part);
  document.body.append(root);
  size(root, 'clientHeight', 0);
  size(root, 'scrollHeight', 463);
  root.getClientRects = () =>
    laidOut ? ([new DOMRect()] as unknown as DOMRectList) : ([] as never);
  root.getBoundingClientRect = () => new DOMRect(0, 165, 300, 0);
  part.getBoundingClientRect = () => new DOMRect(0, 165, 300, 0);
  return root;
}

describe('a box with no height around content does not fit', () => {
  it('counts the content it holds and takes no room, so no scale fits it', () => {
    const root = collapsedRoot(true);
    const found = measure(root, root);
    expect(found.collapsed).toBe(true);
    expect(found.used).toBe(463);
    expect(found.room).toBe(0);
  });

  it('is no such box where nothing is laid out (display: none)', () => {
    const root = collapsedRoot(false);
    expect(measure(root, root).collapsed).toBeUndefined();
  });

  it('is no such box where the content is only a pixel (rounding)', () => {
    const root = collapsedRoot(true);
    size(root, 'scrollHeight', 1);
    expect(measure(root, root).collapsed).toBeUndefined();
  });
});

// A root 100 px wide in a box 160 px wide, whose one part's content is `content` px wide (v0.63.0,
// BACKLOG 159: Bingo's standings column).
function narrowRoot(
  content: number,
  overflow = 'visible',
  partWide = 100,
  marked = false,
): Fitting {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  root.append(part);
  box.append(root);
  document.body.append(box);
  part.style.overflowX = overflow;
  if (marked) part.dataset['skFitFixed'] = '';
  size(box, 'clientHeight', 400);
  Object.defineProperty(box, 'clientWidth', { value: 160 });
  Object.defineProperty(part, 'clientWidth', { value: partWide });
  Object.defineProperty(part, 'scrollWidth', { value: content });
  root.getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
  part.getBoundingClientRect = () => new DOMRect(0, 0, partWide, 50);
  const fitting = measure(root, box);
  box.remove();
  return fitting;
}

describe('content past the edge of a root narrower than its box', () => {
  it('has the root’s width for its room, not the box’s', () => {
    expect(narrowRoot(130)).toMatchObject({ used: 130, room: 101 });
  });

  it('is not one for content that ends at the root’s edge, nor for a part that scrolls', () => {
    expect(narrowRoot(100).used / narrowRoot(100).room).toBeLessThan(1);
    expect(narrowRoot(130, 'auto').used / narrowRoot(130, 'auto').room).toBeLessThan(1);
  });

  it('counts a marked part by its own box too: the mark says it must fit', () => {
    expect(narrowRoot(130, 'visible', 130, true)).toMatchObject({ used: 130, room: 101 });
  });

  it('is not one for a part that is wider by its own box, a deliberate bleed', () => {
    const bleed = narrowRoot(130, 'visible', 130);
    expect(bleed.used / bleed.room).toBeLessThan(1);
  });

  it('is not one for a part with paint containment, whose overflow is never seen (v0.64.2)', () => {
    const real = window.getComputedStyle.bind(window);
    const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = real(el, pseudo);
      // The part is the root's child, three levels under the body.
      if (el.parentElement?.parentElement?.parentElement === document.body) {
        Object.defineProperty(style, 'contain', {
          value: 'layout paint style',
          configurable: true,
        });
      }
      return style;
    });
    try {
      expect(narrowRoot(130, 'visible', 100, true).used / 101).toBeLessThan(1);
      expect(narrowRoot(130).used / 101).toBeLessThan(1);
    } finally {
      spy.mockRestore();
    }
    // Without it the same part reaches past the root.
    expect(narrowRoot(130, 'visible', 100, true)).toMatchObject({ used: 130 });
  });
});

describe('the axis that decides', () => {
  it('is the height where it does not fit, though a wider width uses more of its own room', () => {
    const root = document.createElement('div');
    const box = document.createElement('div');
    root.innerHTML = '<div></div>';
    box.append(root);
    document.body.append(box);
    size(box, 'clientHeight', 400);
    Object.defineProperty(box, 'clientWidth', { value: 1282 });
    const part = root.firstElementChild as HTMLElement;
    // Half a pixel short of the box's height, a pixel past its width: only the width still fits.
    part.getBoundingClientRect = () => new DOMRect(0, 0, 1283, 399.5);
    expect(measure(root, box)).toEqual({ used: 399.5, room: 400 });
    // With the height a pixel under its box, the width is the tighter one and still fits.
    part.getBoundingClientRect = () => new DOMRect(0, 0, 1283, 398);
    expect(measure(root, box)).toEqual({ used: 1283, room: 1283, wide: true });
    box.remove();
  });
});

// Since v0.64.0 the docked screen's content box scrolls and is what a screen in it is fitted to.
describe('a box that scrolls and is fitted to', () => {
  function scrolling(): { root: HTMLElement; box: HTMLElement } {
    const box = document.createElement('div');
    box.style.overflowY = 'auto';
    box.innerHTML = '<div><p>words</p></div>';
    document.body.append(box);
    const root = box.firstElementChild as HTMLElement;
    return { root, box };
  }

  it('has its "More below" strip as room too: it goes once the content fits', () => {
    const { root, box } = scrolling();
    box.style.setProperty('--sk-scroll-fade-height', '22px');
    size(box, 'clientHeight', 178);
    expect(measure(root, box).room).toBe(178);
    box.dataset['skScrolls'] = 'true';
    expect(measure(root, box).room).toBe(200);
  });

  it('counts what grows in it, though it scrolls; a part that scrolls holds its own', () => {
    const { root, box } = scrolling();
    size(box, 'clientHeight', 200);
    size(box, 'scrollHeight', 260);
    expect(spilledOver(root, box)).toBe(59);
    root.style.overflowY = 'auto';
    size(root, 'clientHeight', 100);
    size(root, 'scrollHeight', 900);
    expect(spilledOver(root, box)).toBe(59);
  });
});

describe('what a part holds is read once, not at every measure (v0.64.2)', () => {
  it('reads the style of what is in a part once, not at every measure, until the part changes', () => {
    const { root, box, stage } = column('<ul></ul>');
    const reads = vi.spyOn(window, 'getComputedStyle');
    measure(root, box);
    const first = reads.mock.calls.length;
    measure(root, box);
    const second = reads.mock.calls.length - first;
    expect(second).toBeLessThan(first);
    // A box that scrolls by design is added: the next measure sees it (a mutation renews the answer).
    stage.querySelector('ul')?.setAttribute('class', 'now');
    stage.querySelector('ul')?.style.setProperty('overflow-y', 'auto');
    stage.append(document.createElement('ol'));
    stage.lastElementChild?.setAttribute('style', 'overflow-y: auto');
    expect(measure(root, box).used).toBe(600);
    reads.mockRestore();
  });
});
