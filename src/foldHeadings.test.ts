// @vitest-environment jsdom
/**
 * @file   src/foldHeadings.test.ts
 * @brief  The fold never cuts a part's heading (v0.65.0).
 *
 * Responsibility: `watchFold` widens the box's strip up to the start of a part the foot would cut before the
 *                 end of its first row, and takes it back; leaves a part that shows its first row, one more
 *                 than half the view high and a box that does not scroll alone; looks at no scroll (v0.66.8). jsdom lays nothing out: the
 *                 places are set by hand. A real browser: showcase/foldHeadings.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchFold } from './foldHeadings.js';
import { refitted } from './refit.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const rect = (top: number, bottom: number): DOMRect =>
  ({ top, bottom, height: bottom - top }) as DOMRect;

// A box 0 to `foot` px over a part that starts at `part` with its first row ending at `row`.
function boxOf(
  part: number,
  row: number,
  {
    foot = 200,
    scrolls = true,
    rowTop = part,
  }: { foot?: number; scrolls?: boolean; rowTop?: number } = {},
) {
  document.body.innerHTML =
    '<div id="box"><div></div><div id="part"><h2>All cases</h2><ol><li></li></ol></div></div>';
  const box = document.getElementById('box') as HTMLElement;
  if (scrolls) box.dataset['skScrolls'] = 'true';
  box.style.borderBottom = '20px solid';
  box.getBoundingClientRect = () => rect(0, foot + 20);
  (document.getElementById('part') as HTMLElement).getBoundingClientRect = () => rect(part, row);
  (box.querySelector('li') as HTMLElement).getBoundingClientRect = () => rect(rowTop, row);
  // The heading is 30 px high unless a test says otherwise.
  (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(part, part + 30);
  return box;
}

describe('watchFold', () => {
  it('ends the box above a part whose first row the foot would cut, and takes it back', () => {
    const box = boxOf(180, 230);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('40px');
    stop();
    expect(box.style.borderBottomWidth).toBe('20px');
  });

  it('leaves of the sign’s strip to fade only what is over content, not the border it stands in (K247)', () => {
    const zone = (sign: string): string => {
      const box = boxOf(180, 230);
      box.style.setProperty('--sk-scroll-fade-height', sign);
      const stop = watchFold(box);
      const seen = box.style.getPropertyValue('--sk-fade-zone');
      stop();
      expect(box.style.getPropertyValue('--sk-fade-zone')).toBe('');
      return seen;
    };
    // The border is 40 px after the fold: a strip of 22 px stands in it, over nothing; one of 70 px is 30 px over content.
    expect(zone('22px')).toBe('0px');
    expect(zone('70px')).toBe('30px');
  });

  it('moves the part below the fold where the foot cuts its heading itself', () => {
    // Part at 150, first row 150 to 230: the heading is cut by the foot at 200 (it ends at 210).
    const box = boxOf(150, 230);
    (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(150, 210);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('70px');
    stop();
  });

  it('leaves a whole heading where it stands, its first row partly under the strip (v0.66.10)', () => {
    // Part at 100, heading to 130 (whole above the foot at 200), first row 140 to 230 or 260: a row of 90 px
    // (the band of 100 px is bigger) and one of 120 px (the band is smaller, and the part moved below the fold
    // before v0.66.10) both stay.
    for (const bottom of [230, 260]) {
      const box = boxOf(100, bottom, { rowTop: 140 });
      (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(100, 130);
      watchFold(box)();
      expect(box.style.borderBottomWidth).toBe('20px');
    }
  });

  it('leaves a part whose band is more than half of the view', () => {
    const wide = boxOf(80, 400, { rowTop: 90 });
    (wide.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(80, 250);
    watchFold(wide)();
    expect(wide.style.borderBottomWidth).toBe('20px');
  });

  it('leaves a part that shows its first row, a high part and a box that does not scroll', () => {
    for (const box of [boxOf(100, 150), boxOf(80, 300), boxOf(180, 230, { scrolls: false })]) {
      watchFold(box)();
      expect(box.style.borderBottomWidth).toBe('20px');
    }
  });
});

// A box whose foot is at 200 px over a card with 8 px padding and a 1 px border.
const over = (bottom: number) => {
  document.body.innerHTML =
    '<div id="box"><div id="page" style="padding-top: 16px"><p id="card"></p></div></div>';
  const box = document.getElementById('box') as HTMLElement;
  box.dataset['skScrolls'] = 'true';
  box.style.borderBottom = '20px solid';
  box.getBoundingClientRect = () => rect(0, 220);
  const card = document.getElementById('card') as HTMLElement;
  card.style.cssText = 'padding-bottom: 8px; border-bottom: 1px solid';
  card.getBoundingClientRect = () => rect(100, bottom);
  return { box, page: document.getElementById('page') as HTMLElement };
};

describe('watchFold at a part’s border', () => {
  it('takes the room from the top padding above a part cut only in its edge', () => {
    const { box, page } = over(202);
    const stop = watchFold(box);
    expect(page.style.paddingTop).toBe('14px');
    stop();
    expect(page.style.paddingTop).toBe('16px');
  });

  it('leaves a part that shows whole and one cut in what it holds', () => {
    for (const bottom of [200, 240]) {
      const { box, page } = over(bottom);
      watchFold(box)();
      expect(page.style.paddingTop).toBe('16px');
    }
  });
});

describe('watchFold at a part’s whole foot (v0.66.4)', () => {
  // Cases' winners at 1280 x 630 (v0.66.4): a panel with 16 px padding and a 1 px border, its content ending at
  // the fold, 17 px of foot under it. Half of the page's padding was too little, the panel's own was not used.
  it('takes up to three quarters of the paddings around a part and of its own for a deep foot', () => {
    const { box, page } = over(217);
    const card = document.getElementById('card') as HTMLElement;
    card.style.paddingTop = '16px';
    card.style.paddingBottom = '16px';
    const stop = watchFold(box);
    expect(page.style.paddingTop).toBe('4px');
    expect(card.style.paddingTop).toBe('11px');
    stop();
    expect(page.style.paddingTop).toBe('16px');
    expect(card.style.paddingTop).toBe('16px');
  });

  it('leaves a foot that all the paddings together could not give, and a part that draws none', () => {
    const deep = over(217);
    watchFold(deep.box)();
    expect(deep.page.style.paddingTop).toBe('16px');
    const bare = over(202);
    const card = document.getElementById('card') as HTMLElement;
    card.style.borderBottom = '0';
    watchFold(bare.box)();
    expect(bare.page.style.paddingTop).toBe('16px');
  });
});

describe('watchFold at a panel that holds a card (v0.66.4)', () => {
  // The same panel with a card in it whose own foot the fold cuts by 1.5 px: the panel, the outer foot, decides.
  it('takes the outer part where an inner card’s foot is cut too', () => {
    document.body.innerHTML =
      '<div id="box"><div id="page" style="padding-top: 16px"><div id="panel"><ol><li id="card"></li></ol></div></div></div>';
    const box = document.getElementById('box') as HTMLElement;
    box.dataset['skScrolls'] = 'true';
    box.style.borderBottom = '20px solid';
    box.getBoundingClientRect = () => rect(0, 220);
    const panel = document.getElementById('panel') as HTMLElement;
    panel.style.cssText = 'padding: 16px; border: 1px solid';
    panel.getBoundingClientRect = () => rect(100, 218.5);
    const list = box.querySelector('ol') as HTMLElement;
    list.getBoundingClientRect = () => rect(120, 201.5);
    const card = document.getElementById('card') as HTMLElement;
    card.style.cssText = 'padding: 8px; border: 1px solid';
    card.getBoundingClientRect = () => rect(120, 201.5);
    const stop = watchFold(box);
    expect(document.getElementById('page')?.style.paddingTop).toBe('4px');
    expect(panel.style.paddingTop).toBe('9px');
    stop();
  });

  it('takes a part that holds children from where its last child ends', () => {
    const { box, page } = over(202);
    const card = document.getElementById('card') as HTMLElement;
    card.innerHTML = '<span></span><span></span>';
    const first = card.children[0] as HTMLElement;
    const second = card.children[1] as HTMLElement;
    first.getBoundingClientRect = () => rect(100, 150);
    second.getBoundingClientRect = () => rect(150, 193);
    const stop = watchFold(box);
    expect(page.style.paddingTop).toBe('14px');
    stop();
    // A child under the fold is cut in what it holds: the part is left.
    second.getBoundingClientRect = () => rect(150, 230);
    watchFold(box)();
    expect(page.style.paddingTop).toBe('16px');
  });
});

describe('watchFold in other layouts', () => {
  it('does nothing without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const box = boxOf(180, 230);
    watchFold(box)();
    expect(box.style.borderBottomWidth).toBe('20px');
  });

  it('takes a heading that is not the first of its part, and one without a row after it', () => {
    document.body.innerHTML = '<div id="box"><div><p></p><h2>end</h2></div></div>';
    const box = document.getElementById('box') as HTMLElement;
    box.dataset['skScrolls'] = 'true';
    box.style.borderBottom = '20px solid';
    box.getBoundingClientRect = () => rect(0, 220);
    (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(190, 215);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('30px');
    stop();
  });
});

describe('watchFold after new content', () => {
  it('looks again once in the next frame', async () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const box = boxOf(180, 230);
    const stop = watchFold(box);
    box.append(document.createElement('p'));
    await Promise.resolve();
    box.append(document.createElement('p'));
    await Promise.resolve();
    expect(due).toHaveLength(1);
    for (const run of due) run();
    expect(box.style.borderBottomWidth).toBe('40px');
    stop();
  });
});

describe('watchFold at the sign (v0.67.0)', () => {
  it('moves a part the sign would cover below the fold, the sign standing in the room above it', () => {
    // Foot 200, the sign 22 px high from 178: a heading at 170 to 200 is covered by it; the part starts at 170.
    const box = boxOf(170, 230);
    box.style.setProperty('--sk-scroll-fade-height', '22px');
    const stop = watchFold(box);
    // The box ends at the part: 220 - 170 = 50 px of room, the 20 px border it had included.
    expect(box.style.borderBottomWidth).toBe('50px');
    stop();
  });
});

describe('watchFold at a part that starts under the sign (v0.67.0)', () => {
  it('moves it as well, and leaves one that starts below the foot', () => {
    // Foot 200, the sign from 178: a part starting at 190 is seen, but under the sign.
    const box = boxOf(190, 260);
    box.style.setProperty('--sk-scroll-fade-height', '22px');
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('30px');
    stop();
    const out = boxOf(205, 260);
    out.style.setProperty('--sk-scroll-fade-height', '22px');
    watchFold(out)();
    expect(out.style.borderBottomWidth).toBe('20px');
  });
});

describe('watchFold after a refit', () => {
  it('looks again when the screen was fitted anew', () => {
    const box = boxOf(180, 230);
    const stop = watchFold(box);
    box.style.borderBottomWidth = '20px';
    refitted(box, box);
    expect(box.style.borderBottomWidth).toBe('40px');
    stop();
  });
});

describe('watchFold and a scroll (v0.66.8)', () => {
  it('looks at no scroll, and not again at what its parts do once a user has scrolled', async () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const box = boxOf(180, 230);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('40px');
    // A scroll that came to rest, with or without `scrollend`: nothing to look at.
    box.dispatchEvent(new Event('scroll'));
    box.dispatchEvent(new Event('scrollend'));
    expect(due).toHaveLength(0);
    // The user scrolls: new content in it calls for no look either, the strip stays as it is.
    box.dispatchEvent(new Event('wheel'));
    box.append(document.createElement('p'));
    await Promise.resolve();
    expect(due).toHaveLength(0);
    expect(box.style.borderBottomWidth).toBe('40px');
    stop();
  });
});

describe('watchFold and the box’s own size', () => {
  it('cuts anew when the box alone changes its height', async () => {
    let report: (entries: { target: Element }[]) => void = () => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(call: typeof report) {
          report = call;
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    // Taller while the page loads: 260 px above the strip, cut above a part at 230; then 200, above it.
    const box = boxOf(230, 290, { foot: 260 });
    (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(230, 270);
    let height = 280;
    Object.defineProperty(box, 'offsetHeight', { get: () => height });
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('50px');
    box.getBoundingClientRect = () => rect(0, 220);
    height = 220;
    report([{ target: box }]);
    await new Promise((done) => requestAnimationFrame(done));
    expect(box.style.borderBottomWidth).toBe('20px');
    stop();
  });
});

describe('watchFold at a drawing (K219)', () => {
  // A box whose foot is at 200 px (strip 20, sign at 180) with a drawing from `top` to `bottom`.
  const drawn = (top: number, bottom: number) => {
    document.body.innerHTML = '<div id="box"><div id="draw" data-sk-draw></div></div>';
    const box = document.getElementById('box') as HTMLElement;
    box.dataset['skScrolls'] = 'true';
    box.style.borderBottom = '20px solid';
    box.style.setProperty('--sk-scroll-fade-height', '20px');
    box.getBoundingClientRect = () => rect(0, 220);
    (document.getElementById('draw') as HTMLElement).getBoundingClientRect = () =>
      rect(top, bottom);
    return box;
  };

  it('moves a drawing the sign would cover below the fold whole, whatever band that leaves', () => {
    // From 40 to 195: only 15 px of it is under the sign, and the band above the fold is 140 px, far more
    // than a heading's band may be; the drawing is not cut, the box ends at its top.
    const box = drawn(40, 195);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('180px');
    stop();
    expect(box.style.borderBottomWidth).toBe('20px');
  });

  it('leaves a drawing that shows whole above the sign and one as high as the view', () => {
    for (const box of [drawn(40, 170), drawn(0, 195)]) {
      watchFold(box)();
      expect(box.style.borderBottomWidth).toBe('20px');
    }
  });
});
