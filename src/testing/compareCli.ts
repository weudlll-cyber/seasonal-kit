#!/usr/bin/env node
/**
 * @file   src/testing/compareCli.ts
 * @brief  The command `sk-compare`: before/after images for a kit adoption, `--clean` (K140), and `takes`,
 *         two or more takes set against each other (test tools, step 2).
 *
 * Responsibility: `sk-compare takes ...` hands the arguments to ./compareTakesCommand `runTakes`. Anything else
 *                 hands the process's arguments to ./compareCommand `runCompare`, prints its lines, and on
 *                 Ctrl+C or a termination signal stops the processes it started and deletes what the run made,
 *                 after which the process ends by itself.
 * Depends on:     ./compareCommand, ./compareFolder, ./compareReal, ./compareTakesCommand
 * Source:         new in the kit.
 */
import { parseArgs } from 'node:util';

import { OPTIONS, runCompare } from './compareCommand.js';
import { realDeps, stopStarted } from './compareReal.js';
import { checkedGame, cleanMade, defaultPlaces, placesFor } from './compareFolder.js';
import { runTakes } from './compareTakesCommand.js';

const say = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

// The adoption's comparison: the same reading of the command line as the run's (./compareCommand OPTIONS), but
// not strict: a bad line still stops what the run started. Only a name `checkedGame` accepts is cleaned up.
function adopt(args: readonly string[]): Promise<number> {
  const { values } = parseArgs({ args: [...args], options: OPTIONS, strict: false });
  const text = (value: unknown, or: string): string => (typeof value === 'string' ? value : or);
  const game = ((): string | undefined => {
    try {
      return checkedGame(text(values.game ?? values.clean, ''));
    } catch {
      return undefined;
    }
  })();
  const { root, repo } = values;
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
  return runCompare([...args], realDeps(say));
}

const args = process.argv.slice(2);
process.exitCode = args[0] === 'takes' ? runTakes(args.slice(1), say) : await adopt(args);
