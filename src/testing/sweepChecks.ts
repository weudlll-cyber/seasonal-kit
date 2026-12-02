/**
 * @file   src/testing/sweepChecks.ts
 * @brief  Which of the sweep's checks a run makes (since v0.47.0).
 *
 * Responsibility: a sweep's `checks` names them: `probe` (overflow, cut text, small and overlapping
 *                 controls, fitted roots, text sizes; ./probe), `floors` (the items wholly in sight;
 *                 ./sweepFloors), `axe` (all of axe's rules) and `contrast` (axe's `color-contrast`
 *                 rule alone). Without `checks` a run is the full one it was: the probe, the floors
 *                 and axe, as `axe: false` or an `axe` finder leaves it. `axe` and `contrast` together
 *                 are `axe`, which holds contrast. `axe: false` still turns axe off, by name, whatever
 *                 `checks` says. A name that is none of the four, or a choice that leaves nothing to
 *                 check, is refused with a sentence, as a sweep with nothing to see is. A narrowed
 *                 re-check after a fix names only what the fix can have changed (HANDBOOK, K127).
 * Source:         new in the kit (owner's request of 2026-11-27, from Mini Games' re-checks).
 */

export type Check = 'probe' | 'floors' | 'axe' | 'contrast';

export interface Checks {
  readonly probe: boolean;
  readonly floors: boolean;
  // All of axe's rules, only the contrast rule, or axe not run.
  readonly axe: 'full' | 'contrast' | false;
}

const KNOWN: readonly Check[] = ['probe', 'floors', 'axe', 'contrast'];

export function checksOf(requested: readonly Check[] | undefined, axeGiven: boolean): Checks {
  if (requested === undefined) {
    return { probe: true, floors: true, axe: axeGiven ? 'full' : false };
  }
  for (const name of requested) {
    if (!KNOWN.includes(name)) {
      throw new Error(`the sweep's checks are ${KNOWN.join(', ')}, not "${name}"`);
    }
  }
  const axe = requested.includes('axe')
    ? 'full'
    : requested.includes('contrast')
      ? 'contrast'
      : false;
  const checks: Checks = {
    probe: requested.includes('probe'),
    floors: requested.includes('floors'),
    axe: axeGiven ? axe : false,
  };
  if (!checks.probe && !checks.floors && checks.axe === false) {
    throw new Error(
      'the sweep has no check to make: its checks are empty, or only axe, which is off',
    );
  }
  return checks;
}
