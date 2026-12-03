/**
 * @file   src/testing/websiteStandIn.ts
 * @brief  A stand-in of the Seasonal Entertainment website for a game's browser tests: one local
 *         server that is the website and its proxy.
 *
 * Responsibility: `startWebsiteStandIn(options)` listens on 127.0.0.1 (a free port, or `port`) and answers
 *                 as the website and its proxy do for the named games:
 *                 - the sign-in: `<base>/auth/website` through the proxy (./standInProxy) with the
 *                   website's authorize decision (./standInContract) for the member whose `se.sid`
 *                   cookie the browser carries; `GET /api/games/<slug>/authorize` itself, which
 *                   answers 500 to a request carrying the game's proxy secret header (since
 *                   v0.34.0: the secret never reaches the website);
 *                 - `/login?next=` sets that cookie for the member the test chose (`signInAs`) and
 *                   returns to a local `next` under `/games/`;
 *                 - `/api/public/season`, `/media/step-icons/<32 hex>.webp`; the account-changes
 *                   feed with nothing in it (since v0.46.0); `/login?as=<id>` signs in the member
 *                   named, for that browser alone; with the option `framed`, `/preview/` shows the
 *                   game under a switch between the members (./standInSwitch, since v0.46.0);
 *                 - `/embed/chat?room=`, `/embed/call/<id>` and `/embed/call/shared`
 *                   (./standInFrames);
 *                 - every other path under a game's base goes to its app, WebSockets too.
 *                 `openRounds(slug)` reads the game's open rounds as the website does. A game not
 *                 named answers 404, as a switched-off game does. `close()` ends every connection.
 *                 Since v0.36.0 a member may be unverified (`emailVerified: false`), the chat's
 *                 frame shows its room and theme, and `keepAliveMs` sets how long an idle
 *                 connection is kept. A login page of its own is the game's to test.
 *                 ./preview (since v0.40.0) puts it before a game's dev server.
 *                 Test code only; it holds no real session and signs in whoever the test names.
 *                 The website's own routes are in ./standInSite (moved there in v0.46.0).
 * Depends on:     node:http, ./standInContract, ./standInProxy, ./standInSite
 * Source:         new in the kit (K74), the contract half of seasonal-mini-games
 *                 e2e/websiteStub.ts at 9e3c6f3, seasonal-cases e2e/websiteStub.ts at 073f9ad and
 *                 seasonal-bingo-royale e2e/websiteStack.ts at 8d20904. Their databases, nginx
 *                 containers and ports stay in the games.
 * Spec:           website docs/GAME-INTEGRATION.md at cc743b9
 */
import http, {} from 'node:http';
import { checkOpenRounds } from './standInContract.js';
import { appHeaders, forward, forwardUpgrade, } from './standInProxy.js';
import { asked, send, targetOf, website } from './standInSite.js';
// Whether this game's card says "Coming soon" (since v0.50.0).
const soon = (state, target) => state.testersOnly.has(target.base.slice('/games/'.length));
function handle(state, request, response) {
    const url = new URL(request.url ?? '/', 'http://stand-in');
    if (website(state, request, url, response))
        return;
    const target = targetOf(state, url.pathname);
    if (target === null || url.pathname.startsWith(`${target.base}/metrics`)) {
        send(response, 404, 'text/plain', 'not found');
        return;
    }
    const headers = appHeaders(request, target, () => asked(state, request, request.method), soon(state, target));
    if ('redirect' in headers && typeof headers.redirect === 'string') {
        response.writeHead(302, { location: headers.redirect }).end();
        return;
    }
    forward(request, response, target.game.app, headers);
}
function upgrade(state, request, socket) {
    const target = targetOf(state, new URL(request.url ?? '/', 'http://stand-in').pathname);
    if (target === null) {
        socket.destroy();
        return;
    }
    const headers = appHeaders(request, target, () => asked(state, request, request.method), soon(state, target));
    if ('redirect' in headers && typeof headers.redirect === 'string')
        socket.destroy();
    else
        forwardUpgrade(request, socket, target.game.app, headers);
}
async function readOpenRounds(state, slug, publicOrigin = state.origin.replace(/^http:/, 'https:')) {
    const target = targetOf(state, `/games/${slug}`);
    if (target === null)
        throw new Error(`no game ${slug} at the stand-in`);
    const answer = await fetch(new URL(`${target.base}/api/public/open-rounds`, target.game.app));
    if (!answer.ok)
        throw new Error(`the game answered ${String(answer.status)}`);
    // The website reads the page at its own https origin, so join links must be on it.
    return checkOpenRounds(await answer.json(), publicOrigin, Date.now());
}
export async function startWebsiteStandIn(options) {
    const state = {
        options,
        origin: '',
        chosen: null,
        testersOnly: new Set(options.testersOnly ?? []),
    };
    const server = http.createServer((request, response) => {
        handle(state, request, response);
    });
    server.keepAliveTimeout = options.keepAliveMs ?? server.keepAliveTimeout;
    // Upgraded sockets are no longer the server's own, so they are kept to be closed.
    const upgraded = new Set();
    server.on('upgrade', (request, socket) => {
        upgraded.add(socket);
        upgrade(state, request, socket);
    });
    // A port that is taken is the caller's to hear of.
    await new Promise((done, failed) => {
        server.once('error', failed);
        server.listen(options.port ?? 0, '127.0.0.1', done);
    });
    state.origin = `http://127.0.0.1:${String(server.address().port)}`;
    return {
        origin: state.origin,
        signInAs: (memberId) => {
            state.chosen = memberId;
        },
        setTestersOnly: (slug, on) => {
            if (on)
                state.testersOnly.add(slug);
            else
                state.testersOnly.delete(slug);
        },
        sessionCookie: (memberId) => ({ name: 'se.sid', value: String(memberId), url: state.origin }),
        openRounds: (slug, publicOrigin) => readOpenRounds(state, slug, publicOrigin),
        close: () => new Promise((done) => {
            for (const socket of upgraded)
                socket.destroy();
            server.close(() => {
                done();
            });
            server.closeAllConnections();
        }),
    };
}
