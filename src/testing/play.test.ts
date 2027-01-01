// @vitest-environment jsdom
/**
 * @file   src/testing/play.test.ts
 * @brief  sk-play's window sets, output folder, report page and run, with a fake browser (K172).
 *
 * Responsibility: the day and night sets and their parts; a new run deletes the previous output and
 *                 a folder sk-play did not make is refused; the page has the findings first, then
 *                 the phase pictures by phase, role and window, with the game's words escaped; the
 *                 summary counts per window; `playMatch` opens every role in every window with
 *                 animations on, the window's ratio and font, and closes them; the page's
 *                 scrollbars are noted. In a real browser: showcase/play.spec.ts.
 * Depends on:     vitest, ./play, ./playPage, ./playProbe, ./playWindows; node:fs
 * Source:         new in the kit.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { Browser, Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FIT_PENDING } from '../refit.js';
import { playFolder, playMatch, playOutFolder, type PlayScript } from './play.js';
import { branchOf } from './playCompare.js';
import type { PlayRecord } from './playLoop.js';
import { costLine, playPage, playSummary } from './playPage.js';
import { findingsOf, scrollbars } from './playProbe.js';
import { PLAY_DAY, PLAY_NIGHT, playWindows, windowName } from './playWindows.js';
import { headCommit } from './serverBuild.js';
import { finished } from './probe.js';
import { BASE } from './probeBase.js';

let base = '';
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-play-test-'));
  const own = { game: 'demo', port: 4317, folder: join(base, 'own') };
  vi.stubEnv('SK_GAME_CONFIG', JSON.stringify(own));
});
afterEach(() => {
  rmSync(base, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

describe('the windows', () => {
  it('are the owner’s two and the phone by day, more and two large fonts by night', () => {
    expect(PLAY_DAY.map(windowName)).toEqual(['1280x630 @1.5', '1279x663 @1.5', '390x844']);
    expect(PLAY_NIGHT).toHaveLength(13);
    expect(PLAY_NIGHT.map(windowName)).toContain('1279x663 @1.5 32px');
    expect(playWindows('day', undefined)).toEqual(PLAY_DAY);
    expect(() => playWindows('dusk', undefined)).toThrow('not "day" or "night"');
  });

  it('are split in parts that together hold each once', () => {
    const parts = ['1/2', '2/2'].flatMap((part) => playWindows('night', part));
    expect(parts.map(windowName).sort()).toEqual(PLAY_NIGHT.map(windowName).sort());
  });
});

describe('the folder a run writes into (K315)', () => {
  it('is the caller’s out, else SK_PLAY_OUT, else the game’s own folder from its config', () => {
    expect(playOutFolder()).toBe(join(base, 'own'));
    vi.stubEnv('SK_PLAY_OUT', join(base, 'env'));
    expect(playOutFolder()).toBe(join(base, 'env'));
    expect(playOutFolder({ out: join(base, 'asked') })).toBe(join(base, 'asked'));
  });

  it('is made absolute, and takes the config it is given instead of reading the game’s', () => {
    expect(playOutFolder({ out: 'relative' })).toBe(resolve('relative'));
    const config = { game: 'other', port: 1, folder: join(base, 'given') };
    expect(playOutFolder({ config })).toBe(join(base, 'given'));
  });

  it('is the folder playMatch writes into', () => {
    vi.stubEnv('SK_PLAY_OUT', join(base, 'same'));
    expect(playFolder('demo', playOutFolder())).toBe(join(base, 'same'));
  });
});

describe('the run’s folder', () => {
  it('deletes the previous run’s output', () => {
    const out = join(base, 'out');
    playFolder('demo', out);
    writeFileSync(join(out, 'index.html'), 'old');
    playFolder('demo', out);
    expect(existsSync(join(out, 'index.html'))).toBe(false);
    expect(existsSync(join(out, '.sk-play'))).toBe(true);
  });

  it('refuses a folder sk-play did not make, and deletes nothing in it', () => {
    const out = join(base, 'mine');
    mkdirSync(out);
    writeFileSync(join(out, 'notes.txt'), 'mine');
    expect(() => playFolder('demo', out)).toThrow('not made by sk-play');
    expect(readFileSync(join(out, 'notes.txt'), 'utf8')).toBe('mine');
  });
});

const picture = Buffer.from('jpeg');
const finding = (over: Partial<PlayRecord['findings'][number]>) => ({
  role: 'host',
  window: '390x844',
  phase: 'round',
  at: 65_000,
  kind: 'cut',
  what: 'li "<b>x</b>"',
  moving: false,
  picture,
  ...over,
});

const record: PlayRecord = {
  findings: [finding({ what: 'glide', moving: true }), finding({})],
  pictures: ['lobby', 'round'].flatMap((phase) =>
    (['change', 'end'] as const).map((when) => ({
      role: 'host',
      window: '390x844',
      phase,
      when,
      at: 1000,
      picture,
    })),
  ),
  frames: [{ role: 'host', window: '390x844', phase: 'round', at: 2000, pictures: [picture] }],
  costs: [
    { window: '390x844', ms: 10, total: 30, slowest: 'isCut 4 ms' },
    { window: '390x844', ms: 70, total: 120, slowest: 'overlaps 60 ms' },
  ],
  phases: ['lobby', 'round'],
};

describe('the picture page', () => {
  const page = playPage('demo', record);

  it('has the findings first, those at rest before those only while moving', () => {
    expect(page.indexOf('Findings at rest (1)')).toBeLessThan(
      page.indexOf('While something moved, for the owner’s decision (1)'),
    );
    expect(page.indexOf('While something moved')).toBeLessThan(page.indexOf('<h2>lobby</h2>'));
    expect(page.indexOf('&#60;b&#62;x')).toBeLessThan(page.indexOf('glide'));
    expect(page).toContain('1:05 · host · 390x844 · round');
    expect(page).not.toContain('<b>x</b>');
  });

  it('holds every picture itself, grouped by phase, role and window', () => {
    expect(page.indexOf('<h2>lobby</h2>')).toBeLessThan(page.indexOf('<h2>round</h2>'));
    expect(page).toContain(`data:image/jpeg;base64,${picture.toString('base64')}`);
    expect(page).toContain('390x844 · motion · 0:02');
    expect(page).not.toMatch(/src="(?!data:)/);
  });

  it('summarises the findings per window and the probe’s cost', () => {
    expect(playSummary('demo', record)).toContain('| 390x844 | 1 | 1 |');
    // A finding about the match itself stands under the match, in the summary and on the page.
    const whole = {
      ...(record.findings[0] as (typeof record.findings)[number]),
      role: 'match',
      window: 'match',
      phase: 'match',
      moving: false,
    };
    expect(playSummary('demo', { ...record, findings: [whole] })).toContain('| match | 1 | 0 |');
    expect(playPage('demo', { ...record, findings: [whole] })).toContain('1:05 · match</h3>');
    expect(costLine(record.costs)).toBe(
      'The probe: 2 passes. Longest unbroken slice of a pass: median 70 ms, worst 70 ms, 1 over 50 ms ' +
        '(slowest part: 390x844: overlaps 60 ms). A whole pass: median 120 ms, worst 120 ms.',
    );
    expect(costLine(record.costs.slice(0, 1))).toContain(
      '0 over 50 ms. A whole pass: median 30 ms',
    );
    expect(costLine([])).toBe('The probe made no pass.');
    expect(playPage('demo', { ...record, findings: [] })).toContain('<p>None.</p>');
  });
});

describe('the page’s own part', () => {
  it('notes the page’s and a box’s scrollbar', () => {
    document.body.innerHTML = '<ul style="overflow-y:auto" data-testid="feed"></ul><p></p>';
    const list = document.querySelector('ul') as HTMLElement;
    Object.defineProperty(list, 'scrollHeight', { value: 200 });
    Object.defineProperty(list, 'clientHeight', { value: 100 });
    const found = finished(scrollbars({ ...BASE, shown: () => true }));
    expect(found).toEqual(['[feed] ul has a scrollbar']);
  });

  it('turns the probe’s answer into findings', () => {
    const found = { hScroll: true, cut: ['p'], outside: [] };
    expect(findingsOf({ found: found as never, bars: ['b has a scrollbar'] })).toEqual([
      { kind: 'hScroll', what: 'the page scrolls sideways' },
      { kind: 'cut', what: 'p' },
      { kind: 'scrollbar', what: 'b has a scrollbar' },
    ]);
  });
});

// The build badge the fake server shows.
const badge = JSON.stringify({ game: 'demo', commit: headCommit().slice(0, 12) });

// A browser that answers the probe with one cut line and remembers what was asked of it.
function fakeBrowser(log: string[], cut = 'p', served = badge): Browser {
  const session = {
    send: (method: string) => {
      log.push(method);
      return Promise.resolve();
    },
  };
  const page = {
    evaluate: (what: unknown, arg?: unknown) => {
      if (typeof what === 'string') {
        return Promise.resolve({ found: { cut: [cut] }, bars: [], parts: {}, ms: 1 });
      }
      if (arg === 'sk-build') return Promise.resolve(served);
      // The fit's mark (K281) is asked for by its name: no fit is on its way.
      return Promise.resolve(arg === undefined || arg === FIT_PENDING ? false : []);
    },
    screenshot: () => Promise.resolve(picture),
  } as unknown as Page;
  return {
    newContext: (options: { reducedMotion: string; deviceScaleFactor: number }) => {
      log.push(`context ${options.reducedMotion} @${String(options.deviceScaleFactor)}`);
      return Promise.resolve({
        newPage: () => Promise.resolve(page),
        newCDPSession: () => Promise.resolve(session),
        close: () => {
          log.push('closed');
          return Promise.resolve();
        },
      });
    },
  } as unknown as Browser;
}

const script = (log: string[]): PlayScript => ({
  game: 'demo',
  roles: ['host', 'player'].map((name) => ({
    name,
    open: () => {
      log.push(`open ${name}`);
      return Promise.resolve();
    },
  })),
  phases: ['final'],
  start: (pages) => {
    log.push(`start ${Object.keys(pages).join('+')}`);
    return Promise.resolve();
  },
  phase: () => Promise.resolve('final'),
});
const timing = { tickMs: 1, endMs: 1, holdMs: 1, probeMs: 2 };

describe('playMatch', () => {
  // The table each run prints stays out of the test's output.
  beforeEach(() => {
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays every role in every window and writes the report', async () => {
    const log: string[] = [];
    vi.stubEnv('SK_PLAY_OUT', join(base, 'run'));
    const result = await playMatch(fakeBrowser(log), script(log), {
      windows: [{ width: 1280, height: 630, scale: 1.5, font: 24 }],
      timing,
    });
    expect(log.filter((l) => l === 'context no-preference @1.5')).toHaveLength(2);
    expect(log).toEqual(
      expect.arrayContaining(['Page.setFontSizes', 'open player', 'start host+player']),
    );
    expect(log.filter((l) => l === 'closed')).toHaveLength(2);
    expect(result.findings.map((f) => `${f.role} ${f.window} ${f.kind}`)).toEqual([
      'host 1280x630 @1.5 24px cut',
      'player 1280x630 @1.5 24px cut',
    ]);
    for (const file of ['index.html', 'report.css', 'summary.md', 'findings.json']) {
      expect(existsSync(join(result.folder, file))).toBe(true);
    }
    expect(readFileSync(join(result.folder, 'findings.json'), 'utf8')).not.toContain('picture');
  });

  it('puts the game’s own lines under the table in summary.md', async () => {
    const one = { windows: [{ width: 1280, height: 630 }], timing };
    const plain = await playMatch(fakeBrowser([]), script([]), { ...one, out: join(base, 'no') });
    const own = await playMatch(fakeBrowser([]), script([]), {
      ...one,
      out: join(base, 'yes'),
      summaryLines: () => ['Random seed: 4711', 'One random case'],
    });
    const summary = (folder: string) => readFileSync(join(folder, 'summary.md'), 'utf8');
    expect(summary(plain.folder)).not.toContain('Random seed');
    expect(summary(own.folder)).toContain('| 1280x630 |');
    expect(summary(own.folder).endsWith(' ms.\n\nRandom seed: 4711\nOne random case\n')).toBe(true);
  });

  it('takes the daytime set where no window is given, and refuses an empty script', async () => {
    const log: string[] = [];
    await playMatch(fakeBrowser(log), script(log), { out: join(base, 'day'), timing });
    expect(log.filter((l) => l.startsWith('open '))).toHaveLength(2 * PLAY_DAY.length);
    await expect(playMatch(fakeBrowser(log), { ...script(log), phases: [] })).rejects.toThrow(
      'at least one role and one phase',
    );
  });
});

describe('playMatch and another session (K178)', () => {
  beforeEach(() => {
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes into the game’s own folder where none is named', async () => {
    const result = await playMatch(fakeBrowser([]), script([]), { timing });
    expect(result.folder).toBe(join(base, 'own'));
  });

  it('refuses a spec on another port before anything opens', async () => {
    const log: string[] = [];
    const context = { baseURL: 'http://127.0.0.1:4400' };
    await expect(playMatch(fakeBrowser(log), script(log), { context })).rejects.toThrow(
      'fixed port is 4317',
    );
    expect(log).toEqual([]);
  });

  it('asks the server for the repository’s game, a script naming one of its matches or not', async () => {
    const match = { ...script([]), game: 'safecracker' };
    await expect(playMatch(fakeBrowser([]), match, { timing })).resolves.toBeDefined();
  });

  it('measures nothing where the server is another game’s or commit’s', async () => {
    const log: string[] = [];
    const wrong = { game: 'demo', commit: '0000000' };
    const browser = fakeBrowser(log, 'p', JSON.stringify(wrong));
    await expect(playMatch(browser, script(log), { timing })).rejects.toThrow(
      'Nothing was measured',
    );
    expect(log.filter((l) => l.startsWith('start'))).toEqual([]);
    expect(log).toContain('closed');
  });
});

describe('playMatch and the run before (K175)', () => {
  // The table each run prints stays out of the test's output.
  beforeEach(() => {
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('compares each run with the one before and fails for a new finding, its report written', async () => {
    const out = join(base, 'twice');
    const options = { out, timing, windows: [{ width: 1280, height: 630 }] };
    await playMatch(fakeBrowser([]), script([]), options);
    expect(readFileSync(join(out, 'compare.md'), 'utf8')).toContain('There is none');
    // The same match again: nothing is new, and the earlier findings lie beside the report.
    await playMatch(fakeBrowser([]), script([]), options);
    expect(readFileSync(join(out, 'compare.md'), 'utf8')).toContain('NEW 0, GONE 0, STAYED 2.');
    expect(existsSync(join(out, 'previous-findings.json'))).toBe(true);
    await expect(playMatch(fakeBrowser([], 'h1'), script([]), options)).rejects.toThrow(
      '2 new finding(s)',
    );
    expect(existsSync(join(out, 'index.html'))).toBe(true);
  });

  it('compares with the last run of another branch where SK_PLAY_AGAINST names it (K316)', async () => {
    const out = join(base, 'across');
    const options = { out, timing, windows: [{ width: 1280, height: 630 }] };
    await playMatch(fakeBrowser([]), script([]), options);
    const own = branchOf(process.cwd()).replace(/[^A-Za-z0-9._-]/g, '_');
    copyFileSync(join(out, 'history', `${own}.json`), join(out, 'history', 'nightly-branch.json')); // not master's: on master that is the run's own (K343)
    vi.stubEnv('SK_PLAY_AGAINST', 'nightly-branch');
    await playMatch(fakeBrowser([]), script([]), options);
    const text = readFileSync(join(out, 'compare.md'), 'utf8');
    expect(text).toContain('previous run of branch nightly-branch');
    expect(text).toContain('NEW 0, GONE 0, STAYED 2.');
    vi.stubEnv('SK_PLAY_AGAINST', 'nobody');
    await playMatch(fakeBrowser([]), script([]), options);
    expect(readFileSync(join(out, 'compare.md'), 'utf8')).toContain('There is none');
  });

  it('matches by family where SK_PLAY_BY says so (K316)', async () => {
    const out = join(base, 'family');
    const options = { out, timing, windows: [{ width: 1280, height: 630 }] };
    await playMatch(fakeBrowser([]), script([]), options);
    vi.stubEnv('SK_PLAY_BY', 'family');
    await playMatch(fakeBrowser([]), script([]), options);
    expect(readFileSync(join(out, 'compare.md'), 'utf8')).toContain('this branch (');
  });
});
