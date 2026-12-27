/**
 * @file   src/vite.ts
 * @brief  The kit's Vite plugin: serves ../browser/theme-init.js as `<base>theme-init.js`.
 *
 * Responsibility: two plugins. `themeInit()`: a game's index.html loads `<script src="theme-init.js">`
 *                 (an external file before the first paint, as a strict CSP needs) from its own
 *                 copy in public/. With `themeInit()` in its Vite plugins a game drops that copy
 *                 and keeps the tag: in development the file is answered at the base path, in a
 *                 build it is written as `theme-init.js` beside index.html, unhashed, so the
 *                 relative src finds it under any base (`/games/<slug>/`). `buildStamp(game)`
 *                 writes the server's build badge, `<meta name="sk-build">` with the game and the
 *                 short commit (`SK_BUILD_COMMIT`, else git, asked each time the page is made;
 *                 `-dirty` where the working tree has uncommitted changes), which sk-play and
 *                 sk-compare read before they measure (K178).
 * Source:         new; replaces seasonal-mini-games and seasonal-bingo-royale
 *                 apps/web/public/theme-init.js (copies) with one file in the kit.
 * Depends on:     vite (types only, an optional peer: a game brings its own Vite), node:fs,
 *                 node:child_process, git
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const git = (args) => execFileSync('git', [...args], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
}).trim();
// The commit the page is made from, marked `-dirty` where the working tree has changes that are in no
// commit (since v0.64.0); 'unknown' without git (a build that passes none). A commit that is given is
// taken as given.
function commitNow() {
    const given = process.env['SK_BUILD_COMMIT'];
    if (given !== undefined && given !== '')
        return given.slice(0, 12);
    try {
        const commit = git(['rev-parse', '--short=12', 'HEAD']);
        return git(['status', '--porcelain']) === '' ? commit : `${commit}-dirty`;
    }
    catch {
        return 'unknown';
    }
}
export function buildStamp(game) {
    return {
        name: 'seasonal-kit:build-stamp',
        transformIndexHtml: () => [
            {
                tag: 'meta',
                attrs: { name: 'sk-build', content: JSON.stringify({ game, commit: commitNow() }) },
                injectTo: 'head',
            },
        ],
    };
}
const FILE = 'theme-init.js';
// The early script, read from the installed kit: browser/ sits beside dist/ (package "files").
const source = () => readFileSync(new URL(`../browser/${FILE}`, import.meta.url), 'utf8');
export function themeInit() {
    let path = `/${FILE}`;
    return {
        name: 'seasonal-kit:theme-init',
        configResolved(config) {
            path = `${config.base}${FILE}`;
        },
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                // The tag's relative src under the base, with or without a cache-busting query.
                if (req.url?.split('?')[0] !== path) {
                    next();
                    return;
                }
                res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
                res.end(source());
            });
        },
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: FILE, source: source() });
        },
    };
}
