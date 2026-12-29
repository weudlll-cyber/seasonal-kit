/**
 * @file   showcase/listShown.spec.ts
 * @brief  A list that shows every row is as high as its rows, the size containment of the list area undone (K277).
 *
 * Responsibility: on `?screen=foot` an area that ends with a list (`.sk-list-area > .sk-list-rest`, size-contained)
 *                 in a screen that scrolls as a whole (`data-sk-fit="scroll"`) or that the fit reads whole
 *                 (`data-sk-reading="whole"`) shows its four rows, and what follows it stands below them. It fails on
 *                 the old rules, which let every row show but kept `contain: size`: the list measured 0 px and its
 *                 rows stood over the line after it.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';

// A phone's docked column: a stage above a list area. The area's rest keeps scrolling in its box as its rows grow, and the
// stage keeps its height (K289, KF-14). It fails on the old group, which made the rest as high as its 20 rows and let it
// take the stage's room.
test('on a phone the rest of a list area scrolls in its box and takes no room from the stage above it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?screen=foot&theme=light');
  await page.evaluate(() => {
    document.documentElement.dataset['skView'] = 'phone';
  });
  const read = (): Promise<{ stage: number; rest: number; scrolls: boolean }> =>
    page.evaluate(() => {
      const rest = document.getElementById('phone-rest') as HTMLElement;
      return {
        stage: document.getElementById('phone-stage')?.getBoundingClientRect().height ?? -1,
        rest: rest.getBoundingClientRect().height,
        scrolls: rest.scrollHeight > rest.clientHeight,
      };
    });
  const before = await read();
  expect(before.stage).toBe(150);
  expect(before.scrolls).toBe(true);
  expect(before.rest).toBeLessThanOrEqual(150);
  // More rows arrive, as a round log's do: nothing above moves.
  await page.evaluate(() => {
    const rest = document.getElementById('phone-rest') as HTMLElement;
    for (let i = 0; i < 30; i += 1) rest.append(document.createElement('p'));
  });
  expect(await read()).toEqual(before);
});

for (const id of ['shown-scroll', 'shown-whole']) {
  test(`${id}: the list is as high as its four rows and the line after it stands below`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?screen=foot&theme=light');
    const seen = await page.locator(`#${id}-list`).evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      bottom: el.getBoundingClientRect().bottom,
      contain: getComputedStyle(el).contain,
    }));
    const after = await page
      .locator(`#${id}-after`)
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(seen.height).toBe(96);
    expect(seen.contain).toBe('none');
    expect(after).toBeGreaterThanOrEqual(seen.bottom - 0.5);
  });
}
