/**
 * @file   tests/workflowText.ts
 * @brief  How the workflow tests read a repository file and its `on:` block, once (audit 2026-12-26, 12-2).
 *
 * Responsibility: `readText(path)` is a file of the repository as text with LF line ends (a checkout on a
 *                 PC may have CRLF); `triggersOf(text)` is the lines of a workflow's `on:` block, up to the
 *                 next key at the left edge. Tests only; it is not part of the package.
 * Depends on:     node:fs
 * Source:         new in the kit (the copies were in static-nightly, knip and changes-workflow).
 */
import { readFileSync } from 'node:fs';

export const readText = (path: string): string =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

export const triggersOf = (text: string): string => /\non:\n((?: .*\n|\n)+)/.exec(text)?.[1] ?? '';
