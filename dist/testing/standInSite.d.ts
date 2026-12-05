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
import { type StandInMember } from './standInContract.js';
import type { ProxyTarget, StandInGame } from './standInProxy.js';
export interface StandInState {
    readonly options: {
        readonly games: Readonly<Record<string, StandInGame>>;
        readonly members?: readonly StandInMember[];
        readonly sharedCall?: number;
        readonly framed?: string;
        readonly testersOnly?: readonly string[];
    };
    readonly testersOnly: Set<string>;
    origin: string;
    chosen: number | null;
}
export declare const targetOf: (state: StandInState, path: string) => ProxyTarget | null;
export declare function memberOf(state: StandInState, request: IncomingMessage): StandInMember | null;
export declare const soon: (state: StandInState, target: ProxyTarget) => boolean;
export declare function setSoon(state: StandInState, slug: string, on: boolean): void;
export declare const asked: (state: StandInState, request: IncomingMessage, target: ProxyTarget) => import("./standInContract.js").AuthorizeAnswer;
export declare function send(response: ServerResponse, status: number, type: string, body: string | Buffer): void;
export declare function website(state: StandInState, request: IncomingMessage, url: URL, response: ServerResponse): boolean;
