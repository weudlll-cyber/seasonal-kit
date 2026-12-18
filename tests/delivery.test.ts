/**
 * @file   tests/delivery.test.ts
 * @brief  The delivery notes ship in the package (v0.66.3, Bingo's finding on v0.66.0).
 *
 * Responsibility: `package.json` `files` names docs/DELIVERY.md, the file exists, and the latest release's
 *                 section is in it, so a game that adopts "as its DELIVERY section says" finds the steps beside
 *                 the code it installed.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json')) as { files: string[]; version: string };

describe('docs/DELIVERY.md in the package', () => {
  it('is named by `files`, and holds the section of the version it ships with', () => {
    expect(pkg.files).toContain('docs/DELIVERY.md');
    expect(read('docs/DELIVERY.md')).toContain(`v${pkg.version} for the games`);
  });
});
