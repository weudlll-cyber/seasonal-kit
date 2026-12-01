/**
 * @file   src/testing/standInSwitch.test.ts
 * @brief  What v0.46.0 added to the stand-in website: the member switch's page, `/login?as=`, the
 *         empty account feed and the wait page for a game that has not started yet.
 *
 * Responsibility: the switch page names every member (escaped), marks the current one, links to
 *                 `/preview/?as=<id>` and sets that member's session cookie, and is there only
 *                 where a game is `framed`; `/login?as=` signs in the member named for that browser
 *                 and falls back to the test's choice; the account feed is the website's shape,
 *                 refuses a cursor that is none and answers 404 for a game that is off; a browser's
 *                 request for a page, made before the game answers, gets a page that asks again by
 *                 itself, and the game is reached once it answers, while another request gets the
 *                 plain 502.
 * Depends on:     vitest, node:http
 * Source:         new in the kit.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { accountFeed, type StandInMember } from './standInContract.js';
import { RETRY_SECONDS } from './standInProxy.js';
import { startWebsiteStandIn, type WebsiteStandIn } from './websiteStandIn.js';

const members: StandInMember[] = [
  { id: 1001, name: 'Host <b>One</b>', role: 'member', canHost: true },
  { id: 1002, name: 'Player Two', role: 'member' },
];
const game = { app: 'http://127.0.0.1:1', secretHeader: 'X-Test-Secret', secret: 'test-secret' };

const sites: WebsiteStandIn[] = [];
const servers: http.Server[] = [];
afterEach(async () => {
  for (const site of sites.splice(0)) await site.close();
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    server.close();
  }
});

async function standIn(more: Partial<Parameters<typeof startWebsiteStandIn>[0]> = {}) {
  const site = await startWebsiteStandIn({ games: { demo: game }, members, ...more });
  sites.push(site);
  return site;
}

const cookieOf = (response: Response): string =>
  (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';

describe('the member switch', () => {
  it('names every member, escaped, marks the current one and links to the others', async () => {
    const site = await standIn({ framed: 'demo' });
    const page = await fetch(`${site.origin}/preview/?as=1002`);
    const html = await page.text();
    expect(page.headers.get('content-type')).toContain('text/html');
    expect(cookieOf(page)).toBe('se.sid=1002');
    expect(html).toContain('Host &#60;b&#62;One&#60;/b&#62;');
    expect(html).not.toContain('<b>One');
    expect(html).toContain('<a href="/preview/?as=1001">');
    expect(html).toContain('<a href="/preview/?as=1002" aria-current="true">Player Two</a>');
    // The game is below the bar, at its website sign-in, so the member is signed in anew.
    expect(html).toContain('<iframe name="game" title="demo" src="/games/demo/auth/website">');
    // Keyboard reachable links of 44 px at least.
    expect(html).toContain('min-height: 44px');
  });

  it('shows the cookie’s member, else the first, and refuses nothing for an unknown `as`', async () => {
    const site = await standIn({ framed: 'demo' });
    const withCookie = await fetch(`${site.origin}/preview/`, {
      headers: { cookie: 'se.sid=1002' },
    });
    expect(await withCookie.text()).toContain('as=1002" aria-current');
    const bare = await fetch(`${site.origin}/preview`);
    expect(cookieOf(bare)).toBe('se.sid=1001');
    const unknown = await fetch(`${site.origin}/preview/?as=9`);
    expect(cookieOf(unknown)).toBe('se.sid=1001');
  });

  it('is there only where a game is framed, and with members', async () => {
    const plain = await standIn();
    expect((await fetch(`${plain.origin}/preview/`)).status).toBe(404);
    const empty = await standIn({ framed: 'demo', members: [] });
    expect((await fetch(`${empty.origin}/preview/`)).status).toBe(404);
  });
});

describe('/login?as=', () => {
  it('signs in the member named, for that browser alone, else the test’s choice', async () => {
    const site = await standIn();
    site.signInAs(1001);
    const next = encodeURIComponent('/games/demo/x');
    const named = await fetch(`${site.origin}/login?next=${next}&as=1002`, { redirect: 'manual' });
    expect(cookieOf(named)).toBe('se.sid=1002');
    const chosen = await fetch(`${site.origin}/login?next=${next}`, { redirect: 'manual' });
    expect(cookieOf(chosen)).toBe('se.sid=1001');
    const unknown = await fetch(`${site.origin}/login?next=${next}&as=7`, { redirect: 'manual' });
    expect(cookieOf(unknown)).toBe('se.sid=1001');
  });
});

describe('the account-changes feed', () => {
  it('is empty and in the website’s shape, with the cursor it was asked with', async () => {
    const site = await standIn();
    const answer = await fetch(`${site.origin}/api/games/demo/account-changes?since=12`);
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({ changes: [], next: '12' });
    expect(await (await fetch(`${site.origin}/api/games/demo/account-changes`)).json()).toEqual({
      changes: [],
      next: '0',
    });
  });

  it('refuses a cursor that is none, and a game that is off', async () => {
    const site = await standIn();
    for (const since of ['x', '-1', '1234567890123456']) {
      const wrong = await fetch(`${site.origin}/api/games/demo/account-changes?since=${since}`);
      expect(wrong.status, since).toBe(400);
    }
    expect(accountFeed('7').status).toBe(200);
    expect((await fetch(`${site.origin}/api/games/other/account-changes`)).status).toBe(404);
  });
});

describe('the wait page', () => {
  // A port nothing listens on yet, for a game that starts late.
  async function reservedPort(): Promise<number> {
    const probe = http.createServer();
    await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done));
    const { port } = probe.address() as AddressInfo;
    await new Promise((done) => probe.close(done));
    return port;
  }

  it('asks again by itself, and the game is reached once it answers', async () => {
    const port = await reservedPort();
    const site = await standIn({
      games: { demo: { ...game, app: `http://127.0.0.1:${String(port)}` } },
    });
    const asks = { headers: { accept: 'text/html,application/xhtml+xml' } };
    const early = await fetch(`${site.origin}/games/demo/`, asks);
    const page = await early.text();
    expect(early.status).toBe(503);
    expect(early.headers.get('retry-after')).toBe(String(RETRY_SECONDS));
    expect(page).toContain(`<meta http-equiv="refresh" content="${String(RETRY_SECONDS)}">`);
    expect(page).toContain('The game is starting');
    // Another kind of request is told plainly.
    const script = await fetch(`${site.origin}/games/demo/api`);
    expect([script.status, await script.text()]).toEqual([502, 'the game does not answer']);
    const post = await fetch(`${site.origin}/games/demo/`, { ...asks, method: 'POST', body: 'x' });
    expect(post.status).toBe(502);
    // The game starts; the same request now gets the game, as the page's next reload would.
    const late = http.createServer((_request, response) => response.end('the game'));
    servers.push(late);
    await new Promise<void>((done) => late.listen(port, '127.0.0.1', done));
    expect(await (await fetch(`${site.origin}/games/demo/`, asks)).text()).toBe('the game');
  });
});
