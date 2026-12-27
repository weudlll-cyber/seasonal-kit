/**
 * @file   showcase/play.spec.ts
 * @brief  sk-play end to end in a real browser (v0.61.0, K172): a small fake match on the kit's
 *         showcase, played by two roles in two windows.
 *
 * Responsibility: every role in every window starts on the sweep's list screen, where a script
 *                 plays a match: lobby, round, final. A part moves in the round, and late in it a
 *                 line is cut. sk-play must find the cut line soon after its time, take the phase
 *                 pictures and a frame sequence, write the report with every picture at the
 *                 window's full size, and leave a scrolled box where the match had it. The report
 *                 goes to a folder of this test's own, deleted at the end.
 * Depends on:     @playwright/test, ../src/testing/play, the showcase's sweep page
 * Source:         new in the kit.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { Page } from '@playwright/test';

import { playMatch, type PlayScript } from '../src/testing/play.js';

import { expect, test } from './csp.js';

// sk-compare and sk-play drive Chromium (they open their own contexts and set the root font by CDP), so
// the nightly Firefox and WebKit runs (browsers.yml) leave this file out.
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'sk-compare and sk-play are Chromium tools',
);

// The fake match in the page: the phase on <html>, a part that moves, and a line that is cut late.
function runMatch(times: {
  readonly move: number;
  readonly fault: number;
  readonly end: number;
}): void {
  const phase = (name: string): void => {
    document.documentElement.dataset['skPhase'] = name;
  };
  const box = (style: string, words: string): HTMLElement => {
    const made = document.createElement('div');
    made.style.cssText = style;
    made.textContent = words;
    document.body.prepend(made);
    return made;
  };
  phase('round');
  // It keeps moving to the match's end: a busy machine may look seconds apart.
  setTimeout(() => {
    box('width:40px;height:40px;background:#c60', '').setAttribute('data-sk-motion', '');
  }, times.move);
  setTimeout(() => {
    box('height:10px;overflow:hidden;font-size:20px', 'the last line of the feed').setAttribute(
      'data-testid',
      'feed',
    );
  }, times.fault);
  setTimeout(() => {
    phase('final');
  }, times.end);
}

// When the match moves a part, cuts a line and ends, in ms: the page runs them, the checks derive their bounds.
const TIMES = { move: 500, fault: 1500, end: 3000 } as const;
const FAULT_MS = TIMES.fault;
const PROBE_MS = 1000;

// The folder `SK_PLAY_OUT` names (the played-match workflow's, which keeps it), else one of its own.
const given = process.env['SK_PLAY_OUT'] ?? '';
let out = given;
test.beforeAll(() => {
  if (given === '') out = join(mkdtempSync(join(tmpdir(), 'sk-play-spec-')), 'run');
});
test.afterAll(() => {
  // `out` stays empty when the file is skipped (beforeAll does not run, afterAll does): `join('', '..')`
  // would then be the folder above the repository.
  if (given === '' && out !== '') rmSync(join(out, '..'), { recursive: true, force: true });
});

// One role on the sweep's list screen, with a scrolled box whose place the probe must not change.
async function openScreen(page: Page): Promise<void> {
  await page.goto('/sweep/?screen=list');
  await page.locator('#root > *').first().waitFor();
  await page.evaluate(() => {
    document.documentElement.dataset['skPhase'] = 'lobby';
    const list = document.createElement('div');
    list.id = 'scrolled';
    list.dataset['skScrolls'] = 'true';
    list.style.cssText = 'height:40px;overflow:auto;border-bottom:8px solid';
    list.innerHTML = '<div>one</div><div>two</div><div>three</div><div>four</div>';
    document.body.append(list);
    list.scrollTop = 20;
  });
}

// The fake match as a game's play script gives it; `scrolled` collects where the boxes stand.
function fakeScript(scrolled: Set<number>): PlayScript {
  const pages: Page[] = [];
  return {
    game: 'demo',
    phases: ['lobby', 'round', 'final'],
    roles: ['host', 'player'].map((name) => ({
      name,
      open: async (on: Page) => {
        pages.push(on);
        await openScreen(on);
      },
    })),
    start: async () => {
      await Promise.all(pages.map((p) => p.evaluate(runMatch, TIMES)));
    },
    // Read while the probe passes go on: where each page's scrolled box stands goes with the phase.
    phase: async (by) => {
      for (const p of pages) {
        scrolled.add(await p.evaluate(() => document.getElementById('scrolled')?.scrollTop ?? -1));
      }
      return (await by['host']?.evaluate(() => document.documentElement.dataset['skPhase'])) ?? '';
    },
  };
}

// The report as a reader opens it: its order, and every picture at the window's own pixels.
async function checkReport(page: Page): Promise<void> {
  await page.goto(pathToFileURL(join(out, 'index.html')).href);
  const lists = [/^Findings at rest/, /^While something moved/];
  await expect(page.locator('h2')).toHaveText([...lists, 'lobby', 'round', 'final']);
  await expect(page.locator('figcaption', { hasText: 'motion' }).first()).toBeAttached();
  const widths = await page.locator('img').evaluateAll(async (images) => {
    const all = images as HTMLImageElement[];
    await Promise.all(
      all.map((image) => {
        image.loading = 'eager';
        return image.decode();
      }),
    );
    return [...new Set(all.map((image) => image.naturalWidth))].sort();
  });
  expect(widths).toEqual([1920, 390]);
  expect(readFileSync(join(out, 'summary.md'), 'utf8')).toContain('| 390x844 |');
}

test('a fake match is followed to its end and every finding and picture reported', async ({
  browser,
  baseURL,
  page,
}) => {
  test.setTimeout(120_000);
  const scrolled = new Set<number>();
  const result = await playMatch(browser, fakeScript(scrolled), {
    out,
    context: { baseURL: baseURL ?? '' },
    // The showcase's own port; its build carries the badge (./vite.config.ts, `demo`).
    config: { game: 'demo', port: Number(new URL(baseURL ?? '').port), folder: join(out, 'own') },
    windows: [
      { width: 1280, height: 630, scale: 1.5, font: 24 },
      { width: 390, height: 844 },
    ],
    timing: { probeMs: PROBE_MS, tickMs: 200, holdMs: 400, endMs: 600 },
  });
  const cut = result.findings.filter((f) => f.kind === 'cut' && f.what.includes('[feed]'));
  // Once for each role in each window.
  expect(cut.map((f) => `${f.role} ${f.window}`).sort()).toEqual([
    'host 1280x630 @1.5 24px',
    'host 390x844',
    'player 1280x630 @1.5 24px',
    'player 390x844',
  ]);
  for (const found of cut) {
    // A finding carries the time its pass began, and a pass lets the page go on between its parts: the
    // line may come while it runs.
    expect(found.at).toBeGreaterThanOrEqual(FAULT_MS - PROBE_MS);
    // Within one probe's gap of its time, and the time a pass and the pictures of four viewers
    // take on a busy machine.
    expect(found.at).toBeLessThanOrEqual(FAULT_MS + PROBE_MS + TIMES.end);
  }
  expect(result.findings.filter((f) => f.kind === 'match').map((f) => f.what)).toEqual([]);
  // The probe scrolls nothing: the box stands where the match had it in every look.
  expect([...scrolled]).toEqual([20]);
  await checkReport(page);
});
