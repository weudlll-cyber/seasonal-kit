/**
 * @file   showcase/benchRecorder.spec.ts
 * @brief  The bench's game recorder end to end: a played match records two screens, the bench draws them from the recordings,
 *         and the pictures are the live screens' bytes (K319, BACKLOG 306).
 *
 * Responsibility: `playMatch` plays the fixture game (`?screen=fixture-game`, ./bench/fixtureGame.tsx: a lobby, a round and a
 *                 final that shows the round's screen again) with its recorder registered (./bench/fixtureRecorder.ts).
 *                 The run's folder then holds `recordings/` with one file for each screen and window: two, since the final's
 *                 screen is the round's unchanged (de-duplicated by content). Each parses (`parseRecording`), holds the
 *                 players as "Player 1" and "Player 2" and none of the real names, and the files stand next to the report.
 *                 Then the bench (`?screen=bench&recording=inline`, the recording handed to the page before it loads) draws each
 *                 recording and `capture` takes it at the six scales of the own-row specs (1, 1.25, 1.5, 2, 2.5, 2.625) at
 *                 1280 x 630 in light, and the live screen's pictures are the same bytes. A match whose game registers no
 *                 screens writes no `recordings/` at all.
 * Depends on:     @playwright/test, ../src/testing, ./bench/fixtureRecorder, ./captureScreens, ./ownHeldShared
 * Source:         new in the kit (K319).
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import { capture, parseRecording, playMatch, type PlayScript } from '../src/testing/index.js';
import { FIXTURE_RECORDER } from './bench/fixtureRecorder.js';
import { screen } from './captureScreens.js';
import { expect, test } from './csp.js';
import { SCALES } from './ownHeldShared.js';

// sk-play and capture drive Chromium (they open their own contexts and set the pixel ratio by CDP).
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'sk-play and capture are Chromium tools',
);

const WINDOW = { width: 1280, height: 630, scale: 1.5 } as const;
const SIZES = SCALES.map((scale) => ({ width: 1280, height: 630, scale }));

// The fixture game's match: the page's own `fixture-phase` event moves the phase, as a game's store would.
function script(): PlayScript {
  const pages: Page[] = [];
  return {
    game: 'demo',
    phases: ['lobby', 'round', 'final'],
    roles: [
      {
        name: 'host',
        open: async (page) => {
          pages.push(page);
          await page.goto('/?screen=fixture-game&theme=light');
          await page.locator('#root > *').first().waitFor();
        },
      },
    ],
    start: async () => {
      await Promise.all(
        pages.map((p) =>
          p.evaluate(() => {
            const to = (phase: string, ms: number): void => {
              setTimeout(() => {
                document.dispatchEvent(new CustomEvent('fixture-phase', { detail: phase }));
              }, ms);
            };
            to('round', 300);
            to('final', 1800);
          }),
        ),
      );
    },
    phase: async (by) =>
      (await by['host']?.evaluate(() => document.documentElement.dataset['skPhase'])) ?? '',
  };
}

const run = (baseURL: string, out: string, screens?: typeof FIXTURE_RECORDER) => ({
  out,
  context: { baseURL },
  config: { game: 'demo', port: Number(new URL(baseURL).port), folder: join(out, 'own') },
  windows: [WINDOW],
  timing: { probeMs: 1000, tickMs: 200, holdMs: 400, endMs: 600 },
  ...(screens === undefined ? {} : { screens }),
});

let folder = '';
test.beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'sk-bench-recorder-'));
});
test.afterAll(() => {
  if (folder !== '') rmSync(folder, { recursive: true, force: true });
});

test('a match that registers no screens writes no recordings', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const out = join(folder, 'plain');
  await playMatch(browser, script(), run(baseURL ?? '', out));
  expect(existsSync(join(out, 'index.html'))).toBe(true);
  expect(existsSync(join(out, 'recordings'))).toBe(false);
});

test('a played match records two screens, and the bench draws each as the live screen is drawn', async ({
  browser,
  baseURL,
  page,
}, info) => {
  test.setTimeout(10 * 60_000);
  const out = join(folder, 'recorded');
  await playMatch(browser, script(), run(baseURL ?? '', out, FIXTURE_RECORDER));

  // One file for each screen: the final's screen is the round's, unchanged, so it is no third file.
  const names = readdirSync(join(out, 'recordings')).sort();
  expect(names.map((n) => n.replace(/-[0-9a-f]{12}\.json$/, ''))).toEqual([
    'fixture-lobby@1280x630__1.5',
    'fixture-round@1280x630__1.5',
  ]);
  const texts = names.map((n) => readFileSync(join(out, 'recordings', n), 'utf8'));
  for (const text of texts) {
    expect(text).not.toContain('Alice');
    expect(text).not.toContain('Bob');
    expect(text).toContain('Player 1');
    expect(text).toContain('Player 2');
    expect(parseRecording(JSON.parse(text)).version).toBe(1);
  }

  const lives = { 'fixture-lobby': 'lobby', 'fixture-round': 'round' } as const;
  for (const text of texts) {
    const recording = parseRecording(JSON.parse(text));
    const live = lives[recording.screen as keyof typeof lives];
    // The recording reaches the bench's page before it loads: no request, no file read there.
    await page.addInitScript((json: string) => {
      Reflect.set(globalThis, '__skBenchRecording', JSON.parse(json));
    }, text);
    const dirs = {
      live: join(info.outputPath('take'), `${live}-live`),
      bench: join(info.outputPath('take'), `${live}-bench`),
    };
    const options = { sizes: SIZES, schemes: ['light'] as const };
    const seen = await capture(page, [screen(live, `/?screen=fixture-game&phase=${live}`)], {
      ...options,
      out: dirs.live,
    });
    const drawn = await capture(page, [screen(live, '/?screen=bench&recording=inline')], {
      ...options,
      out: dirs.bench,
    });
    expect(seen).toHaveLength(SIZES.length);
    expect(drawn.map((e) => e.file)).toEqual(seen.map((e) => e.file));
    for (const e of [...seen, ...drawn]) expect(e.notComparable, e.file).toBeUndefined();
    for (const { file } of seen) {
      const same = readFileSync(join(dirs.live, file)).equals(readFileSync(join(dirs.bench, file)));
      expect(
        same,
        `${recording.screen} ${file}: the bench's picture differs from the live screen's`,
      ).toBe(true);
    }
  }
});
