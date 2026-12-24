/**
 * @file   showcase/scroll-box-cut.spec.ts
 * @brief  How text and controls are cut at the "More below" strip, item by item, in a real browser (v0.67.5, K243, K245, K246).
 *
 * Responsibility: an item of text with inline things is cut as one and what it holds at the same place; an item with
 *                 a control, a link made a button or a wrapper with no box is cut by its parts; a tall item is cut at
 *                 the port's edge, line by line, whatever its height; a row cut by the viewer's pinned copy at the
 *                 foot is cut at its top.
 * Depends on:     @playwright/test, ./fadeLook
 * Source:         new in the kit (v0.67.5).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { drives, GONE, type Look, looks, open, portEdge, topOf } from './fadeLook.js';

// Adds items past the strip of #long and reads each selector's look once the first has gone (the scroll timeline is
// read on the next frame).
async function lookAt(
  page: Page,
  html: string,
  selectors: Record<string, string>,
): Promise<Record<string, Look>> {
  const box = page.locator('#long');
  await box.evaluate((el, markup) => {
    el.insertAdjacentHTML('beforeend', markup);
    // A style attribute in the markup would break the page's policy: the style is set through the script.
    for (const wrap of el.querySelectorAll<HTMLElement>('[data-contents]'))
      wrap.style.display = 'contents';
    for (const list of el.querySelectorAll<HTMLElement>('[data-narrow]')) list.style.width = '70px';
  }, html);
  const [first = ''] = Object.values(selectors);
  await expect
    .poll(async () => {
      const [one] = await looks(box, first);
      return one !== undefined && (one.cut <= GONE || one.opacity === 0);
    })
    .toBe(true);
  const seen: Record<string, Look> = {};
  for (const [key, query] of Object.entries(selectors)) {
    const [one] = await looks(box, query);
    seen[key] = one as Look;
  }
  return seen;
}

const isCut = (one: Look | undefined): boolean => one?.name === 'sk-sign-cut' && one.cut <= GONE;
const isFaded = (one: Look | undefined): boolean =>
  one?.name === 'sk-sign-enter' && one.opacity === 0;

test('an item of text with inline things is cut as one, text and all (v0.67.5, K243)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const seen = await lookAt(
    page,
    '<ul><li id="mixed">Bot Anna: <strong>(18, 11)</strong> way off <em>so</em></li>' +
      '<li id="wrapped"><p>a block</p><strong>and a name</strong></li></ul>',
    {
      item: '#mixed',
      bold: '#mixed strong',
      inline: '#mixed em',
      wrapper: '#wrapped',
      block: '#wrapped p',
      name: '#wrapped strong',
    },
  );
  // The item is cut whole, so its own text goes with it; what is in it is cut at the same place, never twice.
  expect([seen['item'], seen['bold'], seen['inline']].every(isCut)).toBe(true);
  // An item that holds a block is no line: its blocks and its name are cut each by themselves.
  expect(seen['wrapper']?.name).toBe('none');
  expect([seen['block'], seen['name']].every(isCut)).toBe(true);
});

test('an item with a control, a link made a button or a wrapper without a box is cut by its parts (v0.67.5, K243)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const seen = await lookAt(
    page,
    '<ul><li id="lobby"><span>A long title</span> <button>Open</button></li>' +
      '<li id="link"><span>A long title</span> <a class="go" href="#">Open</a></li>' +
      // A row of a picture, a name and a wrapper without a box of its own that holds the note (the standings').
      '<li id="figures"><img alt="" width="8" height="8" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">' +
      '<span>Name</span><span data-contents><span id="note">50 pts</span></span></li></ul>',
    {
      title: '#lobby span',
      lobby: '#lobby',
      button: '#lobby button',
      link: '#link',
      linkTitle: '#link span',
      linkButton: '#link a',
      note: '#note',
    },
  );
  // An item with a control is not dimmed whole for it: the title is cut and the button fades, each by itself.
  expect(seen['lobby']?.name).toBe('none');
  expect(isCut(seen['title'])).toBe(true);
  expect(isFaded(seen['button'])).toBe(true);
  // The same for a link made a button (the lobby's "Open" is one).
  expect(seen['link']?.name).toBe('none');
  expect(isCut(seen['linkTitle'])).toBe(true);
  expect(isFaded(seen['linkButton'])).toBe(true);
  // A wrapper without a box of its own cannot hold a mask: the note in it is cut by itself.
  expect(isCut(seen['note'])).toBe(true);
});

test('a tall item is cut at the port’s edge, line by line, not by its share that is in (v0.67.5, K246)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  // A narrow item of several lines (Mini Games' list of guesses): scrolled so that its last line stands across the edge.
  await box.evaluate((el) => {
    el.insertAdjacentHTML(
      'beforeend',
      '<ul data-narrow><li id="tall"><strong>bot-Maximiliane</strong>: (18, 11) way off the mark</li></ul>' +
        // Rows after it, so the box has more to scroll to.
        '<p>after</p>'.repeat(8),
    );
    for (const list of el.querySelectorAll<HTMLElement>('[data-narrow]')) list.style.width = '70px';
  });
  await box.evaluate((el) => {
    const item = el.querySelector('#tall') as HTMLElement;
    const top = el.getBoundingClientRect().top;
    // The item's foot 10 px under the port's edge.
    el.scrollTop += item.getBoundingClientRect().bottom - (top + 120 - 34) - 10;
  });
  const edge = await portEdge(box);
  await expect
    .poll(async () => Math.abs(((await looks(box, '#tall'))[0]?.at ?? 0) - edge))
    .toBeLessThan(1);
  const [item] = await looks(box, '#tall');
  // The item is several lines high and the cut stands at the edge, not at a share of the item's height.
  expect(item?.height).toBeGreaterThan(70);
  expect(item?.cut).toBeLessThan((item?.height ?? 0) - 8);
});

test('a row cut by the viewer’s pinned copy at the foot is cut at its top, not left half (v0.67.5, K245)', async ({
  page,
}) => {
  await open(page, 'own-pin');
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#ranks');
  const copy = page.locator('#ranks > [data-sk-own-pin]');
  await expect(copy).toBeVisible();
  // The copy tells the box what it covers.
  await expect(box).toHaveCSS('--sk-own-pin-room', /^\d+(\.\d+)?px$/);
  // The cut of each row stands 13 px above the copy's top edge (the margin of 12 and the copy's overlap of 1), where
  // the row is across it; a row whole above it is clear.
  await expect
    .poll(async () => {
      const edge = (await topOf(copy)) - 13;
      const rows = await looks(box, 'li:not([data-sk-own-pin])');
      // Each row is whole, or cut at the edge, or has nothing clear (its top is under the edge).
      return rows.every(
        (row) => row.cut >= row.height || row.cut <= 0 || Math.abs(row.at - edge) < 1.5,
      );
    })
    .toBe(true);
  const edge = (await topOf(copy)) - 13;
  const seen = await looks(box, 'li:not([data-sk-own-pin])');
  const [crossing] = seen.filter((row) => Math.abs(row.at - edge) < 1.5);
  expect(crossing).toBeDefined();
  expect(seen.some((row) => row.cut === row.height && row.at < edge)).toBe(true);
});
