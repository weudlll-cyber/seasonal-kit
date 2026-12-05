#!/usr/bin/env node
/**
 * @file   src/testing/compareCli.ts
 * @brief  The command `sk-compare`: before/after images for a kit adoption, and `--clean` (K140).
 *
 * Responsibility: hands the process's arguments to ./compareCommand `runCompare`, prints its lines,
 *                 and on Ctrl+C or a termination signal stops the processes it started and deletes
 *                 what the run made, after which the process ends by itself.
 * Depends on:     ./compareCommand, ./compareFolder
 * Source:         new in the kit.
 */
import { runCompare } from './compareCommand.js';
import { realDeps, stopStarted } from './compareReal.js';
import { cleanGame, defaultPlaces } from './compareFolder.js';
const say = (line) => {
    process.stdout.write(`${line}\n`);
};
const game = /--(?:game|clean)[ =]([a-z0-9-]+)/.exec(process.argv.slice(2).join(' '))?.[1];
for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
        stopStarted();
        if (game !== undefined)
            cleanGame(defaultPlaces(), game);
        process.exit(130);
    });
}
process.exitCode = await runCompare(process.argv.slice(2), realDeps(say));
