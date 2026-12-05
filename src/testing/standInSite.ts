/**
 * @file   src/testing/standInSite.ts
 * @brief  The stand-in website's own routes: everything it answers itself, before a request goes
 *         on to a game.
 *
 * Responsibility: `website(state, request, url, response)` answers, or returns false for a path
 *                 that is not the website's: `GET /api/games/<slug>/authorize` (a game switched
 *                 off: 404; a request carrying the proxy secret: 500); `GET
 *                 /api/games/<slug>/account-changes` with an empty feed (since v0.46.0, ./standInContract
 *                 `accountFeed`; a game switched off: 404); `/login?next=` (the member the test chose,
 *                 or the one `as=<id>` names since v0.46.0, then back to a local `next` under
 *                 `/games/`); `/preview/` (the member switch, ./standInSwitch); the season feed; the
 *                 step icons; the chat's and call's frames (./standInFrames).
 * Depends on:     node:http, ../server/returnPath, ./standInContract, ./standInFrames,
 *                 ./standInProxy, ./standInSwitch
 * Source:         ./websiteStandIn, moved here (v0.46.0) to keep each file under 300 lines.
 * Spec:           website docs/GAME-INTEGRATION.md at cc743b9
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

import { safeNext } from '../server/returnPath.js';
import {
  accountFeed,
  authorize,
  seasonFeed,
  sessionMemberId,
  type StandInMember,
} from './standInContract.js';
import { framePage, FRAME_MESSAGES } from './standInFrames.js';
import type { ProxyTarget, StandInGame } from './standInProxy.js';
import { switchRoute } from './standInSwitch.js';

export interface StandInState {
  readonly options: {
    readonly games: Readonly<Record<string, StandInGame>>;
    readonly members?: readonly StandInMember[];
    readonly sharedCall?: number;
    readonly framed?: string;
    // Games whose card is "Coming soon" from the start (since v0.50.0); `setTestersOnly` changes it.
    readonly testersOnly?: readonly string[];
  };
  readonly testersOnly: Set<string>;
  origin: string;
  chosen: number | null;
}

// Every step icon: the stand-in's own plain shape, a blue-grey diamond on 64 x 64 (the website's
// size), so a header and a board show something. No Seasonal Tokens drawing.
const ICON = Buffer.from(
  'UklGRsAAAABXRUJQVlA4TLMAAAAvP8APEA8wiqM3qvMf8HBU27bT0Bki4UtBGkhDChIYpt+Uc7KQENF/Rm7bONKctsopr6jOnLUmW0v2kRwTuRTymMlrIQmlSQ1p0kKajJAmE6RJgTSZIU0WShNKkxpSBN9/jJAi+OVHgRTBXz8WShNKk3oj7U7Gg0wXUh5kNr7wK/6R87se1ed6Xb/74f64X+6f+6n+ut/uv+fh+Xhenp/nqfl63p6/98H74X3x/vzZpxOnAgA=',
  'base64',
);

// The one folder a login may return to.
const GAMES = '/games/';

export const targetOf = (state: StandInState, path: string): ProxyTarget | null => {
  const slug = /^\/games\/([a-z0-9-]+)(?:\/|$)/.exec(path)?.[1] ?? '';
  const game = Object.hasOwn(state.options.games, slug) ? state.options.games[slug] : undefined;
  return game === undefined ? null : { game, base: `/games/${slug}` };
};

// The member the browser's website cookie names.
export function memberOf(state: StandInState, request: IncomingMessage): StandInMember | null {
  const id = sessionMemberId(request.headers.cookie);
  return state.options.members?.find((m) => String(m.id) === id) ?? null;
}

// Whether this game's card says "Coming soon" (since v0.50.0; said at the sign-in only since v0.52.0).
export const soon = (state: StandInState, target: ProxyTarget): boolean =>
  state.testersOnly.has(target.base.slice(GAMES.length));

// Turns a game's "Coming soon" on or off (the test's `setTestersOnly`, the preview's switch).
export function setSoon(state: StandInState, slug: string, on: boolean): void {
  if (on) state.testersOnly.add(slug);
  else state.testersOnly.delete(slug);
}

export const asked = (state: StandInState, request: IncomingMessage, target: ProxyTarget) =>
  authorize(
    {
      method: 'GET',
      originalMethod: request.method,
      origin: request.headers.origin,
      siteOrigin: state.origin,
      testersOnly: soon(state, target),
    },
    memberOf(state, request),
  );

export function send(
  response: ServerResponse,
  status: number,
  type: string,
  body: string | Buffer,
): void {
  response.writeHead(status, { 'content-type': type });
  response.end(body);
}

function login(state: StandInState, url: URL, response: ServerResponse): void {
  // The kit's own return-path rule, under the games' folder; anything else goes to its start.
  const next = safeNext(url.searchParams.get('next'), GAMES);
  // `as=<id>` names the member for this browser alone; without it the test's choice is signed in.
  const named = state.options.members?.find((m) => String(m.id) === url.searchParams.get('as'));
  const id = named?.id ?? state.chosen;
  const cookie = id === null ? [] : [`se.sid=${String(id)}; Path=/; SameSite=Lax`];
  response.writeHead(302, {
    location: `${GAMES}${next.slice(GAMES.length)}`,
    'set-cookie': cookie,
  });
  response.end();
}

// `GET /api/games/<slug>/authorize` and `.../account-changes`: a game switched off answers 404.
function gameRoute(
  state: StandInState,
  request: IncomingMessage,
  route: { readonly slug: string; readonly name: string; readonly since: string | null },
  response: ServerResponse,
): void {
  const target = targetOf(state, `/games/${route.slug}`);
  if (target === null) {
    response.writeHead(404, { 'cache-control': 'no-store' }).end();
    return;
  }
  if (route.name === 'account-changes') {
    const answer = accountFeed(route.since);
    response.setHeader('cache-control', 'no-store');
    send(response, answer.status, 'application/json', JSON.stringify(answer.body));
    return;
  }
  // The proxy's secret must never reach the website: a request that carries it is refused.
  if (request.headers[target.game.secretHeader.toLowerCase()] !== undefined) {
    response.writeHead(500, { 'cache-control': 'no-store' }).end();
    return;
  }
  const original = request.headers['x-original-method'];
  const answer = authorize(
    {
      method: request.method ?? 'GET',
      originalMethod: typeof original === 'string' ? original : undefined,
      origin: request.headers.origin,
      siteOrigin: state.origin,
      testersOnly: soon(state, target),
    },
    memberOf(state, request),
  );
  response.writeHead(answer.status, answer.headers).end();
}

// The chat's and the call's frames; false for any other path.
function frames(
  state: StandInState,
  request: IncomingMessage,
  url: URL,
  response: ServerResponse,
): boolean {
  const signedIn = memberOf(state, request) !== null;
  const call = /^\/embed\/call\/([1-9]\d{0,9}|shared)$/.exec(url.pathname)?.[1];
  let page: string;
  if (url.pathname === '/embed/chat') {
    const room = url.searchParams.get('room');
    page = framePage('chat', { ...FRAME_MESSAGES.chat.ready, room, signedIn });
  } else if (call === 'shared') {
    const live = state.options.sharedCall;
    page = framePage(
      'call',
      live === undefined ? null : { ...FRAME_MESSAGES.call.ready, call: live, signedIn },
    );
  } else if (call !== undefined) {
    page = framePage('call', { ...FRAME_MESSAGES.call.ready, call: Number(call), signedIn });
  } else {
    return false;
  }
  send(response, 200, 'text/html; charset=utf-8', page);
  return true;
}

// The website's own routes; false when the path is not one of them.
export function website(
  state: StandInState,
  request: IncomingMessage,
  url: URL,
  response: ServerResponse,
): boolean {
  const path = url.pathname;
  const game = /^\/api\/games\/([a-z0-9-]+)\/(authorize|account-changes)$/.exec(path);
  const { framed, members = [] } = state.options;
  if (game?.[1] !== undefined && game[2] !== undefined) {
    gameRoute(
      state,
      request,
      { slug: game[1], name: game[2], since: url.searchParams.get('since') },
      response,
    );
  } else if (path === '/login') {
    login(state, url, response);
  } else if (path === '/api/public/season') {
    response.setHeader('cache-control', 'public, max-age=60');
    // Every game slug the stand-in serves, with its card's state (since v0.52.0).
    const flags = Object.fromEntries(
      Object.keys(state.options.games).map((slug) => [slug, state.testersOnly.has(slug)]),
    );
    send(response, 200, 'application/json', JSON.stringify(seasonFeed(Date.now(), flags)));
  } else if (/^\/media\/step-icons\/[0-9a-f]{32}\.webp$/.test(path)) {
    send(response, 200, 'image/webp', ICON);
  } else if (framed !== undefined) {
    return (
      switchRoute(
        {
          slug: framed,
          members,
          soon: {
            on: () => state.testersOnly.has(framed),
            set: (on) => {
              setSoon(state, framed, on);
            },
          },
        },
        request,
        url,
        response,
      ) || frames(state, request, url, response)
    );
  } else {
    return frames(state, request, url, response);
  }
  return true;
}
