/**
 * @file   src/testing/playLoop.ts
 * @brief  Following one played match (K171): when to probe, when to take a picture, what to keep.
 *
 * Responsibility: `playLoop(viewers, match, timing, clock)` follows the match until its last phase
 *                 has stood for `endMs`, or `maxMs` pass (then a finding says so). Each viewer (one
 *                 role in one window) is probed before the match starts (the lobby), at every change of
 *                 phase and every `probeMs`; the
 *                 rhythm is counted from the schedule, not from the end of a pass, so a slow pass
 *                 does not stretch it. A finding is kept once per viewer, kind and place (its words
 *                 without names and numbers), with the match time of its first sight and a picture;
 *                 one seen only while something moved says so until it is seen at rest. Pictures: at
 *                 every change of phase, and at the end of each phase the last one taken before the
 *                 change (one is held per viewer, taken every `holdMs`). Where a part starts to
 *                 carry `data-sk-motion`, a short frame sequence is taken beside the loop. A phase the script names
 *                 and the match never showed is a finding. The browser is behind `Viewer` and the
 *                 time behind `Clock`, so the rhythm is tested with a fake match. A viewer's `visit` is the game recorder's (K319).
 * Depends on:     ./playPlace
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import { matchFinding, placeOf } from './playPlace.js';

export interface Seen {
  readonly kind: string;
  readonly what: string;
}

export interface Look {
  readonly findings: readonly Seen[];
  // True where something moved while the page was measured: the game's mark `data-sk-motion`, or an
  // animation or transition that ends.
  readonly moving: boolean;
  // The page as it moved, taken before the measurement; a look at rest has none.
  readonly picture?: Buffer;
  // The longest the measurement held the page's thread at once, and what each check took, in ms.
  readonly ms: number;
  readonly parts: Readonly<Record<string, number>>;
}

export interface Viewer {
  readonly role: string;
  readonly window: string;
  look(): Promise<Look>;
  picture(): Promise<Buffer>;
  moves(): Promise<boolean>; // true while a part is marked moving (`data-sk-motion`)
  // The game recorder's read (K319): at the lobby and at every change of phase, after the picture, never between.
  visit?(phase: string): Promise<void>;
}

export interface Match {
  // Starts the match: called once the lobby has been pictured and probed.
  start(): Promise<void>;
  // The phase the match is in now.
  phase(): Promise<string>;
  // The phases the game names, in order; the last one ends the match.
  readonly phases: readonly string[];
}

export interface Timing {
  readonly probeMs: number;
  readonly tickMs: number;
  readonly holdMs: number;
  readonly endMs: number;
  readonly maxMs: number;
}

// What a slice of the probe may hold the page for, in ms: the page is answered at least this often, and a
// check that holds it longer is listed as slow (./playPage).
export const SLICE_BUDGET_MS = 50;

export const TIMING: Timing = {
  probeMs: 5000,
  tickMs: 500,
  holdMs: 1000,
  endMs: 5000,
  maxMs: 900_000,
};

export interface Clock {
  now(): number;
  sleep(ms: number): Promise<void>;
}

interface At {
  readonly role: string;
  readonly window: string;
  readonly phase: string;
  // ms since the match started.
  readonly at: number;
}

export interface Finding extends At, Seen {
  readonly moving: boolean;
  readonly picture: Buffer;
}

interface PhasePicture extends At {
  readonly when: 'change' | 'end';
  readonly picture: Buffer;
}

interface Frames extends At {
  readonly pictures: readonly Buffer[];
}

export interface Cost {
  readonly window: string;
  // The longest slice of the pass, and all its checks together.
  readonly ms: number;
  readonly total: number;
  readonly slowest: string;
}

export interface PlayRecord {
  readonly findings: Finding[];
  readonly pictures: PhasePicture[];
  readonly frames: Frames[];
  readonly costs: Cost[];
  readonly phases: string[];
}

const FRAMES = 6;
const FRAME_GAP_MS = 150;

const slowest = (parts: Readonly<Record<string, number>>): string => {
  const [top] = Object.entries(parts).sort((a, b) => b[1] - a[1]);
  return top === undefined ? '' : `${top[0]} ${top[1].toFixed(0)} ms`;
};

interface Watch {
  readonly viewer: Viewer;
  held: { picture: Buffer; at: number } | undefined;
  moving: boolean;
  // The finding's index in the record, by kind and place.
  readonly known: Map<string, number>;
}

interface State {
  readonly record: PlayRecord;
  readonly watches: readonly Watch[];
  readonly clock: Clock;
  // When the match was started; the lobby's look comes before it and is at 0.
  start: number;
  phase: string;
  // The frame sequences still being taken: they never hold up the probe's rhythm.
  readonly running: Promise<void>[];
}

const since = (s: State): number => s.clock.now() - s.start;

const where = (s: State, w: Watch, at = since(s)): At => ({
  role: w.viewer.role,
  window: w.viewer.window,
  phase: s.phase,
  at,
});

async function probeOne(s: State, w: Watch): Promise<void> {
  const at = since(s);
  const look = await w.viewer.look();
  const total = Object.values(look.parts).reduce((sum, ms) => sum + ms, 0);
  s.record.costs.push({
    window: w.viewer.window,
    ms: look.ms,
    total,
    slowest: slowest(look.parts),
  });
  let shot = look.picture;
  for (const seen of look.findings) {
    const key = `${seen.kind}|${placeOf(seen.what)}`;
    const index = w.known.get(key);
    const earlier = index === undefined ? undefined : s.record.findings[index];
    // Kept once; a sighting at rest replaces one taken while something moved, picture and all.
    if (earlier !== undefined && !(earlier.moving && !look.moving)) continue;
    shot ??= await w.viewer.picture();
    const found = { ...where(s, w, at), ...seen, moving: look.moving, picture: shot };
    if (index === undefined) w.known.set(key, s.record.findings.push(found) - 1);
    else s.record.findings[index] = found;
  }
}

const probeAll = async (s: State): Promise<void> => {
  await Promise.all(s.watches.map((w) => probeOne(s, w)));
};

async function holdAll(s: State): Promise<void> {
  await Promise.all(
    s.watches.map(async (w) => {
      w.held = { picture: await w.viewer.picture(), at: since(s) };
    }),
  );
}

function keepEnds(s: State): void {
  for (const w of s.watches) {
    if (w.held === undefined) continue;
    const { picture, at } = w.held;
    s.record.pictures.push({ ...where(s, w, at), when: 'end', picture });
  }
}

async function enter(s: State, phase: string): Promise<void> {
  s.phase = phase;
  s.record.phases.push(phase);
  await Promise.all(
    s.watches.map(async (w) => {
      const picture = await w.viewer.picture();
      w.held = { picture, at: since(s) };
      s.record.pictures.push({ ...where(s, w), when: 'change', picture });
      await w.viewer.visit?.(phase);
    }),
  );
  await probeAll(s);
}

async function sequence(s: State, w: Watch, at: At): Promise<void> {
  const pictures: Buffer[] = [];
  for (let i = 0; i < FRAMES; i += 1) {
    pictures.push(await w.viewer.picture());
    await s.clock.sleep(FRAME_GAP_MS);
  }
  s.record.frames.push({ ...at, pictures });
}

// A frame sequence of every viewer on which something began to move, taken beside the loop.
async function watchMotion(s: State): Promise<void> {
  await Promise.all(
    s.watches.map(async (w) => {
      const moves = await w.viewer.moves();
      const began = moves && !w.moving;
      w.moving = moves;
      if (began) s.running.push(sequence(s, w, where(s, w)));
    }),
  );
}

// A finding about the match itself, on the first viewer's picture.
async function note(s: State, what: string): Promise<void> {
  const [w] = s.watches;
  if (w === undefined) return;
  s.record.findings.push(matchFinding(since(s), what, await w.viewer.picture()));
}

async function follow(s: State, match: Match, timing: Timing): Promise<void> {
  const end = match.phases.at(-1);
  let nextProbe = s.clock.now() + timing.probeMs;
  let changedAt = s.clock.now();
  let heldAt = s.clock.now();
  for (;;) {
    await s.clock.sleep(timing.tickMs);
    const phase = await match.phase();
    if (phase !== s.phase) {
      keepEnds(s);
      await enter(s, phase);
      changedAt = s.clock.now();
    }
    if (s.clock.now() >= nextProbe) {
      await probeAll(s);
      nextProbe = Math.max(nextProbe + timing.probeMs, s.clock.now());
    }
    await watchMotion(s);
    if (s.clock.now() - heldAt >= timing.holdMs) {
      heldAt = s.clock.now();
      await holdAll(s);
    }
    if (s.phase === end && s.clock.now() - changedAt >= timing.endMs) return;
    if (since(s) >= timing.maxMs) {
      await note(s, `the match did not end within ${String(timing.maxMs / 1000)} s`);
      return;
    }
  }
}

export async function playLoop(
  viewers: readonly Viewer[],
  match: Match,
  timing: Timing,
  clock: Clock,
): Promise<PlayRecord> {
  const record: PlayRecord = { findings: [], pictures: [], frames: [], costs: [], phases: [] };
  const watches = viewers.map((viewer) => ({
    viewer,
    held: undefined,
    moving: false,
    known: new Map<string, number>(),
  }));
  const s: State = { record, watches, clock, start: clock.now(), phase: '', running: [] };
  await enter(s, await match.phase());
  await match.start();
  s.start = clock.now();
  await follow(s, match, timing);
  await Promise.all(s.running);
  await probeAll(s);
  await holdAll(s);
  keepEnds(s);
  for (const phase of match.phases.filter((p) => !record.phases.includes(p))) {
    await note(s, `the phase "${phase}" never came`);
  }
  return record;
}
