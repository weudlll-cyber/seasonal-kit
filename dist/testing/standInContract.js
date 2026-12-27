/**
 * @file   src/testing/standInContract.ts
 * @brief  What the stand-in website answers: the authorize route's decision, the season feed and
 *         the check of a game's open rounds, each line of the website's contract in one place.
 *
 * Responsibility: pure functions the stand-in server (./websiteStandIn) uses:
 *                 - `authorize(request, member)`: the website's answer to
 *                   `GET /api/games/<slug>/authorize`: 405 for another method; 403 without a known
 *                   `X-Original-Method`, or for a state-changing one whose `Origin` is not the
 *                   website's; else 204, never 401: a member's six `X-Acting-User*` headers
 *                   (steps as base64url of compact JSON; since v0.50.0 a seventh, `X-Acting-User-
 *                   Can-Test`; since v0.58.0 an eighth, `X-Acting-User-Figure`, a fixed figure per role
 *                   and members cycling through a set, or the member's own `figure`) or `X-Acting-Guest: true` alone; since v0.52.0 either answer
 *                   carries `X-Game-Testers-Only` (the game's card is "Coming soon"), the one place
 *                   the website says it: the game routes are proxied straight to the game;
 *                 - `seasonFeed(now, testersOnly)`: the public season feed, version 1; since
 *                   v0.52.0 with `testersOnly`, an object from every game slug to a boolean;
 *                 - `accountFeed(since)` (since v0.46.0): the account-changes feed with nothing in
 *                   it, in the website's shape, so a game that follows it logs no failure;
 *                   `sessionMemberId(cookie)`: whose website session a cookie carries;
 *                 - `checkOpenRounds(page, origin, now)`: reads a game's open-rounds page as the
 *                   website does: a page that is not the contract's throws; each round that breaks a
 *                   rule is dropped with the rule it broke, and only the first 20 are read.
 * Depends on:     ../figureCode, ../figureRandom, ../stepShape
 * Source:         new in the kit (K74), after seasonal-mini-games and seasonal-cases
 *                 e2e/websiteStub.ts and seasonal-bingo-royale e2e/websiteStack.ts.
 * Spec:           website docs/AUTH.md "Embedded games" and server/src/games/embeddedRoutes.js
 *                 (authorize), docs/GAME-INTEGRATION.md "Season feed", docs/OPEN-ROUNDS.md and
 *                 server/src/games/openRoundsContract.js (the code decides where the page reads
 *                 differently: an empty `kind` is allowed), all at cc743b9
 */
import { figureCode } from '../figureCode.js';
import { randomFigure } from '../figureRandom.js';
// The stand-in's small fixed set of figures (since v0.58.0, K161): the codes of `randomFigure` for
// six fixed seeds, so the same on every run and in every game's previews and specs. The admin has the
// first, the organiser the second, and members cycle through the other four by their id.
const FIGURE_SEEDS = ['admin', 'organiser', 'member-a', 'member-b', 'member-c', 'member-d'];
export const STAND_IN_FIGURES = FIGURE_SEEDS.map((seed) => figureCode(randomFigure(`stand-in:${seed}`)));
// The figure code the stand-in sends for a member: their own, else one per role, members by id.
export function standInFigure(member) {
    if (member.figure !== undefined)
        return member.figure;
    if (member.role === 'admin')
        return STAND_IN_FIGURES[0];
    if (member.role === 'organiser')
        return STAND_IN_FIGURES[1];
    const members = STAND_IN_FIGURES.slice(2);
    return members[Math.abs(member.id) % members.length];
}
const SAFE = ['GET', 'HEAD', 'OPTIONS'];
const CHANGING = ['POST', 'PUT', 'PATCH', 'DELETE'];
export function authorize(request, member) {
    const headers = { 'cache-control': 'no-store' };
    // On both 204 answers, member and guest alike; a refusal carries no flag.
    const soon = { 'x-game-testers-only': String(request.testersOnly === true) };
    if (request.method !== 'GET')
        return { status: 405, headers };
    const original = (request.originalMethod ?? '').toUpperCase();
    const changing = CHANGING.includes(original);
    // An unknown or missing original method fails closed.
    if (!changing && !SAFE.includes(original))
        return { status: 403, headers };
    if (changing && request.origin !== request.siteOrigin)
        return { status: 403, headers };
    if (member === null) {
        return { status: 204, headers: { ...headers, ...soon, 'x-acting-guest': 'true' } };
    }
    return {
        status: 204,
        headers: {
            ...headers,
            ...soon,
            'x-acting-user-id': String(member.id),
            'x-acting-user': member.name,
            'x-acting-user-roles': member.role,
            'x-acting-user-email-verified': String(member.emailVerified !== false),
            'x-acting-user-can-host': String(member.role === 'admin' || member.canHost === true),
            'x-acting-user-can-test': String(member.role === 'admin' || member.canTest === true),
            'x-acting-user-steps': Buffer.from(JSON.stringify(member.steps ?? [])).toString('base64url'),
            'x-acting-user-figure': standInFigure(member),
        },
    };
}
// The website's session cookie, written once for the site, the switch and the browser's own copy.
export const SESSION_COOKIE = 'se.sid';
// The `Set-Cookie` value that signs a member in at the stand-in.
export const sessionCookieHeader = (id) => `${SESSION_COOKIE}=${String(id)}; Path=/; SameSite=Lax`;
// The id in the website's session cookie of a request, or undefined (since v0.46.0).
export function sessionMemberId(cookie) {
    return new RegExp(`(?:^|;\\s*)(?:__Host-)?${SESSION_COOKIE.replace('.', '\\.')}=(\\d+)`).exec(cookie ?? '')?.[1];
}
// `GET /api/games/<slug>/account-changes?since=<cursor>` with nothing to report (since v0.46.0):
// the website's shape, `{ changes, next }`, where `next` is the cursor to ask with next time, here
// the one asked with. A cursor that is no number of at most 15 digits is refused as the website
// refuses it. The sync token is the game's proof at the real website; the stand-in is reachable
// from this computer only and takes any.
export function accountFeed(since) {
    const cursor = since ?? '0';
    if (!/^\d{1,15}$/.test(cursor)) {
        return {
            status: 400,
            body: {
                error: {
                    code: 'invalid_cursor',
                    message: 'since must be a cursor from an earlier answer.',
                },
            },
        };
    }
    return { status: 200, body: { changes: [], next: String(Number(cursor)) } };
}
const DAY_MS = 86_400_000;
const day = (at) => new Date(at).toISOString().slice(0, 10);
export function seasonFeed(now, testersOnly = {}) {
    return {
        v: 1,
        inSeason: {
            season: 'autumn',
            token: 'AUTUMN',
            since: new Date(now - 90 * DAY_MS).toISOString(),
        },
        // 30 days ago and 100 days ahead, oldest first.
        halvingDays: [
            { day: day(now - 30 * DAY_MS), token: 'SUMMER' },
            { day: day(now + 100 * DAY_MS), token: 'AUTUMN' },
        ],
        testersOnly,
    };
}
// The website's checks (server/src/games/openRoundsContract.js).
const text = (max, empty = false) => (v) => typeof v === 'string' && v.length <= max && (empty || v.trim() !== '');
const count = (least) => (v) => Number.isInteger(v) && Number(v) >= least;
// ISO 8601 in UTC ("…Z"), or null.
const utc = (v) => v === null || (typeof v === 'string' && v.endsWith('Z') && !Number.isNaN(Date.parse(v)));
// The first rule a round breaks, or null.
function brokenRule(round, origin, now) {
    const joins = (v) => {
        if (typeof v !== 'string' || !URL.canParse(v))
            return false;
        const url = new URL(v);
        return url.protocol === 'https:' && url.origin === origin;
    };
    const closes = round['signupClosesAt'];
    const rules = [
        ['id', text(64)(round['id'])],
        ['title', text(80)(round['title'])],
        ['kind', text(40, true)(round['kind'])],
        ['startsAt', utc(round['startsAt'])],
        ['signupClosesAt', utc(closes)],
        ['sign-up closed', typeof closes !== 'string' || Date.parse(closes) > now],
        ['players', count(0)(round['players'])],
        ['maxPlayers', round['maxPlayers'] === null || count(1)(round['maxPlayers'])],
        ['joinUrl', joins(round['joinUrl'])],
    ];
    return rules.find(([, kept]) => !kept)?.[0] ?? null;
}
export function checkOpenRounds(page, origin, now) {
    const { version, rounds } = (page ?? {});
    if (!Number.isInteger(version))
        throw new Error('not the open-rounds contract: no version');
    // A newer contract than the website knows counts as no rounds.
    if (Number(version) > 1)
        return { rounds: [], dropped: [] };
    if (version !== 1 || !Array.isArray(rounds))
        throw new Error('not the open-rounds contract');
    const kept = [];
    const dropped = [];
    rounds.slice(0, 20).forEach((entry, i) => {
        const round = (typeof entry === 'object' && entry !== null ? entry : {});
        const broken = brokenRule(round, origin, now);
        if (broken === null)
            kept.push(round);
        else
            dropped.push(`round ${String(i + 1)}: ${broken}`);
    });
    return { rounds: kept, dropped };
}
