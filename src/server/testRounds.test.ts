/**
 * @file   src/server/testRounds.test.ts
 * @brief  The test-round headers and the two rules built on them (v0.50.0, K139).
 *
 * Responsibility: `x-acting-user-can-test` and `x-game-testers-only` are read exactly as "true"
 *                 (else false; a joined repeat fails closed, names configurable like the others);
 *                 `mappedRoles` adds `tester` for a tester and nothing else changes;
 *                 `mayJoinTestRound` lets a tester, a host or an admin in, never a plain member or
 *                 a guest; `mayEnter` admits everyone while the game is not testers-only and only
 *                 those three while it is, a guest (null) never; no header means today's
 *                 behaviour (not a tester, not testers-only).
 * Depends on:     vitest, ./identity
 * Source:         new in the kit (K139).
 */
import { describe, expect, it } from 'vitest';

import {
  IDENTITY_HEADERS,
  identityFrom,
  mappedRoles,
  mayEnter,
  mayJoinTestRound,
  testersOnlyFrom,
  type WebsiteIdentity,
} from './identity.js';

const base = { 'x-acting-user-id': '42', 'x-acting-user': 'Walter W.' };
const who = (extra: Record<string, string | string[]> = {}): WebsiteIdentity => {
  const found = identityFrom({ ...base, ...extra }, 'each');
  if (found === null) throw new Error('no identity');
  return found;
};

describe('the two headers', () => {
  it('are false when they are missing: today’s behaviour', () => {
    expect(who()).toMatchObject({ canTest: false, testersOnly: false });
    expect(testersOnlyFrom({})).toBe(false);
  });

  it.each(['true', 'TRUE', ' true '])('read %j as true', (value) => {
    expect(who({ 'x-acting-user-can-test': value, 'x-game-testers-only': value })).toMatchObject({
      canTest: true,
      testersOnly: true,
    });
    expect(testersOnlyFrom({ 'x-game-testers-only': value })).toBe(true);
  });

  it.each(['false', '', '1', 'yes', 'true, true', 'true, false'])('read %j as false', (value) => {
    expect(who({ 'x-acting-user-can-test': value, 'x-game-testers-only': value })).toMatchObject({
      canTest: false,
      testersOnly: false,
    });
    expect(testersOnlyFrom({ 'x-game-testers-only': value })).toBe(false);
  });

  it('a list counts as missing, and the names are configurable', () => {
    expect(testersOnlyFrom({ 'x-game-testers-only': ['true'] })).toBe(false);
    const names = { ...IDENTITY_HEADERS, testersOnly: 'X-Soon', canTest: 'X-Tester' };
    expect(testersOnlyFrom({ 'x-soon': 'true' }, names)).toBe(true);
    const found = identityFrom({ ...base, 'x-tester': 'true' }, 'each', names);
    expect(found?.canTest).toBe(true);
  });

  it('have the contract’s names', () => {
    expect([IDENTITY_HEADERS.canTest, IDENTITY_HEADERS.testersOnly]).toEqual([
      'x-acting-user-can-test',
      'x-game-testers-only',
    ]);
  });
});

describe('the tester role', () => {
  const asked = { tester: true };

  it('is mapped for a tester beside the others, only when the game asks, and only then', () => {
    expect(mappedRoles({ roles: ['member'], canHost: false, canTest: true }, asked)).toEqual([
      'tester',
    ]);
    expect(mappedRoles({ roles: ['admin'], canHost: true, canTest: true }, asked)).toEqual([
      'game_admin',
      'organizer',
      'tester',
    ]);
    expect(mappedRoles({ roles: ['member'], canHost: false, canTest: false }, asked)).toEqual([]);
    // Without the field, as before v0.50.0.
    expect(mappedRoles({ roles: ['member'], canHost: true }, asked)).toEqual(['organizer']);
  });

  it('is never mapped by default: a game without the role keeps its admin’s sign-in (v0.52.1)', () => {
    // Every website admin has canTest, so the default must not hand them a role the game lacks.
    expect(mappedRoles({ roles: ['admin'], canHost: false, canTest: true })).toEqual([
      'game_admin',
    ]);
    expect(mappedRoles({ roles: ['member'], canHost: false, canTest: true })).toEqual([]);
    expect(mappedRoles({ roles: ['member'], canHost: false, canTest: true }, {})).toEqual([]);
    expect(
      mappedRoles({ roles: ['member'], canHost: false, canTest: true }, { tester: false }),
    ).toEqual([]);
  });
});

describe('who joins a test round and who enters a testers-only game', () => {
  const member = { roles: ['member'], canHost: false, canTest: false } as const;
  const people = {
    tester: { ...member, canTest: true },
    host: { ...member, canHost: true },
    admin: { ...member, roles: ['admin'] },
  };

  it.each(Object.entries(people))('a %s joins a test round and enters', (_name, person) => {
    expect(mayJoinTestRound(person)).toBe(true);
    expect(mayEnter(person, true)).toBe(true);
  });

  it('a plain member and a guest do not, but enter a game that is not testers-only', () => {
    expect(mayJoinTestRound(member)).toBe(false);
    expect(mayJoinTestRound(null)).toBe(false);
    expect(mayEnter(member, true)).toBe(false);
    expect(mayEnter(null, true)).toBe(false);
    expect(mayEnter(member, false)).toBe(true);
    expect(mayEnter(null, false)).toBe(true);
  });

  it('reads the identity’s own flag when none is given', () => {
    expect(mayEnter(who({ 'x-game-testers-only': 'true' }))).toBe(false);
    expect(mayEnter(who({ 'x-game-testers-only': 'true', 'x-acting-user-can-test': 'true' }))).toBe(
      true,
    );
    expect(mayEnter(who())).toBe(true);
    expect(mayEnter(null)).toBe(true);
  });
});
