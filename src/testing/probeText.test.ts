// @vitest-environment jsdom
/**
 * @file   src/testing/probeText.test.ts
 * @brief  The probe names text set in none of the kit's four sizes.
 *
 * Responsibility: a heading at the browser's default 24 px is reported and the four sizes pass; a
 *                 fitted root's scaled and floored sizes pass there and nowhere else; the kit's own
 *                 parts, hidden and empty elements and SVG text are left out; a page without the
 *                 tokens is not judged. jsdom resolves no `var()` or `clamp()`, so the page's
 *                 styles are stated: the tokens as a browser has them 1280 px wide at 16 px.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { findingsOf, passSource } from './playProbe.js';
import { declaredText, finished, probe } from './probe.js';
import { BASE } from './probeBase.js';
import { TEXT } from './probeText.js';

const TOKENS: Record<string, string> = {
  '--sk-font-size-small': '14',
  '--sk-font-size-body': '16',
  '--sk-font-size-lead': '20',
  '--sk-font-size-title': '42.24',
  '--sk-floor-text': '14',
  '--sk-floor-display': '24',
};
let tokens = TOKENS;

// An element's size is its `data-px`, 16 without one; the measuring box takes its token's.
beforeAll(() => {
  for (const name of ['clientWidth', 'clientHeight']) {
    Object.defineProperty(document.documentElement, name, { configurable: true, value: 800 });
  }
  Element.prototype.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20 }) as DOMRect;
  Element.prototype.checkVisibility = function visible(this: Element) {
    return !this.hasAttribute('hidden');
  };
  Range.prototype.getClientRects = () =>
    [{ left: 0, top: 0, right: 50, bottom: 10, width: 50, height: 10 }] as unknown as DOMRectList;
  const real = window.getComputedStyle.bind(window);
  // A box may set its own text floor (`data-floor`), and one and what it holds their own lead size
  // (`data-lead`).
  const own = (el: Element | null, name: string): string | null | undefined => {
    if (name === '--sk-floor-text') return el?.getAttribute('data-floor');
    if (name !== '--sk-font-size-lead') return null;
    return el?.closest('[data-lead]')?.getAttribute('data-lead');
  };
  window.getComputedStyle = (el: Element) => {
    const asked = /var\((--[\w-]+)\)/.exec((el as HTMLElement).style.fontSize)?.[1];
    const local = asked === undefined ? null : own(el.parentElement, asked);
    // The probe's box for the bars' scale: 1000 px times `--sk-bar-scale`, 1 where the page sets none.
    const bar = (el as HTMLElement).style.fontSize.includes('--sk-bar-scale');
    const px = bar
      ? String(Number(tokens['--sk-bar-scale'] ?? 1) * 1000)
      : asked === undefined
        ? (el.getAttribute('data-px') ?? '16')
        : (local ?? tokens[asked] ?? '');
    const { overflowX, overflowY, textOverflow, position, display } = real(el);
    return {
      overflowX,
      overflowY,
      textOverflow,
      position,
      display,
      // As a browser: an element that is off the page has no style.
      fontSize: el.isConnected ? `${px}px` : '',
      getPropertyValue: (name: string) => own(el, name) ?? tokens[name] ?? '',
    } as CSSStyleDeclaration;
  };
});

beforeEach(() => {
  tokens = TOKENS;
});

const read = (html: string): string[] => {
  document.body.innerHTML = html;
  return finished(TEXT.offScaleText(BASE));
};
const text = (px: string, extra = ''): string => `<p data-px="${px}" ${extra}>words</p>`;

describe('offScaleText', () => {
  it('names a heading at the browser’s default 24 px', () => {
    expect(read('<h2 data-px="24">Standings</h2>')).toEqual(['h2 "Standings" 24px']);
  });

  it('passes the four sizes, half a pixel apart too', () => {
    expect(read(['14', '16', '20', '42.24', '42', '16.4'].map((px) => text(px)).join(''))).toEqual(
      [],
    );
    expect(read(text('15'))).toEqual(['p "words" 15px']);
  });

  it('passes a fitted root’s scaled and floored sizes there, and nowhere else', () => {
    const fitted = (scale: string, inside: string): string =>
      `<section data-sk-fit-scale="${scale}">${inside}</section>`;
    // 0.8 of body is 12.8, floored to 14; 0.5 of title is 21.12, floored to the display's 24.
    expect(read(fitted('0.8', text('12.8') + text('33.8') + text('14')))).toEqual([]);
    expect(read(fitted('0.5', text('24') + text('14')))).toEqual([]);
    expect(read(text('12.8') + text('24'))).toHaveLength(2);
    // A component's own floor is the one that counts for it.
    expect(read(fitted('0.5', text('12', 'data-floor="12"')))).toEqual([]);
    // A root that is not scaled gets nothing more.
    expect(read(fitted('1', text('24')))).toEqual(['p "words" 24px']);
  });

  it('leaves out the kit’s own sizes, what is not seen, empty boxes and SVG text', () => {
    const left = [
      '<div class="sk-start-head"><h1 data-px="60">Title</h1></div>',
      '<div class="sk-result-head"><h2 data-px="22"><span data-px="22">Won</span></h2></div>',
      '<span class="sk-bar-badge" data-px="12">3</span>',
      text('9', 'hidden'),
      '<div data-px="9"></div>',
      '<svg><text data-px="9">axis</text></svg>',
    ];
    expect(read(left.join(''))).toEqual([]);
  });

  it('judges no page that does not set the tokens', () => {
    tokens = { ...TOKENS, '--sk-font-size-lead': '' };
    expect(read(text('9'))).toEqual([]);
  });

  it('is part of the probe as the page runs it', async () => {
    const page = {
      evaluate: (code: string | (() => unknown)) =>
        Promise.resolve(typeof code === 'function' ? null : ((0, eval)(code) as unknown)),
    } as unknown as Page;
    document.body.innerHTML = '<h2 data-px="24">Standings</h2>';
    expect((await probe(page)).textSizes).toEqual(['h2 "Standings" 24px']);
  });
});

describe('the scaled text tokens (v0.49.0, K136)', () => {
  const fitted = (scale: string, inside: string): string =>
    `<main data-sk-fit-scale="${scale}"><div>${inside}</div></main>`;

  it('passes them on a fitted root, whatever the game', () => {
    // At 0.8: body is 12.8, under the 14 px floor, so 14; title is 33.8; small is 14 (floored).
    expect(read(fitted('0.8', text('14') + text('33.8')))).toEqual([]);
  });

  it('still names an arbitrary size on a fitted root', () => {
    expect(read(fitted('0.8', text('17')))).toEqual(['p "words" 17px']);
  });

  it('names a scaled size outside a fitted root: it is no token by itself', () => {
    expect(read(text('16.8') + text('12.8'))).toHaveLength(2);
  });
});

describe('a fitted root grown above 1 (v0.58.0, K158)', () => {
  const grown = (inside: string): string =>
    `<main data-sk-fit-scale="1.5"><div>${inside}</div></main>`;

  it('passes each token grown, but never past the next larger one', () => {
    // At 1.5: small 21 is past body, so 16; body 24 is past lead, so 20; lead 30; title 63.36.
    expect(read(grown(text('16') + text('20') + text('30') + text('63.36')))).toEqual([]);
  });

  it('names a size past that, as the uncapped one would be', () => {
    expect(read(grown(text('24')))).toEqual(['p "words" 24px']);
    expect(read(grown(text('21')))).toEqual(['p "words" 21px']);
  });
});

describe('the kit’s bars grown by --sk-bar-scale (v0.60.2)', () => {
  const bar = (scale: string, inside: string): string => {
    tokens = { ...TOKENS, '--sk-bar-scale': scale };
    return `<header class="sk-header"><div>${inside}</div></header>`;
  };

  it('passes each token times the bars’ scale, never past the next larger one', () => {
    // At 1.1: small 15.4, body 17.6, lead 22, title 46.46.
    expect(read(bar('1.1', text('15.4') + text('17.6') + text('22') + text('46.46')))).toEqual([]);
    // At 1.5: small 21 is past body, so 16; body 24 is past lead, so 20; lead 30.
    expect(read(bar('1.5', text('16') + text('20') + text('30')))).toEqual([]);
  });

  it('passes the scale a header took of its own, between 1 and the page’s', () => {
    expect(read(bar('1.13', text('18.08')))).toEqual([]);
  });

  it('names a size that is none of these', () => {
    expect(read(bar('1.1', text('19')))).toEqual(['p "words" 19px']);
    expect(read(bar('1.5', text('24')))).toEqual(['p "words" 24px']);
  });

  it('gives nothing more where the page sets no bar scale', () => {
    tokens = TOKENS;
    expect(read(text('17.6'))).toEqual(['p "words" 17.6px']);
  });
});

describe('a declared text size', () => {
  it('leaves a declared component and what it holds, and no other', async () => {
    const page = {
      evaluate: (code: string | (() => unknown)) =>
        Promise.resolve(typeof code === 'function' ? null : ((0, eval)(code) as unknown)),
    } as unknown as Page;
    document.body.innerHTML = `<div class="ball">${text('30')}</div>${text('31')}`;
    const declared = { intendedTextSizes: [{ selector: '.ball', decision: 'K18' }] };
    const seen = await probe(page, 44, [], declared);
    expect(seen.textSizes).toEqual(['p "words" 31px']);
    expect(finished(TEXT.offScaleText(BASE, ['.ball']))).toEqual(['p "words" 31px']);
    const bare = { intendedTextSizes: [{ selector: '.ball', decision: 'the ball' }] };
    await expect(probe(page, 44, [], bare)).rejects.toThrow(
      'the intended text size of ".ball" names no decision number',
    );
  });
});

// One measurement for all that resolve a size alike (v0.62.1, BACKLOG 167).
describe('sizes measured once for those that resolve them alike', () => {
  const spans = (html: string): number => {
    document.body.innerHTML = html;
    const append = vi.spyOn(Element.prototype, 'append');
    finished(TEXT.offScaleText(BASE));
    const made = append.mock.calls.length;
    append.mockRestore();
    return made;
  };
  const many = Array.from({ length: 30 }, () => `<div>${text('16')}</div>`).join('');

  it('adds a box a size once, not once for every element', () => {
    // Five for the parents (four tokens and the bars' scale); floors only for a text no size fits.
    expect(spans(many)).toBe(5);
    expect(spans(many + `<div>${text('9')}</div>`.repeat(30))).toBe(7);
  });

  it('judges each parent by its own tokens', () => {
    const html = `<div>${text('20')}</div><div data-lead="30">${text('30')}${text('20')}</div>`;
    expect(read(html)).toEqual(['p "words" 20px']);
  });

  it('measures a size in container units in every box, and a page zoom apart', () => {
    tokens = { ...TOKENS, '--sk-font-size-title': '2cqi' };
    expect(spans(`<div>${text('16')}</div><div>${text('16')}</div>`)).toBe(10);
    tokens = TOKENS;
    Object.defineProperty(HTMLElement.prototype, 'currentCSSZoom', {
      configurable: true,
      get(this: HTMLElement) {
        return this.closest('.zoomed') === null ? 1 : 2;
      },
    });
    expect(spans(`<div>${text('16')}</div><div class="zoomed">${text('16')}</div>`)).toBe(10);
    delete (HTMLElement.prototype as { currentCSSZoom?: number }).currentCSSZoom;
  });
});

describe('the pass a played match runs', () => {
  interface Pass {
    found: Parameters<typeof findingsOf>[0]['found'];
    bars: string[];
    parts: Record<string, number>;
    ms: number;
  }
  const declared = { intendedTextSizes: [{ selector: '.ball', decision: 'K18' }] };
  const source = (): string => passSource(declaredText([], declared));

  it('reports no declared and no allowed size, and still the others', async () => {
    const allowed = ['14', '16', '20', '42.24'].map((px) => text(px)).join('');
    const fitted = `<section data-sk-fit-scale="0.8">${text('12.8') + text('14')}</section>`;
    document.body.innerHTML = `${allowed}${fitted}<div class="ball">${text('30')}</div>${text('31')}`;
    const pass = (await (0, eval)(source())) as Pass;
    const sizes = findingsOf(pass).filter((found) => found.kind === 'textSizes');
    expect(sizes.map((found) => found.what)).toEqual(['p "words" 31px']);
    expect(Object.keys(pass.parts)).toContain('textSizes');
    expect(Object.keys(pass.parts)).toContain('bars');
  });

  // A pass on a clock of its own, each reading of it `ms` later, over a page of `texts` lines; whether
  // the page's other work got a turn before the pass was over, and what the pass measured.
  const paced = async (ms: number, texts: number): Promise<Pass & { first: string }> => {
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += ms));
    const other = new Promise<string>((done) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        done('the page');
      };
      channel.port2.postMessage(0);
    });
    document.body.innerHTML = text('16').repeat(texts);
    const running = (0, eval)(source()) as Promise<Pass>;
    const first = await Promise.race([other, running.then(() => 'the pass')]);
    const pass = await running;
    clock.mockRestore();
    return { ...pass, first };
  };

  it('frees the page between slices, inside a check too, and holds it for the longest one', async () => {
    // A check over 200 lines takes some 200 ms; a slice is left as soon as it has run 10.
    const long = await paced(1, 200);
    expect(long.first).toBe('the page');
    expect(long.parts['cut']).toBeGreaterThan(100);
    expect(long.ms).toBeLessThanOrEqual(12);
    // Checks that take next to nothing are run in one go.
    const short = await paced(0.01, 1);
    expect(short.first).toBe('the pass');
    expect(short.ms).toBeLessThan(10);
  });
});

// A played match pauses inside the check, and a game draws its list anew in the pause.
describe('text that goes in a pause', () => {
  it('is not judged, whichever pause it goes in', () => {
    for (let at = 1; at <= 24; at += 1) {
      document.body.innerHTML = '<div><p data-px="24">goes</p></div><p data-px="24">stays</p>';
      const steps = TEXT.offScaleText(BASE);
      let turn = steps.next();
      for (let n = 1; n < at && turn.done !== true; n += 1) turn = steps.next();
      document.querySelector('div')?.remove();
      while (turn.done !== true) turn = steps.next();
      const found = turn.value.join(' / ');
      expect(found, `removed at pause ${String(at)}`).toContain('stays');
      expect(found).not.toContain('NaN');
    }
  });
});

// Bingo's app header takes another scale when its items change, between two pauses of the check.
describe('a header that takes another scale in a pause', () => {
  afterEach(() => {
    tokens = TOKENS;
  });
  it('is judged by what it is at one moment, whichever pause it changes in', () => {
    for (let at = 1; at <= 24; at += 1) {
      tokens = TOKENS;
      document.body.innerHTML = '<header><p>title</p></header>';
      const steps = TEXT.offScaleText(BASE);
      let turn = steps.next();
      for (let n = 1; n < at && turn.done !== true; n += 1) turn = steps.next();
      tokens = { ...TOKENS, '--sk-bar-scale': '1.2' };
      document.querySelector('p')?.setAttribute('data-px', '19.2');
      while (turn.done !== true) turn = steps.next();
      expect(turn.value, `changed at pause ${String(at)}`).toEqual([]);
    }
  });
});
