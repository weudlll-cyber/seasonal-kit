/**
 * @file   src/server/identityFigure.test.ts
 * @brief  The sign-in reads the player figure's header through `parseFigure` (K153).
 *
 * Responsibility: a valid `x-acting-user-figure` is in the member's identity as its code; an
 *                 absent, invalid, repeated (joined) or listed one is no figure and the member
 *                 still signs in with everything else as before; a game's own header names
 *                 without a figure name read the contract's; a game's own figure name is read.
 * Depends on:     vitest
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { figureCode } from '../figureCode.js';
import { randomFigure } from '../figureRandom.js';
import { IDENTITY_HEADERS, identityFrom, websiteSignInCheck } from './identity.js';

const member = { 'x-acting-user-id': '42', 'x-acting-user': 'Walter' };
const code = figureCode(randomFigure('42'));

describe('the figure header', () => {
  it('keeps a valid code, also through the sign-in decision', () => {
    expect(identityFrom({ ...member, 'x-acting-user-figure': code }, 'each')?.figure).toBe(code);
    const decide = websiteSignInCheck({
      trustedProxies: ['127.0.0.1'],
      proxySecret: 'proxy-secret',
      secretHeader: 'x-proxy-secret',
      steps: 'each',
    });
    const decision = decide('127.0.0.1', {
      ...member,
      'x-proxy-secret': 'proxy-secret',
      'x-acting-user-figure': ` ${code} `,
    });
    expect(decision).toMatchObject({ kind: 'member', identity: { subject: '42', figure: code } });
  });

  it('ignores an absent or invalid one: no figure, the member still signs in', () => {
    const plain = identityFrom(member, 'each');
    expect(plain).not.toBeNull();
    expect(plain).not.toHaveProperty('figure');
    for (const bad of [
      '',
      'nope',
      code.toUpperCase(),
      `${code}0`,
      `2${code.slice(1)}`,
      `${code}, ${code}`,
      [code],
      '<svg onload=x>',
    ]) {
      const who = identityFrom({ ...member, 'x-acting-user-figure': bad }, 'each');
      expect(who).toEqual(plain);
    }
  });

  it('reads the contract name under a game own names without one, or its own name', () => {
    const { figure: _figure, ...older } = IDENTITY_HEADERS;
    const headers = { ...member, 'x-acting-user-figure': code, 'x-own-figure': code };
    expect(identityFrom(headers, 'each', older)?.figure).toBe(code);
    const own = { ...IDENTITY_HEADERS, figure: 'X-Own-Figure' };
    expect(identityFrom({ ...member, 'x-own-figure': code }, 'each', own)?.figure).toBe(code);
    expect(
      identityFrom({ ...member, 'x-acting-user-figure': code }, 'each', own),
    ).not.toHaveProperty('figure');
    expect(identityFrom(headers, 'each', own)?.figure).toBe(code);
  });
});
