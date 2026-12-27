/**
 * @file   tests/gitleaks-image.test.ts
 * @brief  The pre-commit scan and CI run the same gitleaks image.
 *
 * Responsibility: `scripts/gitleaks-staged.sh` names the gitleaks image and its digest by hand;
 *                 Renovate bumps only the `GITLEAKS_IMAGE` line of `.github/workflows/ci.yml`, so
 *                 the two strings must be equal or the two scans run different versions.
 * Source:         new in the kit (audit 2026-12-26, 04-7).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('the gitleaks image', () => {
  it('is the same in the pre-commit script and in the CI workflow', () => {
    const inCi = /^ {2}GITLEAKS_IMAGE: (\S+)$/m.exec(read('.github/workflows/ci.yml'))?.[1];
    const inScript = /^IMAGE=(\S+)$/m.exec(read('scripts/gitleaks-staged.sh'))?.[1];
    expect(inCi).toMatch(/^ghcr\.io\/gitleaks\/gitleaks:v[\d.]+@sha256:[0-9a-f]{64}$/);
    expect(inScript).toBe(inCi);
  });
});
