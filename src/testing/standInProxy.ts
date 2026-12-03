/**
 * @file   src/testing/standInProxy.ts
 * @brief  The proxy half of the stand-in website: a game's pages under `/games/<slug>/`, the
 *         identity only on the sign-in route.
 *
 * Responsibility: forwards every request (and WebSocket upgrade) under a game's path to its app,
 *                 as the game's route file does: the identity headers and the proxy secret a
 *                 client sends are removed on every path and the website's session cookie never
 *                 reaches the app; only `<base>/auth/website` asks the website's authorize first,
 *                 passes its identity headers on and then adds the game's secret, and a refusal
 *                 goes to `<base>/auth/website/login` with the same query; `<base>/metrics` is 404.
 *                 Since v0.50.0 (K139) the `x-game-` headers a client sends are removed too and
 *                 `x-game-testers-only` ("true" while the game's card is "Coming soon", else
 *                 "false") is added to every request, as the website does.
 *                 A game that does not answer: a browser's request for a page gets a short page
 *                 that reloads itself every few seconds until the game answers (since v0.46.0, so
 *                 a preview opened before the game has started needs no reload by hand); any
 *                 other request gets 502 and the plain sentence.
 * Depends on:     node:http, ./standInContract
 * Source:         seasonal-mini-games ops/lib/website-route.sh at 9e3c6f3 and its
 *                 e2e/websiteStub.ts; seasonal-bingo-royale e2e/websiteStack.ts at 8d20904 (K74).
 * Spec:           website docs/GAME-INTEGRATION.md §2 "Required trust checks" at cc743b9
 */
import http, {
  type IncomingHttpHeaders,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import type { Duplex } from 'node:stream';

import type { AuthorizeAnswer } from './standInContract.js';

export interface StandInGame {
  // The game's server as the stand-in reaches it, e.g. `http://127.0.0.1:3000`.
  readonly app: string;
  // The header and value the game trusts the proxy by.
  readonly secretHeader: string;
  readonly secret: string;
}

export interface ProxyTarget {
  readonly game: StandInGame;
  readonly base: string;
}

const SESSION_COOKIES = /^(?:__Host-)?se\.sid=/;

// The headers only the website sets: the identity's and, since v0.50.0, the game's (`x-game-`).
const isWebsiteHeader = (name: string): boolean =>
  name.startsWith('x-acting-') || name.startsWith('x-game-');

// The browser's headers as the app gets them: no identity, no secret, no website session.
function cleaned(headers: IncomingHttpHeaders, game: StandInGame): IncomingHttpHeaders {
  const out: IncomingHttpHeaders = {};
  for (const [name, value] of Object.entries(headers)) {
    if (isWebsiteHeader(name) || name === game.secretHeader.toLowerCase()) continue;
    out[name] = value;
  }
  const cookies = (headers.cookie ?? '')
    .split(';')
    .map((c) => c.trim())
    .filter((c) => c !== '' && !SESSION_COOKIES.test(c));
  if (cookies.length === 0) delete out.cookie;
  else out.cookie = cookies.join('; ');
  return out;
}

// The headers for one request to the app, or the redirect that answers it instead.
export function appHeaders(
  request: IncomingMessage,
  target: ProxyTarget,
  ask: () => AuthorizeAnswer,
  // Whether the game's card says "Coming soon" (since v0.50.0): said on every request, as the website does.
  testersOnly = false,
): IncomingHttpHeaders | { readonly redirect: string } {
  const url = new URL(request.url ?? '/', 'http://stand-in');
  const headers = cleaned(request.headers, target.game);
  headers['x-game-testers-only'] = String(testersOnly);
  if (url.pathname !== `${target.base}/auth/website`) return headers;
  const answer = ask();
  if (answer.status !== 204) return { redirect: `${target.base}/auth/website/login${url.search}` };
  for (const [name, value] of Object.entries(answer.headers)) {
    if (isWebsiteHeader(name)) headers[name] = value;
  }
  // After the authorize call, which never carries it.
  headers[target.game.secretHeader.toLowerCase()] = target.game.secret;
  return headers;
}

// Where a request goes: the game's own host, port and nothing else of the request's address, so
// a request line naming another host ("//elsewhere/…" or an absolute address) stays with the game.
function toApp(request: IncomingMessage, app: string, headers: IncomingHttpHeaders) {
  const { pathname, search } = new URL(request.url ?? '/', 'http://stand-in');
  const { hostname, port } = new URL(app);
  return { hostname, port, path: `${pathname}${search}`, method: request.method ?? 'GET', headers };
}

// How often the wait page asks again, in seconds.
export const RETRY_SECONDS = 3;

// A browser's request for a page: a GET that accepts HTML.
const isPageRequest = (request: IncomingMessage): boolean =>
  request.method === 'GET' && (request.headers.accept ?? '').includes('text/html');

// Shown while the game does not answer: the page loads itself again until the game does.
export const waitPage = (): string => `<!doctype html><meta charset="utf-8">
<meta http-equiv="refresh" content="${String(RETRY_SECONDS)}">
<title>The game is starting</title>
<main role="status" style="font: 18px system-ui, sans-serif; max-width: 32em; margin: 4em auto; padding: 0 1em">
  <h1 style="font-size: 1.4em">The game is starting</h1>
  <p>This page tries again by itself every ${String(RETRY_SECONDS)} seconds and shows the game as soon as it answers.</p>
</main>`;

export function forward(
  request: IncomingMessage,
  response: ServerResponse,
  app: string,
  headers: IncomingHttpHeaders,
): void {
  const upstream = http.request(toApp(request, app, headers), (answer) => {
    response.writeHead(answer.statusCode ?? 502, answer.headers);
    answer.pipe(response);
  });
  upstream.on('error', () => {
    // A page asked for by a browser gets the wait page, which asks again by itself (since
    // v0.46.0); anything else (a script's request, a form post) is told plainly.
    if (isPageRequest(request)) {
      response
        .writeHead(503, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'retry-after': String(RETRY_SECONDS),
        })
        .end(waitPage());
    } else {
      response.writeHead(502).end('the game does not answer');
    }
  });
  request.pipe(upstream);
}

// A WebSocket (or another upgrade): the same headers, then the two sockets joined.
export function forwardUpgrade(
  request: IncomingMessage,
  socket: Duplex,
  app: string,
  headers: IncomingHttpHeaders,
): void {
  const upstream = http.request(toApp(request, app, headers));
  upstream.on('upgrade', (answer, appSocket, head) => {
    const lines = Object.entries(answer.headers).flatMap(([name, value]) =>
      [value].flat().map((v) => `${name}: ${String(v)}`),
    );
    socket.write(`HTTP/1.1 101 Switching Protocols\r\n${lines.join('\r\n')}\r\n\r\n`);
    socket.write(head);
    appSocket.pipe(socket).pipe(appSocket);
    appSocket.on('error', () => socket.destroy());
    socket.on('error', () => appSocket.destroy());
  });
  upstream.on('response', () => socket.destroy());
  upstream.on('error', () => socket.destroy());
  upstream.end();
}
