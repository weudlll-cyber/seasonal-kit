/**
 * @file   src/testing/play.ts
 * @brief  sk-play: a game's demo match played in every role and window, watched all the way through
 *         (K171, K172). The game's own browser test calls it.
 *
 * Responsibility: `playMatch(browser, script, options)` opens one context for each role in each
 *                 window of the set (`day`, or `night`; `SK_PLAY_SET`, a part of it by
 *                 `SK_PLAY_PART`), with animations on and the window's pixel ratio and font size,
 *                 lets the script open each role, follows the match the script starts (./playLoop) and
 *                 writes `index.html`, `summary.md` and `findings.json` into the run's folder. That
 *                 is `SK_PLAY_OUT`, else the game's own folder from its config (./gameConfig, since
 *                 v0.63.1: no shared default), which also gives the port the run measures; `playOutFolder(options)`
 *                 answers that rule for a game that needs the folder itself (K315); before
 *                 anything is measured the server's build badge must name the game and commit under
 *                 test (./serverBuild). A new run deletes the previous one's pictures and keeps
 *                 its findings (`history/`, ./playCompare), and only a folder sk-play made (it carries
 *                 `.sk-play`) or an empty one is ever touched. Each run is compared with the previous
 *                 one of the same branch (since v0.63.0; `SK_PLAY_AGAINST` names another branch,
 *                 `SK_PLAY_BY=family` matches by family, K316): it writes `compare.md` and
 *                 `previous-findings.json`, prints the table, and, once everything is written, throws
 *                 where there is a NEW finding. With `options.screens` (K319, ./playRecorder) it also writes
 *                 `recordings/` for the screen bench, and throws for one it refused once the reports are written.
 * Depends on:     ./compareFolder, ./gameConfig, ./playCompare, ./playLoop, ./playPage,
 *                 ./playProbe, ./playRecorder, ./playWindows, ./serverBuild; node:fs, node:path;
 *                 @playwright/test (types)
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { Browser, BrowserContext, BrowserContextOptions, Page } from '@playwright/test';

import { checkedGame } from './compareFolder.js';
import { baseUrlOf, gameConfig, type GameConfig } from './gameConfig.js';
import {
  basisOf,
  branchOf,
  compareRuns,
  compareText,
  HISTORY,
  matchOf,
  runsIn,
  viewerKey,
  type Comparison,
  type Known,
  type PictureLink,
  type Run,
} from './playCompare.js';
import {
  playLoop,
  TIMING,
  type Clock,
  type Finding,
  type PlayRecord,
  type Timing,
  type Viewer,
} from './playLoop.js';
import { playPage, playSummary, REPORT_CSS, REPORT_SHEET } from './playPage.js';
import { createRecorder, type Recorder, type ScreenRecorder } from './playRecorder.js';
import { viewerOf, type PlayDeclared } from './playProbe.js';
import { playWindows, windowName, type PlayWindow } from './playWindows.js';
import { checkServerBuild, headCommit } from './serverBuild.js';

// The pages of the first window, by role: what the script starts and reads the match with.
export type PlayPages = Readonly<Record<string, Page>>;

export interface PlayRole {
  readonly name: string;
  // Signs the role in and brings it to the demo match's lobby (a game's own server and stand-in).
  open(page: Page, window: PlayWindow): Promise<void>;
}

export interface PlayScript {
  // The game's name: letters, digits and "-".
  readonly game: string;
  // Host, player, player out, spectator.
  readonly roles: readonly PlayRole[];
  // The phases the match goes through, in order, lobby to final result; the last one ends it.
  readonly phases: readonly string[];
  // Starts the demo match: called once every role is open and the lobby has been looked at.
  start(pages: PlayPages): Promise<void>;
  // The phase the match is in now, as one of `phases`.
  phase(pages: PlayPages): Promise<string>;
  readonly declared?: PlayDeclared;
}

export interface PlayOptions {
  readonly windows?: readonly PlayWindow[];
  // The options of every context, a `baseURL` for one.
  readonly context?: BrowserContextOptions;
  readonly out?: string;
  readonly timing?: Partial<Timing>;
  // The game's port and folder; left out, read from the game's package.json.
  readonly config?: GameConfig;
  // The game's own lines under the report's table in `summary.md`, such as the night's random seed
  // (since v0.65.1); asked once, when the match is over, so also a run with new findings has them.
  readonly summaryLines?: () => readonly string[];
  // The screens the bench may draw later (K319): written to `recordings/` of the run's folder. Left out, nothing is.
  readonly screens?: ScreenRecorder;
}

export interface PlayResult {
  readonly folder: string;
  readonly findings: readonly Finding[];
}

const MARKER = '.sk-play';

// The report's `summary.md`, the game's own lines under the table's (PlayOptions.summaryLines).
function summaryOf(game: string, record: PlayRecord, own: readonly string[] = []): string {
  const table = playSummary(game, record);
  return own.length === 0 ? table : `${table}\n${own.join('\n')}\n`;
}

const env = (name: string): string | undefined => process.env[name] || undefined;

// The folder a run writes into, resolved: the caller's `out`, else `SK_PLAY_OUT`, else the game's own folder from its
// config (K315). The one rule: a game that needs the folder before or after the match (to read the report, to upload it)
// asks here instead of copying it.
export function playOutFolder(options: Pick<PlayOptions, 'out' | 'config'> = {}): string {
  return resolve(options.out ?? env('SK_PLAY_OUT') ?? (options.config ?? gameConfig()).folder);
}

// The run's folder, empty but for the earlier runs' findings: the previous run's report is deleted,
// a folder of somebody else is refused.
export function playFolder(game: string, out: string): string {
  checkedGame(game);
  const folder = resolve(out);
  if (existsSync(folder)) {
    if (readdirSync(folder).length > 0 && !existsSync(join(folder, MARKER))) {
      throw new Error(`${folder} is not empty and was not made by sk-play: nothing is deleted`);
    }
    for (const entry of readdirSync(folder).filter((name) => name !== HISTORY)) {
      rmSync(join(folder, entry), { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    }
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, MARKER), `${game} ${new Date().toISOString().slice(0, 10)}\n`);
  return folder;
}

const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
};

async function openRole(
  context: BrowserContext,
  role: PlayRole,
  window: PlayWindow,
): Promise<Page> {
  const page = await context.newPage();
  if (window.font !== undefined) {
    // The browser's own font setting, as a player sets it; the page's styles are not touched.
    const session = await context.newCDPSession(page);
    await session.send('Page.enable');
    await session.send('Page.setFontSizes', { fontSizes: { standard: window.font } });
  }
  await role.open(page, window);
  return page;
}

interface Opened {
  readonly viewers: Viewer[];
  readonly pages: Record<string, Page>;
}

async function openAll(
  browser: Browser,
  script: PlayScript,
  options: PlayOptions & { readonly config: GameConfig; readonly recorder?: Recorder },
  contexts: BrowserContext[],
): Promise<Opened> {
  // The badge names the repository's game; a script may name one of its matches.
  const under = { game: options.config.game, commit: headCommit() };
  const windows = options.windows ?? playWindows(env('SK_PLAY_SET') ?? 'day', env('SK_PLAY_PART'));
  const opened: Opened = { viewers: [], pages: {} };
  for (const window of windows) {
    for (const role of script.roles) {
      const context = await browser.newContext({
        ...options.context,
        viewport: { width: window.width, height: window.height },
        // The window's own ratio: its pictures have the pixels the player's screen has.
        deviceScaleFactor: window.scale ?? 1,
        reducedMotion: 'no-preference',
      });
      contexts.push(context);
      const page = await openRole(context, role, window);
      // Once, with the first page open and before anything is measured: whose server is this?
      if (opened.viewers.length === 0) await checkServerBuild(page, under);
      opened.pages[role.name] ??= page;
      const at = { role: role.name, window: windowName(window) };
      const viewer = viewerOf(page, at, script.declared);
      // The game's recorder reads the page at the lobby and at every change of phase, nowhere else (K319).
      const { recorder } = options;
      opened.viewers.push(
        recorder === undefined
          ? viewer
          : { ...viewer, visit: () => recorder.visit(page, at.window) },
      );
    }
  }
  return opened;
}

// The pictures the comparison links: every finding taken while something moved, and every NEW one.
function picturesOf(
  folder: string,
  found: ReadonlyMap<Known, Buffer>,
  comparison: Comparison,
): PictureLink {
  const { new: fresh, moving } = comparison;
  const linked = new Map(
    [...fresh, ...moving.new, ...moving.stayed].map((f, i) => [f, `compare/${String(i + 1)}.jpg`]),
  );
  mkdirSync(join(folder, 'compare'), { recursive: true });
  for (const [f, file] of linked) {
    const picture = found.get(f);
    if (picture !== undefined) writeFileSync(join(folder, file), picture);
  }
  return (f) => linked.get(f);
}

// Writes the comparison with the previous run of this branch, keeps this one for the next, and says
// what is new.
function compare(folder: string, run: Run, found: ReadonlyMap<Known, Buffer>): void {
  const branch = branchOf(process.cwd());
  const runs = runsIn(folder, branch);
  // The run to compare with: this branch's last, or another branch's (`SK_PLAY_AGAINST`, K316), matched by
  // place or by family (`SK_PLAY_BY`); this run is kept under this branch either way.
  const against = env('SK_PLAY_AGAINST') ?? branch;
  const by = matchOf(env('SK_PLAY_BY'));
  const last = runsIn(folder, against).last();
  const comparison = compareRuns(last ?? run, run, by);
  const link = last === undefined ? undefined : picturesOf(folder, found, comparison);
  const text = compareText(comparison, basisOf(branch, against, by), last !== undefined, link);
  writeFileSync(join(folder, 'compare.md'), text);
  if (last !== undefined) {
    writeFileSync(join(folder, 'previous-findings.json'), JSON.stringify(last.findings, null, 2));
  }
  runs.keep(run);
  process.stdout.write(`${text}\n`);
  const [rest, moving] = [comparison.new.length, comparison.moving.new.length];
  if (rest + moving > 0) {
    throw new Error(
      `sk-play: ${String(rest)} new finding(s) at rest and ${String(moving)} while something moved, see ${join(folder, 'compare.md')}`,
    );
  }
}

export async function playMatch(
  browser: Browser,
  script: PlayScript,
  options: PlayOptions = {},
): Promise<PlayResult> {
  if (script.roles.length === 0 || script.phases.length === 0) {
    throw new Error('a play script names at least one role and one phase');
  }
  const config = options.config ?? gameConfig();
  const baseURL = baseUrlOf(config, options.context?.baseURL);
  const folder = playFolder(script.game, playOutFolder({ ...options, config }));
  // Off unless the game registers screens (K319): no recorder, no `visit`, nothing read.
  const recorder =
    options.screens === undefined || Object.keys(options.screens.screens).length === 0
      ? undefined
      : createRecorder(folder, options.screens);
  const at = {
    ...options,
    config,
    context: { ...options.context, baseURL },
    ...(recorder === undefined ? {} : { recorder }),
  };
  const contexts: BrowserContext[] = [];
  try {
    const { viewers, pages } = await openAll(browser, script, at, contexts);
    const match = {
      phases: script.phases,
      start: () => script.start(pages),
      phase: () => script.phase(pages),
    };
    const record = await playLoop(viewers, match, { ...TIMING, ...options.timing }, realClock);
    writeFileSync(join(folder, 'index.html'), playPage(script.game, record));
    writeFileSync(join(folder, REPORT_SHEET), REPORT_CSS);
    const own = options.summaryLines?.();
    writeFileSync(join(folder, 'summary.md'), summaryOf(script.game, record, own));
    // The findings without their pictures, for a script to read.
    const found = new Map(
      record.findings.map(({ picture, ...finding }): [Known, Buffer] => [finding, picture]),
    );
    const plain = [...found.keys()];
    writeFileSync(join(folder, 'findings.json'), JSON.stringify(plain, null, 2));
    const watched = viewers.map(viewerKey);
    // A recording that was refused (a secret, a wrong shape) is said once the reports are written.
    recorder?.assertClean();
    compare(folder, { watched, phases: record.phases, findings: plain }, found);
    return { folder, findings: record.findings };
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}
