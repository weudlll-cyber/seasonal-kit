/**
 * @file   src/testing/playCompare.test.ts
 * @brief  Two played matches compared: a moved finding stays, a new place is new, a fixed one gone.
 *
 * Responsibility: `compareRuns` matches by screen or phase, role, window, kind and place, never by a
 *                 pixel value, and compares only what both runs watched; `compareText` words the
 *                 table and the counts by kind; `branchOf` and `runsIn` keep one run per branch.
 * Depends on:     vitest, node:fs, node:os, node:path
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  basisOf,
  branchOf,
  compareRuns,
  compareText,
  keyOf,
  matchOf,
  runsIn,
  type Known,
  type Run,
} from './playCompare.js';

const found = (what: string, over: Partial<Known> = {}): Known => ({
  role: 'host',
  window: '1280x630',
  phase: 'round',
  at: 65_000,
  moving: false,
  kind: 'cut',
  what,
  ...over,
});

const NOTHING = { new: [], gone: [], stayed: [] };

const run = (findings: Known[], over: Partial<Run> = {}): Run => ({
  watched: ['host|1280x630', 'player|1280x630'],
  phases: ['lobby', 'round', 'pause'],
  findings,
  ...over,
});

describe('compareRuns', () => {
  it('keeps a finding that moved by a few px, or was seen in another phase, as the same', () => {
    const before = run([found('[card] p "Ann" 3px past the edge')]);
    const now = run([found('[card] p "Bob" 7px past the edge', { phase: 'pause', at: 90_000 })]);
    const c = compareRuns(before, now);
    expect([c.new.length, c.gone.length, c.stayed.length]).toEqual([0, 0, 1]);
  });

  it('calls a new place NEW and a fixed one GONE, by screen, role, window and kind', () => {
    const before = run([found('[card] p 3px')]);
    for (const other of [
      found('[list] p 3px'),
      found('[card] p 3px', { role: 'player' }),
      found('[card] p 3px', { kind: 'overlaps' }),
    ]) {
      const c = compareRuns(before, run([other]));
      expect([c.new, c.gone]).toEqual([[other], before.findings]);
    }
  });

  it('tells findings without a screen apart by their phase', () => {
    const c = compareRuns(run([found('p')]), run([found('p', { phase: 'pause' })]));
    expect([c.new.length, c.gone.length]).toEqual([1, 1]);
  });

  it('compares what the match itself says, which no window watched', () => {
    const missed = found('the phase "final" never came', {
      role: 'match',
      window: 'match',
      phase: 'match',
      kind: 'match',
    });
    expect(compareRuns(run([]), run([missed])).new).toEqual([missed]);
  });

  it('compares only the windows and phases both runs watched', () => {
    const before = run(
      [found('[a] p', { window: '390x844' }), found('[b] p', { phase: 'pause' })],
      {
        watched: ['host|1280x630', 'host|390x844'],
      },
    );
    const now = run([found('[c] p', { role: 'spectator' })], {
      watched: ['host|1280x630', 'spectator|1280x630'],
      phases: ['round'],
    });
    const c = compareRuns(before, now);
    expect([c.new, c.gone, c.stayed]).toEqual([[], [], []]);
  });
});

describe('compareText', () => {
  it('lists every finding with its phase, role, window and match time, and the counts by kind', () => {
    const c = compareRuns(
      run([found('[a] p', { kind: 'textSizes' }), found('[b] p', { kind: 'cut' })]),
      run([found('[b] p', { kind: 'cut' }), found('[c] a|b', { kind: 'fixedOverlaps' })]),
    );
    const text = compareText(c, 'fix/x', true);
    expect(text).toContain('NEW 1, GONE 1, STAYED 1.');
    expect(text).toContain(
      '| NEW | round | host | 1280x630 | 1:05 | fixedOverlaps | [c] a\\|b |  |',
    );
    expect(text).toContain('| text size | 0 | 1 | 0 |');
    expect(text).toContain('| overlap | 1 | 0 | 0 |');
    expect(text).toContain('| cut | 0 | 0 | 1 |');
    expect(text).toContain('| other | 0 | 0 | 0 |');
  });

  it("keeps a row whole where a game's text holds a backslash before a pipe", () => {
    const c = compareRuns(run([]), run([found('[c] a\\|b')]));
    expect(compareText(c, 'fix/x', true)).toContain('| [c] a\\\\\\|b |');
  });

  it('says so where there is no run to compare with', () => {
    expect(compareText({ ...NOTHING, moving: NOTHING }, 'main', false)).toContain('There is none');
  });
});

let base = '';
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-test-'));
});
afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe('the run kept for each branch', () => {
  it('reads the branch from the checkout above, a linked one too', () => {
    mkdirSync(join(base, '.git'));
    mkdirSync(join(base, 'deep', 'er'), { recursive: true });
    writeFileSync(join(base, '.git', 'HEAD'), 'ref: refs/heads/fix/a\n');
    expect(branchOf(join(base, 'deep', 'er'))).toBe('fix/a');
    writeFileSync(join(base, 'deep', '.git'), 'gitdir: ../.git\n');
    writeFileSync(join(base, '.git', 'HEAD'), 'a1b2c3\n');
    expect(branchOf(join(base, 'deep'))).toBe('detached');
  });

  it('keeps one run per branch', () => {
    expect(runsIn(base, 'fix/a').last()).toBeUndefined();
    runsIn(base, 'fix/a').keep(run([found('p')]));
    expect(runsIn(base, 'fix/a').last()?.findings).toHaveLength(1);
    expect(runsIn(base, 'fix/b').last()).toBeUndefined();
  });
});

// Bingo's standings: a row's test id carries the player, and another run moves other players.
describe('a list’s rows', () => {
  const run = (...names: readonly string[]): Run => ({
    watched: ['player|390x844'],
    phases: ['round'],
    findings: names.map((name) => ({
      phase: 'round',
      role: 'player',
      window: '390x844',
      at: 0,
      kind: 'overlaps',
      what: `[standing-${name}] button.rank-name "${name}" over [standing-${name}] li.rank-row`,
      moving: false,
    })),
  });

  it('are one row where three or more names stand on the same element', () => {
    const found = compareRuns(run('Anna', 'Ben'), run('Cleo'));
    expect([found.new.length, found.gone.length, found.stayed.length]).toEqual([0, 0, 1]);
  });

  it('keep their names where there are fewer, as two different parts would', () => {
    const found = compareRuns(run('Anna'), run('Ben'));
    expect([found.new.length, found.gone.length, found.stayed.length]).toEqual([1, 1, 0]);
  });
});

describe('a row’s place', () => {
  const at = (name: string, row: number): Known =>
    found(`[standing-${name}] li.rank-row "1 ${name}" {row ${String(row)}}`);

  it('is what a finding in a list is matched by, not the name that stands there', () => {
    const same = compareRuns(run([at('Anna', 3)]), run([at('Ben', 3)]));
    expect([same.new.length, same.gone.length, same.stayed.length]).toEqual([0, 0, 1]);
    const other = compareRuns(run([at('Anna', 3)]), run([at('Anna', 4)]));
    expect([other.new.length, other.gone.length, other.stayed.length]).toEqual([1, 1, 0]);
  });
});

describe('findings seen only while something moved', () => {
  const rest = found('[a] p');
  const moving = found('[b] p', { moving: true });
  const counts = (c: {
    new: readonly Known[];
    gone: readonly Known[];
    stayed: readonly Known[];
  }): number[] => [c.new.length, c.gone.length, c.stayed.length];

  it('are a class of their own, and are not dropped', () => {
    const c = compareRuns(run([rest]), run([rest, moving]));
    expect(counts(c)).toEqual([0, 0, 1]);
    expect(counts(c.moving)).toEqual([1, 0, 0]);
    expect(counts(compareRuns(run([moving]), run([])).moving)).toEqual([0, 1, 0]);
  });

  it('are NEW at rest once seen at rest, and no news while moving after being seen at rest', () => {
    const now = compareRuns(run([moving]), run([{ ...moving, moving: false }]));
    expect(counts(now)).toEqual([1, 0, 0]);
    const back = compareRuns(run([rest]), run([{ ...rest, moving: true }]));
    expect(counts(back.moving)).toEqual([0, 0, 1]);
    expect(back.new).toEqual([]);
  });

  it('have their own table, with the picture of each', () => {
    const c = compareRuns(run([]), run([moving]));
    const text = compareText(c, 'fix/x', true, () => 'compare/1.jpg');
    const [atRest = '', whileMoving = ''] = text.split('## While something moved');
    expect(atRest).toContain('NEW 0, GONE 0, STAYED 0.');
    expect(whileMoving).toContain('NEW 1, GONE 0, STAYED 0.');
    expect(whileMoving).toContain('| [b] p | [picture](compare/1.jpg) |');
  });
});

describe('a finding family (K316)', () => {
  const none = new Set<string>();

  it('is the finding without its names, numbers, viewer and phase', () => {
    const a = found('[card] p "Ann" 3px past the edge', { phase: 'round' });
    const b = found('[card] p "Bob" 9px past the edge', {
      phase: 'pause',
      role: 'player',
      window: '390x844',
    });
    expect(keyOf(a, none, 'family')).toBe(keyOf(b, none, 'family'));
    // The place keeps the viewer apart.
    expect(keyOf(a, none)).not.toBe(keyOf(b, none));
  });

  it('keeps another screen, another kind and another place other families', () => {
    const base = keyOf(found('[card] p 3px'), none, 'family');
    for (const other of [
      found('[list] p 3px'),
      found('[card] p 3px', { kind: 'overlaps' }),
      found('[card] q 3px'),
    ]) {
      expect(keyOf(other, none, 'family')).not.toBe(base);
    }
  });

  it('tells findings without a screen apart by their words, not by the phase of the run', () => {
    const [a, b] = [found('p', { phase: 'round' }), found('p', { phase: 'pause' })];
    expect(keyOf(a, none, 'family')).toBe(keyOf(b, none, 'family'));
    expect(keyOf(found('q'), none, 'family')).not.toBe(keyOf(a, none, 'family'));
  });
});

describe('findings matched by family (K316)', () => {
  it('compares a run that played another seed, its viewers and phases moved, as the same', () => {
    const before = run([found('[card] p "Ann" 3px', { phase: 'round' })]);
    const now = run([found('[card] p "Bob" 8px', { phase: 'pause', role: 'player' })]);
    const place = compareRuns(before, now);
    expect([place.new.length, place.gone.length]).toEqual([1, 1]);
    const family = compareRuns(before, now, 'family');
    expect([family.new.length, family.gone.length, family.stayed.length]).toEqual([0, 0, 1]);
  });

  it('counts one fault seen by two viewers as one family', () => {
    const both = run([found('[card] p 3px'), found('[card] p 3px', { role: 'player' })]);
    expect(compareRuns(run([]), both, 'family').new).toHaveLength(1);
    expect(compareRuns(run([]), both).new).toHaveLength(2);
  });

  it('is asked for by SK_PLAY_BY, and nothing else is guessed', () => {
    expect([matchOf(undefined), matchOf('place'), matchOf('family')]).toEqual([
      'place',
      'place',
      'family',
    ]);
    expect(() => matchOf('families')).toThrow('"place" or "family"');
  });

  it('words what the run was compared with', () => {
    expect(basisOf('fix/x', 'fix/x', 'place')).toBe('this branch (fix/x)');
    expect(basisOf('fix/x', 'master', 'family')).toBe('branch master, by family');
    const c = compareRuns(run([]), run([]));
    expect(compareText(c, basisOf('fix/x', 'master', 'place'), false)).toContain(
      '## Against the previous run of branch master',
    );
  });
});
