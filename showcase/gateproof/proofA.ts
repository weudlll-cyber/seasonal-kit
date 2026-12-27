/**
 * @file   showcase/gateproof/proofA.ts
 * @brief  SCRATCH, for the red-then-green proof of the five gates on PR #232 (K272); reverted by the next commit.
 *
 * Responsibility: one deliberate new finding for each gate: an unused file and export (knip), a copy of a block in
 *                 proofB.ts (jscpd), an import cycle with proofB.ts (dependency-cruiser), a nested conditional
 *                 (sonarjs).
 * Source:         new for the proof, no source repository.
 */
import { proofBTotal } from './proofB.js';

export const proofAPick = (n: number): string => (n > 2 ? (n > 5 ? 'many' : 'some') : 'few');

export function proofATotal(rows: number[]): number {
  let sum = 0;
  let count = 0;
  for (const row of rows) {
    if (row > 0) {
      sum += row * 2;
      count += 1;
    }
  }
  const average = count === 0 ? 0 : sum / count;
  const label = ['rows', String(count), 'sum', String(sum), 'average', String(average)].join(' ');
  return label.length + proofBTotal.length;
}
