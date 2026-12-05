import { safeNext } from '../server/returnPath.js';
import { accountFeed, authorize, seasonFeed, sessionMemberId, } from './standInContract.js';
import { framePage, FRAME_MESSAGES } from './standInFrames.js';
import { switchRoute } from './standInSwitch.js';
// Every step icon: the stand-in's own plain shape, a blue-grey diamond on 64 x 64 (the website's
// size), so a header and a board show something. No Seasonal Tokens drawing.
const ICON = Buffer.from('UklGRsAAAABXRUJQVlA4TLMAAAAvP8APEA8wiqM3qvMf8HBU27bT0Bki4UtBGkhDChIYpt+Uc7KQENF/Rm7bONKctsopr6jOnLUmW0v2kRwTuRTymMlrIQmlSQ1p0kKajJAmE6RJgTSZIU0WShNKkxpSBN9/jJAi+OVHgRTBXz8WShNKk3oj7U7Gg0wXUh5kNr7wK/6R87se1ed6Xb/74f64X+6f+6n+ut/uv+fh+Xhenp/nqfl63p6/98H74X3x/vzZpxOnAgA=', 'base64');
// The one folder a login may return to.
const GAMES = '/games/';
export const targetOf = (state, path) => {
    const slug = /^\/games\/([a-z0-9-]+)(?:\/|$)/.exec(path)?.[1] ?? '';
    const game = Object.hasOwn(state.options.games, slug) ? state.options.games[slug] : undefined;
    return game === undefined ? null : { game, base: `/games/${slug}` };
};
// The member the browser's website cookie names.
export function memberOf(state, request) {
    const id = sessionMemberId(request.headers.cookie);
    return state.options.members?.find((m) => String(m.id) === id) ?? null;
}
// Whether this game's card says "Coming soon" (since v0.50.0; said at the sign-in only since v0.52.0).
export const soon = (state, target) => state.testersOnly.has(target.base.slice(GAMES.length));
// Turns a game's "Coming soon" on or off (the test's `setTestersOnly`, the preview's switch).
export function setSoon(state, slug, on) {
    if (on)
        state.testersOnly.add(slug);
    else
        state.testersOnly.delete(slug);
}
export const asked = (state, request, target) => authorize({
    method: 'GET',
    originalMethod: request.method,
    origin: request.headers.origin,
    siteOrigin: state.origin,
    testersOnly: soon(state, target),
}, memberOf(state, request));
export function send(response, status, type, body) {
    response.writeHead(status, { 'content-type': type });
    response.end(body);
}
function login(state, url, response) {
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
function gameRoute(state, request, route, response) {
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
    const answer = authorize({
        method: request.method ?? 'GET',
        originalMethod: typeof original === 'string' ? original : undefined,
        origin: request.headers.origin,
        siteOrigin: state.origin,
        testersOnly: soon(state, target),
    }, memberOf(state, request));
    response.writeHead(answer.status, answer.headers).end();
}
// The chat's and the call's frames; false for any other path.
function frames(state, request, url, response) {
    const signedIn = memberOf(state, request) !== null;
    const call = /^\/embed\/call\/([1-9]\d{0,9}|shared)$/.exec(url.pathname)?.[1];
    let page;
    if (url.pathname === '/embed/chat') {
        const room = url.searchParams.get('room');
        page = framePage('chat', { ...FRAME_MESSAGES.chat.ready, room, signedIn });
    }
    else if (call === 'shared') {
        const live = state.options.sharedCall;
        page = framePage('call', live === undefined ? null : { ...FRAME_MESSAGES.call.ready, call: live, signedIn });
    }
    else if (call !== undefined) {
        page = framePage('call', { ...FRAME_MESSAGES.call.ready, call: Number(call), signedIn });
    }
    else {
        return false;
    }
    send(response, 200, 'text/html; charset=utf-8', page);
    return true;
}
// The website's own routes; false when the path is not one of them.
export function website(state, request, url, response) {
    const path = url.pathname;
    const game = /^\/api\/games\/([a-z0-9-]+)\/(authorize|account-changes)$/.exec(path);
    const { framed, members = [] } = state.options;
    if (game?.[1] !== undefined && game[2] !== undefined) {
        gameRoute(state, request, { slug: game[1], name: game[2], since: url.searchParams.get('since') }, response);
    }
    else if (path === '/login') {
        login(state, url, response);
    }
    else if (path === '/api/public/season') {
        response.setHeader('cache-control', 'public, max-age=60');
        // Every game slug the stand-in serves, with its card's state (since v0.52.0).
        const flags = Object.fromEntries(Object.keys(state.options.games).map((slug) => [slug, state.testersOnly.has(slug)]));
        send(response, 200, 'application/json', JSON.stringify(seasonFeed(Date.now(), flags)));
    }
    else if (/^\/media\/step-icons\/[0-9a-f]{32}\.webp$/.test(path)) {
        send(response, 200, 'image/webp', ICON);
    }
    else if (framed !== undefined) {
        return (switchRoute({
            slug: framed,
            members,
            soon: {
                on: () => state.testersOnly.has(framed),
                set: (on) => {
                    setSoon(state, framed, on);
                },
            },
        }, request, url, response) || frames(state, request, url, response));
    }
    else {
        return frames(state, request, url, response);
    }
    return true;
}
