/**
 * @file   tests/css.ts
 * @brief  Test helper: read the kit's stylesheets and one rule of them, for the tests that pin a
 *         stylesheet's text.
 *
 * Responsibility: `sheet` joins the named files of css/ (comments left out); `rule` gives the
 *                 declarations of the rule whose selector is exactly the one asked for. One reader,
 *                 so a stylesheet test does not read files in its own way.
 * Depends on:     node:fs, node:path
 * Source:         new in the kit; the readers of the resultPanel, resultFrameless, stepBadges and
 *                 seasonIcon tests, joined (audit 08-16).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

// By path from the repository's root, which is the working directory of a test run.
export function sheet(...names: string[]): string {
  return names
    .map((name) => readFileSync(path.resolve('css', name), 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}

// The declarations of the rule whose selector is exactly `selector` ('' when there is none).
export function rule(css: string, selector: string): string {
  const at = css.indexOf(`${selector} {`);
  return at < 0 ? '' : css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
}
