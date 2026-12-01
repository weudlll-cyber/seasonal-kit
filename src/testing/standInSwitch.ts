/**
 * @file   src/testing/standInSwitch.ts
 * @brief  The preview's own frame: a page with a switch between the test members, and the game
 *         below it (since v0.46.0).
 *
 * Responsibility: `GET /preview/` answers a page of two parts: a bar outside the game with one link
 *                 per test member (keyboard reachable, 44 px high, the current one marked with
 *                 `aria-current`), and the game in a frame filling the rest, opened at its website
 *                 sign-in. A link is `/preview/?as=<id>`: the answer sets that member's website
 *                 session cookie and loads the page again, so the game signs the member in anew
 *                 and the preview needs no restart. The cookie is the browser's, so one browser
 *                 is one member at a time; a second member at the same time is a second window
 *                 (a private one, or another profile), which keeps its own cookies and so its own
 *                 session. A member's name is written into the page escaped.
 * Depends on:     node:http (types), ./standInContract
 * Source:         new in the kit (K134).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

import { sessionMemberId, type StandInMember } from './standInContract.js';

// A name inside HTML text or an attribute.
const escaped = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${String(c.charCodeAt(0))};`);

export function switchPage(
  slug: string,
  members: readonly StandInMember[],
  current: number,
): string {
  const links = members
    .map((m) => {
      const mark = m.id === current ? ' aria-current="true"' : '';
      return `<a href="/preview/?as=${String(m.id)}"${mark}>${escaped(m.name)}</a>`;
    })
    .join('\n    ');
  return `<!doctype html><meta charset="utf-8"><title>Preview: ${escaped(slug)}</title>
<style>
  html, body { height: 100%; margin: 0; font: 16px system-ui, sans-serif; }
  body { display: grid; grid-template-rows: auto 1fr; }
  nav { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 4px 8px; background: #20242b; color: #fff; }
  nav a { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 0 12px; color: #fff; border: 2px solid #8a94a6; border-radius: 6px; text-decoration: none; }
  nav a[aria-current] { background: #fff; color: #20242b; border-color: #fff; font-weight: 700; }
  nav a:focus-visible { outline: 3px solid #ffd54a; outline-offset: 2px; }
  iframe { width: 100%; height: 100%; border: 0; }
</style>
<nav aria-label="Test member">
  <span>Seeing the game as:</span>
    ${links}
</nav>
<iframe name="game" title="${escaped(slug)}" src="/games/${escaped(slug)}/auth/website"></iframe>`;
}

// `/preview/`: false for any other path. An `as` that names a member, or else the cookie's member,
// or else the first, is the one the page shows and the cookie names.
export function switchRoute(
  framed: { readonly slug: string; readonly members: readonly StandInMember[] },
  request: IncomingMessage,
  url: URL,
  response: ServerResponse,
): boolean {
  if (url.pathname !== '/preview/' && url.pathname !== '/preview') return false;
  const wanted = url.searchParams.get('as') ?? sessionMemberId(request.headers.cookie);
  const member = framed.members.find((m) => String(m.id) === wanted) ?? framed.members[0];
  if (member === undefined) return false;
  response.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'set-cookie': `se.sid=${String(member.id)}; Path=/; SameSite=Lax`,
  });
  response.end(switchPage(framed.slug, framed.members, member.id));
  return true;
}
