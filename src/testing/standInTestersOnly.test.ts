/**
 * @file   src/testing/standInTestersOnly.test.ts
 * @brief  The stand-in's "Coming soon" switch for a game, as the website delivers it (v0.50.0
 *         switch; v0.52.0 delivery, K139).
 *
 * Responsibility: `testersOnly` in the options starts a game "Coming soon" and `setTestersOnly`
 *                 switches it on and off. The website says it in two places only, and these
 *                 tests fail if a game could rely on more: `X-Game-Testers-Only` on BOTH sign-in
 *                 answers (the member's and the guest's, `X-Acting-Guest: true`), and never on any
 *                 other request to the game; the season feed's `testersOnly` has every served game
 *                 slug as a boolean and follows the switch. A browser's own copy of the header is
 *                 never believed. The game is a tiny local server that records what it receives.
 * Depends on:     vitest, node:http, ./websiteStandIn
 * Source:         new in the kit; the contract is the website's docs/GAME-INTEGRATION.md "Test
 *                 rounds" (seasonal-entertainment PR #105, read only).
 */
import http, { type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, beforeAll, afterAll, describe, expect, it } from 'vitest';

import { startWebsiteStandIn, type WebsiteStandIn } from './websiteStandIn.js';

let app: http.Server;
let address = '';
let seen: IncomingHttpHeaders = {};
let site: WebsiteStandIn | undefined;

beforeAll(async () => {
  app = http.createServer((request, response) => {
    seen = request.headers;
    response.writeHead(200).end('the game');
  });
  await new Promise<void>((done) => app.listen(0, '127.0.0.1', done));
  address = `http://127.0.0.1:${String((app.address() as AddressInfo).port)}`;
});

afterEach(async () => {
  await site?.close();
  site = undefined;
});

afterAll(() => {
  app.closeAllConnections();
  app.close();
});

const game = { secretHeader: 'X-Proxy-Secret', secret: 'a-secret-of-some-length' };
const member = { id: 7, name: 'Tess', role: 'member' as const };

// What the game receives for one request to a path of its own; `cookie` signs a member in.
const received = async (
  path: string,
  extra: Record<string, string> = {},
): Promise<IncomingHttpHeaders> => {
  seen = {};
  await fetch(`${site?.origin ?? ''}/games/${path}`, { headers: extra, redirect: 'manual' });
  return seen;
};
const SIGN_IN = 'auth/website';
const asMember = { cookie: 'se.sid=7' };

describe('"Coming soon" at the sign-in, as the website delivers it', () => {
  it('is said on the member’s sign-in and on the guest’s, per game', async () => {
    site = await startWebsiteStandIn({
      games: { one: { ...game, app: address }, two: { ...game, app: address } },
      members: [member],
      testersOnly: ['one'],
    });
    expect((await received(`one/${SIGN_IN}`, asMember))['x-game-testers-only']).toBe('true');
    expect((await received(`one/${SIGN_IN}`))['x-game-testers-only']).toBe('true');
    expect((await received(`one/${SIGN_IN}`))['x-acting-guest']).toBe('true');
    expect((await received(`two/${SIGN_IN}`, asMember))['x-game-testers-only']).toBe('false');
    expect((await received(`two/${SIGN_IN}`))['x-game-testers-only']).toBe('false');
  });

  it('is NOT said on any other request to the game, whatever the card says', async () => {
    site = await startWebsiteStandIn({
      games: { one: { ...game, app: address } },
      members: [member],
      testersOnly: ['one'],
    });
    for (const request of [
      ['one/anything', {}],
      ['one/anything', asMember],
      ['one/api/state', asMember],
    ] as const) {
      expect((await received(request[0], request[1]))['x-game-testers-only']).toBeUndefined();
    }
  });

  it('never believes a browser’s own copy, on the sign-in or anywhere else', async () => {
    site = await startWebsiteStandIn({ games: { one: { ...game, app: address } } });
    const own = { 'x-game-testers-only': 'true' };
    expect((await received(`one/${SIGN_IN}`, own))['x-game-testers-only']).toBe('false');
    expect((await received('one/anything', own))['x-game-testers-only']).toBeUndefined();
  });

  it('switches on and off for the sign-ins that follow', async () => {
    site = await startWebsiteStandIn({ games: { one: { ...game, app: address } } });
    const said = async () => (await received(`one/${SIGN_IN}`))['x-game-testers-only'];
    expect(await said()).toBe('false');
    site.setTestersOnly('one', true);
    expect(await said()).toBe('true');
    site.setTestersOnly('one', false);
    expect(await said()).toBe('false');
  });
});

describe('the authorize route itself', () => {
  it('carries the flag on both 204 answers and on no refusal', async () => {
    site = await startWebsiteStandIn({
      games: { one: { ...game, app: address } },
      members: [member],
      testersOnly: ['one'],
    });
    const ask = (init: RequestInit) => fetch(`${site?.origin ?? ''}/api/games/one/authorize`, init);
    const original = { 'x-original-method': 'GET' };
    const guest = await ask({ headers: original });
    const user = await ask({ headers: { ...original, ...asMember } });
    expect([guest.status, guest.headers.get('x-game-testers-only')]).toEqual([204, 'true']);
    expect([user.status, user.headers.get('x-game-testers-only')]).toEqual([204, 'true']);
    const refused = await ask({ headers: { 'x-original-method': 'NOPE' } });
    expect([refused.status, refused.headers.get('x-game-testers-only')]).toEqual([403, null]);
  });
});

describe('the season feed’s testersOnly', () => {
  const flags = async (): Promise<unknown> => {
    const answer = await fetch(`${site?.origin ?? ''}/api/public/season`);
    return ((await answer.json()) as { testersOnly: unknown }).testersOnly;
  };

  it('has every served game slug as a boolean and follows the switch', async () => {
    site = await startWebsiteStandIn({
      games: { one: { ...game, app: address }, two: { ...game, app: address } },
      testersOnly: ['two'],
    });
    expect(await flags()).toEqual({ one: false, two: true });
    site.setTestersOnly('one', true);
    site.setTestersOnly('two', false);
    expect(await flags()).toEqual({ one: true, two: false });
  });
});
