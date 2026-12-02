/**
 * @file   showcase/backLink.spec.ts
 * @brief  The back link in a game's own bar looks and sits as the one in the kit's game bar
 *         (v0.48.0, BACKLOG 133).
 *
 * Responsibility: the showcase has a plain flex row (`plain-bar`) whose link is `<BackLink inBar />`
 *                 beside the game bar's (`back-bar`). At 390x844 (a phone) and 1280x720 (a
 *                 desktop) the two links are as wide and as high, are positioned the same way
 *                 and never shrink; the words are shown on the desktop and read out, not shown,
 *                 on the phone, which leaves the arrow alone in a 44 px target. Without
 *                 `.sk-back-link-bar` in css/shell.css the plain row's link is not positioned and
 *                 keeps its words, so this fails.
 * Depends on:     @playwright/test
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

interface LinkShape {
  readonly width: number;
  readonly height: number;
  readonly words: number;
  readonly position: string;
  readonly shrink: string;
}

for (const [width, height] of [
  [390, 844],
  [1280, 720],
] as const) {
  test(`the back link in a plain bar matches the game bar's at ${String(width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?theme=light');
    const shape = (id: string): Promise<LinkShape> =>
      page.getByTestId(id).evaluate((bar): LinkShape => {
        const link = bar.querySelector('.sk-back-link');
        const words = bar.querySelector('.sk-back-words')?.getBoundingClientRect();
        const box = link?.getBoundingClientRect();
        return {
          width: Math.round(box?.width ?? -1),
          height: Math.round(box?.height ?? -1),
          words: Math.round(words?.width ?? -1),
          position: link === null ? '' : getComputedStyle(link).position,
          shrink: link === null ? '' : getComputedStyle(link).flexShrink,
        };
      });
    const plain = await shape('plain-bar');
    const kit = await shape('back-bar');
    expect(plain.width).toBe(kit.width);
    expect(plain.height).toBe(kit.height);
    // Words shown on a desktop, read out and not shown (1 px) on a phone, in both bars.
    expect(plain.words > 1).toBe(width >= 900);
    expect(kit.words > 1).toBe(width >= 900);
    expect(plain.position).toBe(kit.position);
    expect(plain.shrink).toBe('0');
  });
}
