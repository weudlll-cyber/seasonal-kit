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
 *                 Since v0.53.0 the bar also has the "Coming soon" switch: a button that says whether
 *                 the game's card is "Coming soon" (the stand-in tells the game so at its sign-in, K139)
 *                 and turns it the other way: `POST /preview/coming-soon?on=1|0`, then back to the page,
 *                 whose frame signs in anew and so hears the new state. Local only: a request that
 *                 does not come from this machine, or from another origin than the stand-in's own,
 *                 is refused with 403.
 * Depends on:     node:http (types), ./standInContract
 * Source:         new in the kit (K134; the switch K139, v0.53.0).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { type StandInMember } from './standInContract.js';
export declare function switchPage(slug: string, members: readonly StandInMember[], current: number, soon?: boolean): string;
export interface ComingSoon {
    readonly on: () => boolean;
    readonly set: (on: boolean) => void;
}
export declare function switchRoute(framed: {
    readonly slug: string;
    readonly members: readonly StandInMember[];
    readonly soon?: ComingSoon;
}, request: IncomingMessage, url: URL, response: ServerResponse): boolean;
