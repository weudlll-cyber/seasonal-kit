/**
 * @file   src/testing/standInFigure.test.ts
 * @brief  Tests: the stand-in website's player figure per member (K161).
 *
 * Responsibility: one fixed figure for the admin and the organiser, members cycling through a fixed
 *                 set by id, and a figure a test names passing through unchanged.
 * Depends on:     vitest
 * Source:         new in the kit; split from websiteStandIn.test.ts, which is at its line limit.
 */
import { describe, expect, it } from 'vitest';

import { parseFigure } from '../figureCode.js';
import { identityFrom } from '../server/identity.js';
import { STAND_IN_FIGURES, authorize, standInFigure } from './standInContract.js';

describe('the stand-in figure (K161)', () => {
  const base = { id: 1, name: 'A', canHost: false, steps: [] };
  it('gives the admin and the organiser one figure each, both valid and different', () => {
    const admin = standInFigure({ ...base, role: 'admin' });
    const organiser = standInFigure({ ...base, role: 'organiser' });
    expect(admin).not.toBe(organiser);
    expect(parseFigure(admin)).toBeDefined();
    expect(parseFigure(organiser)).toBeDefined();
  });

  it('cycles members through the fixed set by id, the same id always the same figure', () => {
    const of = (id: number) => standInFigure({ ...base, id, role: 'member' });
    expect(of(2)).toBe(of(6));
    expect(new Set([2, 3, 4, 5].map(of)).size).toBe(4);
    expect(STAND_IN_FIGURES.slice(2)).toContain(of(7));
  });

  it('passes a figure a test names through unchanged', () => {
    expect(standInFigure({ ...base, role: 'member', figure: 'own-code' })).toBe('own-code');
  });

  it('reaches the kit as the identity figure through the authorize answer', () => {
    const member = { ...base, role: 'member' as const };
    const answer = authorize({ method: 'GET', originalMethod: 'GET' } as never, member);
    expect(identityFrom(answer.headers, 'all')?.figure).toBe(standInFigure(member));
  });
});
