/**
 * @file   showcase/blockMontage.ts
 * @brief  One montage of a block's pictures at one window: the pictures side by side with a caption each, for a person to
 *         look over before opening every picture at full size (K364).
 *
 * Responsibility: `montage(browser, folder, entries, file)` writes an HTML page of the pictures of `entries` (each a picture of
 *                 `capture`, taken into a folder of its own root font) as a grid of thumbnails with the screen, the scheme and
 *                 the root font under each, opens it in a page of its own (no policy, a file) and saves the whole page as one PNG.
 *                 A picture that was not comparable has no file: its cell says so with its reason. The montage replaces no
 *                 picture: every picture is opened at full size.
 * Depends on:     @playwright/test (types), node:fs, node:path, node:url, ../src/testing/captureTake (types)
 * Used by:        ./blockShots.spec
 * Source:         new in the kit (K364); the set of pictures of K359.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { Browser } from '@playwright/test';

import type { TakeEntry } from '../src/testing/captureTake.js';

/** A picture and the root font it was taken at (the folder it is in is named for it). */
export interface Shot {
  readonly entry: TakeEntry;
  readonly rootFontPx: number;
}

const THUMB = 360;
const COLUMNS = 5;

// The text of a caption is the project's own names, never markup.
const text = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function cell(shot: Shot): string {
  const { entry, rootFontPx } = shot;
  const caption = text(`${entry.screen} · ${entry.scheme} · ${String(rootFontPx)} px`);
  if (entry.notComparable !== undefined) {
    return `<figure><p class="none">${text(entry.notComparable)}</p><figcaption>${caption}</figcaption></figure>`;
  }
  return `<figure><img src="${String(rootFontPx)}px/${encodeURIComponent(entry.file)}" width="${String(THUMB)}" alt=""><figcaption>${caption}</figcaption></figure>`;
}

/** Writes `<folder>/<file>.html` and `<folder>/<file>.png`; the page's pictures are read from `<folder>/<px>px/`. */
export async function montage(
  browser: Browser,
  folder: string,
  shots: readonly Shot[],
  file: string,
): Promise<void> {
  const html = `<!doctype html><meta charset="utf-8"><title>${text(file)}</title>
<style>
body{margin:0;padding:8px;background:#777;font:12px/1.3 sans-serif;color:#000}
main{display:grid;grid-template-columns:repeat(${String(COLUMNS)},${String(THUMB)}px);gap:8px}
figure{margin:0;background:#fff;padding:4px}
img{display:block;height:auto}
.none{margin:0;padding:8px;color:#a00;min-height:60px}
figcaption{padding-top:2px;overflow-wrap:anywhere}
</style><main>${shots.map(cell).join('')}</main>`;
  const page = join(folder, `${file}.html`);
  writeFileSync(page, html);
  const view = await browser.newPage({
    viewport: { width: COLUMNS * (THUMB + 8) + 24, height: 800 },
  });
  try {
    await view.goto(pathToFileURL(page).href);
    await view.waitForFunction(() => [...document.images].every((i) => i.complete));
    await view.screenshot({ path: join(folder, `${file}.png`), fullPage: true });
  } finally {
    await view.close();
  }
}
