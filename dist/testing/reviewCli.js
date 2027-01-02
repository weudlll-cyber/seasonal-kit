#!/usr/bin/env node
/**
 * @file   src/testing/reviewCli.ts
 * @brief  The bin `sk-review`: hands the process's arguments to ./reviewCommand (picture review, K379).
 *
 * Responsibility: prints the lines of `runReview` and ends with its code.
 * Depends on:     ./reviewCommand
 * Source:         new in the kit (picture review, K379).
 */
import { runReview } from './reviewCommand.js';
process.exitCode = runReview(process.argv.slice(2), (line) => {
    process.stdout.write(`${line}\n`);
});
