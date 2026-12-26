/**
 * @file   src/testing/standInSwitch.ts
 * @brief  The preview's own frame: a page with a switch between the test members, and the game
 *         below it (since v0.46.0).
 *
 * Responsibility: `GET /preview/` answers a page of two parts: the game in a frame that fills the whole
 *                 window, opened at its website sign-in, and over it a round button (44 px, bottom left)
 *                 that opens a bar with one link per test member (keyboard reachable, 44 px high, the
 *                 current one marked with `aria-current`). The website gives an embedded game its whole
 *                 window (its GAME-INTEGRATION.md: no game iframe, no bar around it), so the frame is the
 *                 window's size and the bar only lies over it, closed (since v0.60.3: it used to be a bar of
 *                 56 px above the frame, and a screen that fitted the website's window was measured
 *                 smaller in the preview). A link is `/preview/?as=<id>`: the answer sets that member's website
 *                 session cookie and loads the page again, so the game signs the member in anew
 *                 and the preview needs no restart. The cookie is the browser's, so one browser
 *                 is one member at a time; a second member at the same time is a second window
 *                 (a private one, or another profile), which keeps its own cookies and so its own
 *                 session. A member's name is written into the page escaped.
 *                 Since v0.53.0 the bar also has the "Coming soon" switch: a button that says whether
 *                 the game's card is "Coming soon" (the stand-in tells the game so at its sign-in, K139)
 *                 and turns it the other way: `POST /preview/coming-soon?on=1|0`, then back to the page,
 *                 whose frame signs in anew and so hears the new state. Local only: a request that
 *                 does not come from this machine, or from another origin than the stand-in's own,
 *                 is refused with 403.
 * Depends on:     node:http (types), ./pageStyle, ./standInContract
 * Source:         new in the kit (K134; the switch K139, v0.53.0).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

import { pageStyle } from './pageStyle.js';
import { sessionMemberId, type StandInMember } from './standInContract.js';

// A name inside HTML text or an attribute.
const escaped = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${String(c.charCodeAt(0))};`);

const RULES = `
  html, body { height: 100%; margin: 0; font: 16px system-ui, sans-serif; }
  details { position: fixed; left: 8px; bottom: 8px; z-index: 2147483647; max-width: calc(100% - 16px); }
  summary { display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: 44px; height: 44px; margin-left: 0; color: #fff; background: #20242b; border: 2px solid #8a94a6; border-radius: 50%; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible { outline: 3px solid #ffd54a; outline-offset: 2px; }
  nav { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 4px; padding: 4px 8px; background: #20242b; color: #fff; border-radius: 6px; }
  nav a { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 0 12px; color: #fff; border: 2px solid #8a94a6; border-radius: 6px; text-decoration: none; }
  nav a[aria-current] { background: #fff; color: #20242b; border-color: #fff; font-weight: 700; }
  nav button { min-height: 44px; min-width: 44px; padding: 0 12px; margin-left: auto; font: inherit; color: #fff; background: transparent; border: 2px solid #8a94a6; border-radius: 6px; cursor: pointer; }
  nav button[aria-pressed="true"] { background: #ffd54a; color: #20242b; border-color: #ffd54a; font-weight: 700; }
  nav a:focus-visible, nav button:focus-visible { outline: 3px solid #ffd54a; outline-offset: 2px; }
  iframe { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; }
  form { display: contents; }
`;

function switchPage(
  slug: string,
  members: readonly StandInMember[],
  current: number,
  soon = false,
): string {
  const links = members
    .map((m) => {
      const mark = m.id === current ? ' aria-current="true"' : '';
      return `<a href="/preview/?as=${String(m.id)}"${mark}>${escaped(m.name)}</a>`;
    })
    .join('\n    ');
  return `<!doctype html><meta charset="utf-8"><title>Preview: ${escaped(slug)}</title>
${pageStyle(RULES)}
<details>
<summary aria-label="Preview: test members" title="Preview: test members">&#9881;</summary>
<nav aria-label="Test member">
  <span>Seeing the game as:</span>
    ${links}
  <form method="post" action="/preview/coming-soon?on=${soon ? '0' : '1'}">
    <button type="submit" aria-pressed="${String(soon)}">Coming soon: ${soon ? 'on' : 'off'} (turn ${soon ? 'off' : 'on'})</button>
  </form>
</nav>
</details>
<iframe name="game" title="${escaped(slug)}" src="/games/${escaped(slug)}/auth/website"></iframe>`;
}

// The game's "Coming soon" state, as the switch reads and sets it.
export interface ComingSoon {
  readonly on: () => boolean;
  readonly set: (on: boolean) => void;
}

const COMING_SOON = '/preview/coming-soon';
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
// The names a browser on this machine calls the stand-in by (the URL parser keeps the brackets).
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

// `POST /preview/coming-soon?on=1|0`: local only, from the stand-in's own page only; then back to
// the switch page, whose frame signs in anew.
function comingSoon(
  soon: ComingSoon,
  request: IncomingMessage,
  url: URL,
  response: ServerResponse,
): void {
  const origin = request.headers.origin;
  // Without a Host header `own` matches no page's origin, so a request with an Origin is refused.
  const own = `http://${String(request.headers.host)}`;
  // The Host header is the sender's word: a name that resolves to this machine (DNS rebinding)
  // would make Origin and Host agree, so only this machine's own names count as the stand-in's.
  const hostName = URL.canParse(own) ? new URL(own).hostname : '';
  if (
    request.method !== 'POST' ||
    !LOCAL.has(String(request.socket.remoteAddress)) ||
    !LOCAL_HOSTS.has(hostName) ||
    (origin !== undefined && origin !== own)
  ) {
    response.writeHead(403, { 'content-type': 'text/plain' });
    response.end('forbidden');
    return;
  }
  soon.set(url.searchParams.get('on') === '1');
  response.writeHead(303, { location: '/preview/', 'cache-control': 'no-store' });
  response.end();
}

// `/preview/`: false for any other path. An `as` that names a member, or else the cookie's member,
// or else the first, is the one the page shows and the cookie names.
export function switchRoute(
  framed: {
    readonly slug: string;
    readonly members: readonly StandInMember[];
    readonly soon?: ComingSoon;
  },
  request: IncomingMessage,
  url: URL,
  response: ServerResponse,
): boolean {
  const soon = framed.soon;
  if (soon !== undefined && url.pathname === COMING_SOON) {
    comingSoon(soon, request, url, response);
    return true;
  }
  if (url.pathname !== '/preview/' && url.pathname !== '/preview') return false;
  const wanted = url.searchParams.get('as') ?? sessionMemberId(request.headers.cookie);
  const member = framed.members.find((m) => String(m.id) === wanted) ?? framed.members[0];
  if (member === undefined) return false;
  response.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'set-cookie': `se.sid=${String(member.id)}; Path=/; SameSite=Lax`,
  });
  response.end(switchPage(framed.slug, framed.members, member.id, soon?.on()));
  return true;
}
