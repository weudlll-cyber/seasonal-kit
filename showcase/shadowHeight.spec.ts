/**
 * @file   showcase/shadowHeight.spec.ts
 * @brief  `--sk-list-shadow-height` set on a box is that box's alone: it takes its own shadow off and leaks into no list in it (KF-21).
 *
 * Responsibility: on `?screen=foot`, a scrolling box that carries `--sk-list-shadow-height: 0px` has a foot shadow of no height
 *                 (before: a pseudo-element has the registered property's initial value unless it inherits the box's, so
 *                 the 22 px stayed, under "More settings" in a lobby), and so has the band of its own row; a scrolling list
 *                 nested in it keeps its own 22 px, and a box with the property set to 10 px has a 10 px shadow. A
 *                 sibling box that sets nothing has 22 px.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';

test('the shadow height set on a box is the height of that box alone', async ({ page }) => {
  await page.goto('/?screen=foot');
  const heights = await page.evaluate(() => {
    // Built with the DOM and the CSS object model: the page's policy has no inline style attribute.
    const rows = (parent: HTMLElement, n: number, own = -1): void => {
      for (let i = 0; i < n; i += 1) {
        const p = document.createElement('p');
        p.style.margin = '0';
        p.style.height = '30px';
        p.textContent = `row ${String(i)}`;
        if (i === own) p.setAttribute('data-sk-own', '');
        parent.append(p);
      }
    };
    const box = (id: string, shadow: string | null, parent: HTMLElement): HTMLElement => {
      const el = document.createElement('div');
      el.id = id;
      el.className = 'sk-scroll-box';
      el.style.height = '120px';
      el.style.width = '200px';
      if (shadow !== null) el.style.setProperty('--sk-list-shadow-height', shadow);
      parent.append(el);
      return el;
    };
    const holder = document.createElement('div');
    document.body.append(holder);
    const zero = box('h-zero', '0px', holder);
    rows(zero, 3, 1);
    rows(box('h-nested', null, zero), 8, 2);
    rows(zero, 4);
    rows(box('h-ten', '10px', holder), 8);
    rows(box('h-plain', null, holder), 8, 2);
    const after = (id: string): string =>
      getComputedStyle(document.getElementById(id) as HTMLElement, '::after').height;
    const band = (id: string): string =>
      getComputedStyle(document.querySelector(`#${id} [data-sk-own]`) as HTMLElement, '::before')
        .height;
    return {
      zero: after('h-zero'),
      zeroBand: band('h-zero'),
      nested: after('h-nested'),
      nestedBand: band('h-nested'),
      ten: after('h-ten'),
      plain: after('h-plain'),
      plainBand: band('h-plain'),
    };
  });
  expect(heights.zero, 'the box that sets 0 has no shadow').toBe('0px');
  expect(heights.zeroBand, 'and its own row has no band').toBe('0px');
  expect(heights.nested, 'a list in it keeps its own shadow').toBe('22px');
  expect(heights.nestedBand, 'and the band of its own row').toBe('22px');
  expect(heights.ten, 'a box sets its own height').toBe('10px');
  expect(heights.plain, 'a box that sets nothing has the kit’s').toBe('22px');
  expect(heights.plainBand).toBe('22px');
});
