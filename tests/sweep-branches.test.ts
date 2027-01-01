/**
 * @file   tests/sweep-branches.test.ts
 * @brief  The decision of the branch sweep: what it deletes and what it refuses, and the two lists it reads.
 *
 * Responsibility: `decide` never deletes master, a renovate head, the head of an open pull request or a branch that is not
 *                 on origin; deletes a branch whose commits are all in master; deletes a branch that is not, only when the
 *                 input names it as spent with a reason; refuses the rest and says why. `parseNames` and `parseSpent` read
 *                 the workflow's two inputs. A wrong order of the checks would delete what the rules protect, so each
 *                 protection has a case that has every other reason to delete (commits in master, a spent reason).
 * Depends on:     scripts/sweep-branches.mjs
 * Source:         new in the kit (owner order of 2027-01-01).
 */
import { describe, expect, it } from 'vitest';

import { decide, parseNames, parseSpent } from '../scripts/sweep-branches.mjs';

const base = {
  branch: 'shots/2027-01-01-blocks',
  onOrigin: true,
  inMaster: false,
  openPr: false,
  spent: undefined,
};

describe('decide', () => {
  it('deletes a branch whose every commit is in master', () => {
    expect(decide({ ...base, inMaster: true })).toEqual({
      remove: true,
      why: 'every commit of it is in master',
    });
  });

  it('never deletes master, even when it is named as spent', () => {
    const answer = decide({ ...base, branch: 'master', inMaster: true, spent: 'old' });
    expect(answer.remove).toBe(false);
  });

  it('never deletes a renovate head, even when it is in master or named as spent', () => {
    const answer = decide({
      ...base,
      branch: 'renovate/typescript-7.x',
      inMaster: true,
      spent: 'old',
    });
    expect(answer.remove).toBe(false);
    expect(answer.why).toContain('renovate');
  });

  it('never deletes the head of an open pull request, even when it is in master or named as spent', () => {
    const answer = decide({ ...base, openPr: true, inMaster: true, spent: 'old' });
    expect(answer).toEqual({ remove: false, why: 'the head of an open pull request' });
  });

  it('has nothing to delete for a branch that is not on origin', () => {
    expect(decide({ ...base, onOrigin: false, inMaster: true }).remove).toBe(false);
  });

  it('refuses a branch with commits outside master that is not named as spent', () => {
    const answer = decide(base);
    expect(answer.remove).toBe(false);
    expect(answer.why).toContain('not named as spent');
  });

  it('deletes such a branch when the input names it as spent with a reason', () => {
    expect(decide({ ...base, spent: 'pictures only' })).toEqual({
      remove: true,
      why: 'spent: pictures only',
    });
  });

  it('refuses a spent branch that has no reason', () => {
    const answer = decide({ ...base, spent: '' });
    expect(answer.remove).toBe(false);
    expect(answer.why).toContain('reason');
  });
});

describe('the two lists', () => {
  it('reads names split by spaces, commas and lines, each once', () => {
    expect(parseNames('a/b, c\nd  a/b\n')).toEqual(['a/b', 'c', 'd']);
    expect(parseNames('  \n')).toEqual([]);
  });

  it('reads one `name: reason` per line, keeping a colon inside the reason', () => {
    const spent = parseSpent('shots/x: pictures only\nfeat/y: rebuilt: on master\n\nbare\n');
    expect(spent.get('shots/x')).toBe('pictures only');
    expect(spent.get('feat/y')).toBe('rebuilt: on master');
    expect(spent.get('bare')).toBe('');
    expect(spent.size).toBe(3);
  });
});
