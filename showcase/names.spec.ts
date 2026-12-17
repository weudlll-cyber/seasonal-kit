/**
 * @file   showcase/names.spec.ts
 * @brief  The name rule (K177): where a kit part shortens a player's name, at least its first 10
 *         characters stay visible, and the full name is its tooltip and accessible name.
 *
 * Responsibility: on ./NamesScreen, counts the leading characters of the 30-character name that are
 *                 really seen in each part (inside every clipping box, and not under an ellipsis), at
 *                 the owner's windows, a phone, and the narrowest layout the kit supports.
 * Depends on:     @playwright/test, ./NamesScreen, ./screens
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { LONG_PLAYER, WIDE_PLAYER } from './NamesScreen.js';
import { settled } from './screens.js';

const LOOKS = [
  { width: 1280, height: 630, font: 16 },
  { width: 1279, height: 663, font: 16 },
  { width: 390, height: 844, font: 16 },
  { width: 320, height: 568, font: 16 },
  { width: 320, height: 568, font: 32 },
] as const;

// The leading characters of the name a player sees in the part: inside every box that clips, left of
// an ellipsis, on the page's width. A wrapped name counts on every line it shows.
async function seen(page: Page, part: string, player: string): Promise<number> {
  return page
    .locator(part)
    .first()
    .evaluate((root: Element, name: string) => {
      // One character's box, against every box above it that clips.
      const inSight = (node: Text, offset: number): boolean => {
        const range = document.createRange();
        range.setStart(node, offset);
        range.setEnd(node, offset + 1);
        const box = range.getBoundingClientRect();
        if (box.right > window.innerWidth + 1) return false;
        for (let up = node.parentElement; up !== null; up = up.parentElement) {
          const style = getComputedStyle(up);
          if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
          const clip = up.getBoundingClientRect();
          const cuts = style.textOverflow === 'ellipsis' && up.scrollWidth > up.clientWidth;
          const edge = clip.right - (cuts ? Number.parseFloat(style.fontSize) : 0);
          if (style.overflowX !== 'visible' && box.right > edge + 1) return false;
          if (style.overflowY === 'hidden' && box.bottom > clip.bottom + 1) return false;
        }
        return true;
      };
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const chars: Array<[Text, number]> = [];
      let text = '';
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const t = node as Text;
        if (t.parentElement?.closest('.sk-visually-hidden') !== null) continue;
        for (let i = 0; i < t.length; i += 1) chars.push([t, i]);
        text += t.data;
      }
      const start = text.indexOf(name.slice(0, 3));
      if (start < 0) return 0;
      let count = 0;
      for (let i = 0; i < name.length && start + i < chars.length; i += 1) {
        const [node, offset] = chars[start + i] as [Text, number];
        if (!inSight(node, offset)) break;
        count += 1;
      }
      return count;
    }, player);
}

// What each part of the screen shows of the name; the header's chip is in the menu where folded.
async function partsOf(page: Page, player: string, phone: boolean) {
  const parts: Record<string, number> = {
    headline: await seen(page, '.sk-result-head h1', player),
    row: await seen(page, '.sk-plain-list li', player),
  };
  if (phone) parts['bar'] = await seen(page, '.sk-chat-bar', player);
  if (!(await page.getByTestId('signed-in-as').isVisible())) {
    await page.locator('.sk-menu-button').click();
  }
  parts['chip'] = await seen(page, '[data-testid="signed-in-as"]', player);
  return parts;
}

// The name after more words than two lines of a headline hold: still seen (v0.64.0).
for (const look of LOOKS) {
  const at = `${String(look.width)} x ${String(look.height)} at ${String(look.font)} px`;
  test(`a name after a long sentence in the headline is seen, ${at}`, async ({ page }) => {
    await page.setViewportSize({ width: look.width, height: look.height });
    await page.goto('/?screen=names&theme=light&who=wide&sentence=long');
    await page.addStyleTag({ content: `html { font-size: ${String(look.font)}px }` });
    await settled(page);
    expect(await seen(page, '.sk-result-head h1', WIDE_PLAYER)).toBeGreaterThanOrEqual(10);
  });
}

for (const look of LOOKS.flatMap((l) => [
  { ...l, who: 'long' },
  { ...l, who: 'wide' },
])) {
  const name = `${String(look.width)} x ${String(look.height)} at ${String(look.font)} px, a ${look.who} name`;
  test(`every part shows at least 10 characters of a long name, ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: look.width, height: look.height });
    await page.goto(`/?screen=names&theme=light&who=${look.who}`);
    await page.addStyleTag({ content: `html { font-size: ${String(look.font)}px }` });
    await settled(page);
    const phone = look.width < 900;
    const player = look.who === 'wide' ? WIDE_PLAYER : LONG_PLAYER;
    // Where the bar shortens the name, the whole of it is its tooltip and in the button's name.
    if (phone) {
      await expect(page.locator('.sk-chat-bar-newest')).toHaveAttribute('title', player);
      await expect(page.getByTestId('chat-bar')).toHaveAccessibleName(
        new RegExp(`^Chat · ${player}: good game`),
      );
    }
    // Counted last: a folded header's chip is read with the menu open.
    const parts = await partsOf(page, player, phone);
    console.log(name, JSON.stringify(parts));
    for (const [part, count] of Object.entries(parts)) {
      expect.soft(count, part).toBeGreaterThanOrEqual(10);
    }
  });
}
