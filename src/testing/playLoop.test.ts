/**
 * @file   src/testing/playLoop.test.ts
 * @brief  The played match's rhythm on a fake match and a fake clock (K171).
 *
 * Responsibility: a fault that appears late is found within 5 s of its time; the probe runs every
 *                 5 s and at every change of phase; a finding is kept once per viewer, kind and
 *                 place with its first time and a picture; one seen only while something moves
 *                 says so until seen at rest; the pictures at a change and at the end of a phase;
 *                 the motion frames; a match that never ends and a phase that never comes.
 *                 A real match in a browser is showcase/play.spec.ts.
 * Depends on:     vitest, ./playLoop
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { playLoop, TIMING, type Look, type Seen, type Viewer } from './playLoop.js';
import { placeOf } from './playPlace.js';

interface Fake {
  // The phase at a time of the match.
  readonly phaseAt: (t: number) => string;
  readonly findingsAt?: (t: number) => readonly Seen[];
  readonly movingAt?: (t: number) => boolean;
  readonly marksAt?: (t: number) => boolean;
  // How long a probe pass takes in the fake, to show a slow pass does not stretch the rhythm.
  readonly passMs?: number;
}

const PHASES = ['lobby', 'round', 'final'];

const match = (t: number): string => (t < 12_000 ? 'lobby' : t < 58_000 ? 'round' : 'final');

async function play(fake: Fake, timing = TIMING, phases = PHASES) {
  let now = 0;
  const looked: number[] = [];
  const visits: string[] = [];
  const viewer: Viewer = {
    visit: (phase) => {
      visits.push(`${String(now)} ${phase}`);
      return Promise.resolve();
    },
    role: 'host',
    window: '390x844',
    look(): Promise<Look> {
      looked.push(now);
      const findings = fake.findingsAt?.(now) ?? [];
      const moving = fake.movingAt?.(now) ?? false;
      return Promise.resolve({
        findings,
        moving,
        ms: fake.passMs ?? 3,
        parts: { isCut: 2, overlaps: 1 },
      });
    },
    picture: () => Promise.resolve(Buffer.from(String(now))),
    moves: () => Promise.resolve(fake.marksAt?.(now) ?? false),
  };
  const record = await playLoop(
    [viewer],
    {
      phases,
      start: () => {
        looked.push(-1);
        return Promise.resolve();
      },
      phase: () => Promise.resolve(fake.phaseAt(now)),
    },
    timing,
    {
      now: () => now,
      sleep: (ms) => {
        now += ms;
        return Promise.resolve();
      },
    },
  );
  // -1 marks where the match was started among the passes.
  return { record, looked: looked.filter((t) => t >= 0), order: looked, visits };
}

describe('the probe rhythm', () => {
  it('finds a fault that appears late within 5 seconds of its time', async () => {
    const fault = 47_300;
    const { record } = await play({
      phaseAt: match,
      findingsAt: (t) => (t >= fault ? [{ kind: 'cut', what: 'li "the last line"' }] : []),
    });
    const [found, ...rest] = record.findings;
    expect(rest).toEqual([]);
    expect(found?.at).toBeGreaterThanOrEqual(fault);
    expect(found?.at).toBeLessThanOrEqual(fault + 5000);
    expect(found?.phase).toBe('round');
    expect(found?.picture.toString()).toBe(String(found?.at));
  });

  it('runs every 5 seconds and once at every change of phase', async () => {
    const { looked, order } = await play({ phaseAt: match });
    // The lobby is looked at before the match is started.
    expect(order.slice(0, 2)).toEqual([0, -1]);
    // At the start, at each change (12 s, 58 s), at the end, and every 5 s between.
    expect(looked).toEqual(expect.arrayContaining([0, 5000, 10_000, 12_000, 58_000]));
    const gaps = looked.slice(1).map((t, i) => t - (looked[i] ?? 0));
    expect(Math.max(...gaps)).toBeLessThanOrEqual(5000);
    expect(looked.at(-1)).toBe(63_000);
  });
});

describe('the game recorder’s visit (K319)', () => {
  it('is made for the lobby and at every change of phase, and at no other time', async () => {
    const { visits } = await play({ phaseAt: match });
    // Not at the probes every 5 s, nor at the holds, nor at the end: no polling.
    expect(visits).toEqual(['0 lobby', '12000 round', '58000 final']);
  });
});

describe('what a match keeps', () => {
  it('keeps one finding per kind and place, with the first time, though its words change', async () => {
    const { record } = await play({
      phaseAt: match,
      findingsAt: (t) => [{ kind: 'cut', what: `li "row ${String(t)}" ${String(t)} px` }],
    });
    expect(record.findings.map((f) => f.at)).toEqual([0]);
    expect(placeOf('[feed] li "a b" 12.5 px')).toBe('[feed] li  # px');
    expect(placeOf('[standing-Anna] li "1 Anna" {row 12}')).toBe('[standing-*] li  {row 12}');
  });

  it('says "only while moving" until the finding is seen at rest', async () => {
    const seen: Seen = { kind: 'overlaps', what: 'a over b' };
    const glide = await play({
      phaseAt: match,
      findingsAt: (t) => (t === 5000 ? [seen] : []),
      movingAt: (t) => t === 5000,
    });
    expect(glide.record.findings.map((f) => f.moving)).toEqual([true]);
    const real = await play({
      phaseAt: match,
      findingsAt: (t) => (t >= 5000 ? [seen] : []),
      movingAt: (t) => t === 5000,
    });
    expect(real.record.findings.map((f) => f.moving)).toEqual([false]);
  });
});

describe('a match’s pictures and costs', () => {
  it('takes a picture at every change of phase and the last one before it ends', async () => {
    const { record } = await play({ phaseAt: match });
    const of = (when: string) =>
      record.pictures.filter((p) => p.when === when).map((p) => [p.phase, p.at]);
    expect(of('change')).toEqual([
      ['lobby', 0],
      ['round', 12_000],
      ['final', 58_000],
    ]);
    const ends = of('end');
    expect(ends.map(([phase]) => phase)).toEqual(PHASES);
    // The end picture is at most a hold before the change (500 ms tick, 1 s hold).
    expect(ends[0]?.[1]).toBeGreaterThanOrEqual(11_000);
    expect(ends[0]?.[1]).toBeLessThan(12_000);
    expect(ends[1]?.[1]).toBeGreaterThanOrEqual(57_000);
  });

  it('takes a frame sequence when a part begins to move, once', async () => {
    const { record } = await play({ phaseAt: match, marksAt: (t) => t >= 20_000 && t < 23_000 });
    expect(record.frames).toHaveLength(1);
    expect(record.frames[0]?.pictures).toHaveLength(6);
    expect(record.frames[0]?.phase).toBe('round');
  });

  it('notes a match that does not end and a phase that never came', async () => {
    const { record } = await play({ phaseAt: () => 'lobby' }, { ...TIMING, maxMs: 20_000 });
    expect(record.findings.map((f) => f.what)).toEqual([
      'the match did not end within 20 s',
      'the phase "round" never came',
      'the phase "final" never came',
    ]);
    // Filed under the match, not under the first viewer.
    expect(
      new Set(record.findings.map((f) => `${f.role} ${f.window} ${f.phase} ${f.kind}`)),
    ).toEqual(new Set(['match match match match']));
  });

  it('counts the cost of every pass and keeps the rhythm with a slow one', async () => {
    const { record, looked } = await play({ phaseAt: match, passMs: 80 });
    expect(record.costs).toHaveLength(looked.length);
    expect(record.costs[0]).toEqual({
      window: '390x844',
      ms: 80,
      total: 3,
      slowest: 'isCut 2 ms',
    });
  });
});
