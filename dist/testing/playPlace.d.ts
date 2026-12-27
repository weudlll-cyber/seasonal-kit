/**
 * @file   src/testing/playPlace.ts
 * @brief  Where a finding of a played match is, as the run and the comparison of runs match it.
 *
 * Responsibility: `placeOf(what)` is a finding's words without its names and numbers, so a part that
 *                 moved by some px stays one finding; in a list it keeps the row's place (./probeBase
 *                 `rowMark`) and drops the item a test id carries (since v0.64.0, BACKLOG 174).
 * Source:         moved out of ./playLoop.
 */
import type { Finding } from './playLoop.js';
export declare const placeOf: (what: string) => string;
export declare const MATCH = "match";
export declare const matchFinding: (at: number, what: string, picture: Buffer) => Finding;
