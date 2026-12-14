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
import { parseArgs } from 'node:util';

import { runCompare } from './compareCommand.js';
import { realDeps, stopStarted } from './compareReal.js';
import { cleanMade, defaultPlaces, placesFor } from './compareFolder.js';

const say = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

const game = /--(?:game|clean)[ =]([a-z0-9-]+)/.exec(process.argv.slice(2).join(' '))?.[1];
// The same places the run itself uses (`--root`, else SK_COMPARE_ROOT, else the game's folder).
const { root, repo } = parseArgs({
  args: process.argv.slice(2),
  options: { root: { type: 'string' }, repo: { type: 'string' } },
  strict: false,
}).values;
const text = (value: unknown, or: string): string => (typeof value === 'string' ? value : or);
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    stopStarted();
    // Only what the run made: a game's own files in its folder stay.
    if (game !== undefined) {
      cleanMade(placesFor(defaultPlaces(), text(root, ''), text(repo, '.')), game);
    }
    process.exit(130);
  });
}

process.exitCode = await runCompare(process.argv.slice(2), realDeps(say));
