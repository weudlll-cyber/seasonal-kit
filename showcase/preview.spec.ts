/**
 * @file   showcase/preview.spec.ts
 * @brief  The local preview's own parts in a real browser: the switch between test members and the
 *         wait page for a game that starts late (v0.46.0).
 *
 * Responsibility: a tiny game behind the stand-in says which member the website signed in. At
 *                 `/preview/` the switch's links are reachable by keyboard and at least 44 px
 *                 high, a press on one makes the game see the other member without a restart, and a
 *                 second browser context (its own cookies) is the other member at the same time.
 *                 A page opened before the game answers shows the wait page and, with no reload by
 *                 hand, the game once it has started.
 * Depends on:     @playwright/test, node:http, ../src/testing
 * Source:         new in the kit.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { expect, test } from '@playwright/test';

import { startWebsiteStandIn, type WebsiteStandIn } from '../src/testing/index.js';

const SECRET = { secretHeader: 'X-Test-Secret', secret: 'browser-test-secret' };
const servers: http.Server[] = [];
const sites: WebsiteStandIn[] = [];

// A game that answers with the member the proxy says is signed in.
async function startGame(port = 0): Promise<string> {
  const game = http.createServer((request, response) => {
    const who = request.headers['x-acting-user'];
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end(`<!doctype html><title>game</title><p>member: ${String(who ?? 'nobody')}</p>`);
  });
  servers.push(game);
  await new Promise<void>((done) => game.listen(port, '127.0.0.1', done));
  return `http://127.0.0.1:${String((game.address() as AddressInfo).port)}`;
}

test.afterEach(async () => {
  for (const site of sites.splice(0)) await site.close();
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    server.close();
  }
});

test('the switch changes the member the game sees, and a second window is the other one', async ({
  page,
  browser,
}) => {
  const app = await startGame();
  const site = await startWebsiteStandIn({
    games: { demo: { app, ...SECRET } },
    members: [
      { id: 1001, name: 'Preview Host', role: 'member', canHost: true },
      { id: 1002, name: 'Preview Player', role: 'member' },
    ],
    framed: 'demo',
  });
  sites.push(site);

  await page.goto(`${site.origin}/preview/`);
  const game = page.frameLocator('iframe[name=game]').locator('body');
  await expect(game).toHaveText('member: Preview Host');

  // The switch is a 44 px button over the window's corner, so the game keeps the whole window (v0.60.3):
  // it opens with Enter, then the second link is reached by Tab and pressed with Enter (44 px targets).
  const opener = page.getByLabel('Preview: test members');
  await opener.focus();
  await page.keyboard.press('Enter');
  const links = page.getByRole('navigation', { name: 'Test member' }).getByRole('link');
  for (const box of await links.evaluateAll((all) => all.map((a) => a.getBoundingClientRect()))) {
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await links.first().focus();
  await page.keyboard.press('Tab');
  await expect(links.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(game).toHaveText('member: Preview Player');
  // The page reloaded with the switch closed again: open it to read which member is current.
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(links.nth(1)).toHaveAttribute('aria-current', 'true');

  // A second window has cookies of its own: the host, while the first stays the player.
  const other = await browser.newContext();
  const second = await other.newPage();
  await second.goto(`${site.origin}/preview/?as=1001`);
  await expect(second.frameLocator('iframe[name=game]').locator('body')).toHaveText(
    'member: Preview Host',
  );
  await page.reload();
  await expect(game).toHaveText('member: Preview Player');
  await other.close();
});

test('a page opened before the game answers shows the wait page, then the game by itself', async ({
  page,
}) => {
  // A free port, held by nothing: the game starts on it later.
  const probe = http.createServer();
  await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done));
  const { port } = probe.address() as AddressInfo;
  await new Promise((done) => probe.close(done));
  const site = await startWebsiteStandIn({
    games: { demo: { app: `http://127.0.0.1:${String(port)}`, ...SECRET } },
  });
  sites.push(site);

  await page.goto(`${site.origin}/games/demo/`);
  await expect(page.getByRole('status')).toContainText('The game is starting');
  await startGame(port);
  // No reload by hand: the wait page asks again every few seconds.
  await expect(page.locator('body')).toContainText('member: nobody', { timeout: 20_000 });
});
