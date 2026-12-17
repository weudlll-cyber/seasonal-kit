/**
 * @file   src/testing/playPage.ts
 * @brief  The report of a played match (K172): one self-contained picture page and a short summary.
 *
 * Responsibility: `playPage(game, record)` is one HTML document with every picture inside it: the
 *                 findings first (time, role, window, what, picture): those seen at rest and, in a
 *                 list of their own, those seen only while something moved; then the phase pictures grouped by phase, role
 *                 and window with their frame sequences, all at full size. `playSummary(game,
 *                 record)` is the Markdown of the findings per window and the probe's cost, for a
 *                 run page. Every text from the game is escaped.
 * Depends on:     ./playLoop (types)
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import type { Cost, PlayRecord } from './playLoop.js';
export declare const matchTime: (ms: number) => string;
export declare function costLine(costs: readonly Cost[]): string;
export declare const REPORT_SHEET = "report.css";
export declare const REPORT_CSS: string;
export declare function playPage(game: string, record: PlayRecord): string;
export declare function playSummary(game: string, record: PlayRecord): string;
