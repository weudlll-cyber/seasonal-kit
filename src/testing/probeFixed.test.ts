// @vitest-environment jsdom
/**
 * @file   src/testing/probeFixed.test.ts
 * @brief  The probe's two additions of v0.60.3 (K168): fixed parts that overlap, and the wait for motion.
 *
 * Responsibility: - two fixed parts of a fitted root whose boxes overlap by more than 1 px on both axes are
 *                   a finding; parts that only touch, overlap by 1 px, one inside the other, out of the
 *                   flow (absolute, fixed, sticky) or with no box are not, and a root that is not fitted
 *                   is not looked at;
 *                 - `probe` waits until no animation or transition that ends is running (a list gliding to
 *                   new places), at once where nothing moves, and after 2 s measures anyway and says what
 *                   still moved in `moving`.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (Mini Games, round 15 and 16; Bingo §28).
 */
import type { Page } from '@playwright/test';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { probe, runProbe } from './probe.js';

// `data-box="left top width height"` is an element's layout; without it, a box with no size.
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    const [x = 0, y = 0, w = 0, h = 0] = (this.getAttribute('data-box') ?? '')
      .split(' ')
      .filter(Boolean)
      .map(Number);
    return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
  };
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

const overlaps = (html: string): string[] => {
  document.body.innerHTML = html;
  return [...runProbe(44).fixedOverlaps];
};

const root = (parts: string, extra = ''): string =>
  `<main data-sk-fit-scale="1" data-box="0 0 300 300"${extra}>${parts}</main>`;

describe('fixedOverlaps', () => {
  it('names two fixed parts lying over each other, with how far', () => {
    const found = overlaps(
      root('<header data-box="0 0 300 58">h</header><section data-box="0 15 300 200">s</section>'),
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('lies over');
    expect(found[0]).toContain('by 43 px');
  });

  it('is empty for parts one after another, touching or overlapping by a pixel', () => {
    expect(overlaps(root('<i data-box="0 0 300 58"></i><i data-box="0 58 300 50"></i>'))).toEqual(
      [],
    );
    expect(overlaps(root('<i data-box="0 0 300 58"></i><i data-box="0 57 300 50"></i>'))).toEqual(
      [],
    );
  });

  it('is empty for parts side by side', () => {
    expect(overlaps(root('<i data-box="0 0 100 58"></i><i data-box="100 0 100 58"></i>'))).toEqual(
      [],
    );
  });

  it('leaves out a part inside another, one out of the flow and one with no box', () => {
    const inner =
      '<div data-sk-fit-fixed data-box="0 0 300 100"><b data-box="0 10 50 20"></b></div>';
    expect(overlaps(root(inner))).toEqual([]);
    expect(
      overlaps(
        root(
          '<i data-box="0 0 300 100"></i><i style="position: absolute" data-box="0 10 300 50"></i>' +
            '<i style="position: sticky" data-box="0 10 300 50"></i><i></i>',
        ),
      ),
    ).toEqual([]);
  });

  it('leaves a marked part and the marked part inside it apart', () => {
    const nested =
      '<div data-sk-fit-fixed data-box="0 0 300 100"><p data-sk-fit-fixed data-box="0 10 50 20"></p></div>';
    expect(overlaps(root(nested))).toEqual([]);
  });

  it('takes the marked parts where there are any, and ignores a root that is not fitted', () => {
    const marked =
      '<div data-sk-fit-fixed data-box="0 0 300 58"></div><div data-sk-fit-fixed data-box="0 20 300 80"></div>';
    expect(overlaps(root(`<p data-box="0 0 300 300">${marked}</p>`))).toHaveLength(1);
    expect(
      overlaps(
        '<main data-box="0 0 300 300"><i data-box="0 0 300 58"></i><i data-box="0 15 300 90"></i></main>',
      ),
    ).toEqual([]);
  });
});

// A fitted root laid out 0 px high with 463 px of content (Mini Games' scene object, 1280x720 at 32 px).
function collapsed(html: string, content = 463, client = 0): string[] {
  document.body.innerHTML = html;
  for (const el of document.body.querySelectorAll('*')) {
    Object.defineProperty(el, 'scrollHeight', { configurable: true, value: content });
    Object.defineProperty(el, 'clientHeight', { configurable: true, value: client });
    el.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;
  }
  return [...runProbe(44).collapsedFits];
}

describe('collapsedFits', () => {
  it('names a fitted root and its part with no height and content inside, with the numbers', () => {
    const found = collapsed('<main data-sk-fit-scale="1"><div></div></main>');
    expect(found).toHaveLength(2);
    expect(found[0]).toContain('0 px high with 463 px of content');
  });

  it('is empty where the box has height, where the content is a pixel, and where nothing is laid out', () => {
    expect(collapsed('<main data-sk-fit-scale="1"><div></div></main>', 463, 300)).toEqual([]);
    expect(collapsed('<main data-sk-fit-scale="1"><div></div></main>', 1)).toEqual([]);
    document.body.innerHTML = '<main data-sk-fit-scale="1"></main>';
    expect([...runProbe(44).collapsedFits]).toEqual([]);
  });

  it('looks at the marked parts, and leaves one that is not laid out', () => {
    expect(
      collapsed('<main data-sk-fit-scale="1"><div data-sk-fit-fixed></div></main>'),
    ).toHaveLength(2);
    for (const el of document.body.querySelectorAll('*')) {
      el.getClientRects = () => [] as unknown as DOMRectList;
    }
    expect([...runProbe(44).collapsedFits]).toEqual([]);
  });

  it('leaves a root that is not fitted alone', () => {
    expect(collapsed('<main><div></div></main>')).toEqual([]);
  });
});

// A page whose animations are listed by `moving()` on every look, and which answers the measurement.
function pageOf(moving: () => string[]): { page: Page; looks: () => number } {
  let looks = 0;
  const page = {
    evaluate: (code: unknown) => {
      if (typeof code !== 'function') return Promise.resolve(runProbe(44));
      looks += 1;
      return Promise.resolve(moving());
    },
  } as unknown as Page;
  return { page, looks: () => looks };
}

describe('the probe waits for motion', () => {
  it('measures at once where nothing moves', async () => {
    const { page, looks } = pageOf(() => []);
    expect((await probe(page)).moving).toEqual([]);
    expect(looks()).toBe(1);
  });

  it('waits until the animations that end have ended', async () => {
    let left = 3;
    const { page, looks } = pageOf(() => (left-- > 0 ? ['li.row'] : []));
    expect((await probe(page)).moving).toEqual([]);
    expect(looks()).toBe(4);
  });

  it('measures after 2 s anyway and says what still moved', async () => {
    vi.useFakeTimers();
    const { page } = pageOf(() => ['li.row']);
    const result = probe(page);
    await vi.advanceTimersByTimeAsync(2_500);
    expect((await result).moving).toEqual(['still moving after 2 s: li.row']);
  });
});
