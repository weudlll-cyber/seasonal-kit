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
 *                 Since v0.50.0 (K139) the `x-game-` headers a client sends are removed too. Since
 *                 v0.52.0 `x-game-testers-only` comes only with the authorize answer on the
 *                 sign-in route (member and guest), as at the website, no longer on every request.
 *                 A game that does not answer: a browser's request for a page gets a short page
 *                 that reloads itself every few seconds until the game answers (since v0.46.0, so
 *                 a preview opened before the game has started needs no reload by hand); any
 *                 other request gets 502 and the plain sentence.
 * Depends on:     node:http, ./standInContract
 * Source:         seasonal-mini-games ops/lib/website-route.sh at 9e3c6f3 and its
 *                 e2e/websiteStub.ts; seasonal-bingo-royale e2e/websiteStack.ts at 8d20904 (K74).
 * Spec:           website docs/GAME-INTEGRATION.md §2 "Required trust checks" at cc743b9
 */
import { type IncomingHttpHeaders, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import type { AuthorizeAnswer } from './standInContract.js';
export interface StandInGame {
    readonly app: string;
    readonly secretHeader: string;
    readonly secret: string;
}
export interface ProxyTarget {
    readonly game: StandInGame;
    readonly base: string;
}
export declare function appHeaders(request: IncomingMessage, target: ProxyTarget, ask: () => AuthorizeAnswer): IncomingHttpHeaders | {
    readonly redirect: string;
};
export declare const RETRY_SECONDS = 3;
export declare const waitPage: () => string;
export declare function forward(request: IncomingMessage, response: ServerResponse, app: string, headers: IncomingHttpHeaders): void;
export declare function forwardUpgrade(request: IncomingMessage, socket: Duplex, app: string, headers: IncomingHttpHeaders): void;
