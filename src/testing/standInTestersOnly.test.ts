/**
 * @file   src/testing/standInTestersOnly.test.ts
 * @brief  The stand-in's "Coming soon" switch for a game (v0.50.0, K139).
 *
 * Responsibility: `testersOnly` in the options starts a game "Coming soon", `setTestersOnly`
 *                 switches it on and off for the requests that follow, the header is said on
 *                 every request to that game and only to it, and a browser's own copy of it is
 *                 never believed. The game is a tiny local server that records what it receives.
 * Depends on:     vitest, node:http, ./websiteStandIn
 * Source:         new in the kit.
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
const said = async (slug: string, browser: Record<string, string> = {}): Promise<unknown> => {
  seen = {};
  await fetch(`${site?.origin ?? ''}/games/${slug}/x`, { headers: browser });
  return seen['x-game-testers-only'];
};

describe('the stand-in’s "Coming soon" switch', () => {
  it('starts as the options say, per game, and a browser’s own header is not believed', async () => {
    site = await startWebsiteStandIn({
      games: { one: { ...game, app: address }, two: { ...game, app: address } },
      testersOnly: ['one'],
    });
    expect(await said('one')).toBe('true');
    expect(await said('two', { 'x-game-testers-only': 'true' })).toBe('false');
  });

  it('switches on and off for the requests that follow', async () => {
    site = await startWebsiteStandIn({ games: { one: { ...game, app: address } } });
    expect(await said('one')).toBe('false');
    site.setTestersOnly('one', true);
    expect(await said('one')).toBe('true');
    site.setTestersOnly('one', false);
    expect(await said('one')).toBe('false');
  });
});
