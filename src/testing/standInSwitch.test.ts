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
 *                 Since v0.53.0 the page has the "Coming soon" button: it shows the state, turns it
 *                 on and off while the stand-in runs (the season feed follows), and refuses a GET, a
 *                 page of another origin and a request from another machine.
 * Depends on:     vitest, node:http
 * Source:         new in the kit.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { accountFeed, type StandInMember } from './standInContract.js';
import { RETRY_SECONDS } from './standInProxy.js';
import { switchRoute } from './standInSwitch.js';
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

  it('gives the game the whole window, as the website does, and only lies a closed button over it', async () => {
    const site = await standIn({ framed: 'demo' });
    const html = await (await fetch(`${site.origin}/preview/`)).text();
    // The frame is the window's size (v0.60.3): fixed, from edge to edge, and nothing is laid out
    // beside it (no grid, no bar row above it) that would take part of the window.
    expect(html).toContain('iframe { position: fixed; inset: 0; width: 100%; height: 100%;');
    expect(html).not.toContain('grid-template-rows');
    // The members' bar is behind a closed button that lies over the frame.
    expect(html).toContain('details { position: fixed;');
    expect(html).toMatch(/<details>\s*<summary aria-label="Preview: test members"/);
    expect(html).not.toMatch(/<details[^>]* open/);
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

describe('the "Coming soon" switch (v0.53.0)', () => {
  const soonOf = async (origin: string): Promise<boolean> =>
    (
      (await (await fetch(`${origin}/api/public/season`)).json()) as {
        testersOnly: Record<string, boolean>;
      }
    ).testersOnly['demo'] ?? false;
  const post = (origin: string, on: string, headers: Record<string, string> = {}) =>
    fetch(`${origin}/preview/coming-soon?on=${on}`, {
      method: 'POST',
      headers,
      redirect: 'manual',
    });

  it('shows the state as a button and turns it on and off while the stand-in runs', async () => {
    const site = await standIn({ framed: 'demo' });
    const off = await (await fetch(`${site.origin}/preview/`)).text();
    expect(off).toContain('aria-pressed="false">Coming soon: off (turn on)</button>');
    expect(off).toContain('action="/preview/coming-soon?on=1"');
    const turned = await post(site.origin, '1');
    expect([turned.status, turned.headers.get('location')]).toEqual([303, '/preview/']);
    expect(await soonOf(site.origin)).toBe(true);
    const on = await (await fetch(`${site.origin}/preview/`)).text();
    expect(on).toContain('aria-pressed="true">Coming soon: on (turn off)</button>');
    expect(on).toContain('action="/preview/coming-soon?on=0"');
    await post(site.origin, '0');
    expect(await soonOf(site.origin)).toBe(false);
    // Anything but on=1 is off.
    await post(site.origin, '1');
    await post(site.origin, 'maybe');
    expect(await soonOf(site.origin)).toBe(false);
  });

  it('is refused for a GET and for a page of another origin, and changes nothing', async () => {
    const site = await standIn({ framed: 'demo' });
    const get = await fetch(`${site.origin}/preview/coming-soon?on=1`);
    expect(get.status).toBe(403);
    const foreign = await post(site.origin, '1', { origin: 'http://example.org' });
    expect(foreign.status).toBe(403);
    expect(await soonOf(site.origin)).toBe(false);
    // The stand-in's own page may post.
    const own = await post(site.origin, '1', { origin: site.origin });
    expect(own.status).toBe(303);
    expect(await soonOf(site.origin)).toBe(true);
  });
});

describe('the "Coming soon" switch, refused (v0.53.0)', () => {
  const post = (origin: string, on: string) =>
    fetch(`${origin}/preview/coming-soon?on=${on}`, { method: 'POST', redirect: 'manual' });

  it('is refused for a request that does not come from this machine, and is not there unframed', async () => {
    const calls: boolean[] = [];
    const sent: number[] = [];
    const request = {
      method: 'POST',
      headers: { host: '127.0.0.1:1' },
      socket: { remoteAddress: '203.0.113.7' },
    } as unknown as http.IncomingMessage;
    const response = {
      writeHead: (status: number) => sent.push(status),
      end: () => undefined,
    } as unknown as http.ServerResponse;
    const control = { on: () => false, set: (on: boolean) => calls.push(on) };
    const url = new URL('http://127.0.0.1:1/preview/coming-soon?on=1');
    expect(switchRoute({ slug: 'demo', members, soon: control }, request, url, response)).toBe(
      true,
    );
    expect([sent, calls]).toEqual([[403], []]);
    // Without the control (no state to turn) the path is no route of its own.
    expect(switchRoute({ slug: 'demo', members: [] }, request, url, response)).toBe(false);
    const plain = await standIn();
    expect((await post(plain.origin, '1')).status).toBe(404);
  });
});

describe('the "Coming soon" switch and a name that only resolves to this machine', () => {
  it('is refused where Host and Origin agree on a name that is not this machine’s own', () => {
    const calls: boolean[] = [];
    const sent: number[] = [];
    const response = {
      writeHead: (status: number) => sent.push(status),
      end: () => undefined,
    } as unknown as http.ServerResponse;
    const control = { on: () => false, set: (on: boolean) => calls.push(on) };
    const url = new URL('http://127.0.0.1:1/preview/coming-soon?on=1');
    for (const host of ['evil.example:1', 'evil.example']) {
      const request = {
        method: 'POST',
        headers: { host, origin: `http://${host}` },
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as http.IncomingMessage;
      switchRoute({ slug: 'demo', members, soon: control }, request, url, response);
    }
    expect([sent, calls]).toEqual([[403, 403], []]);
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
