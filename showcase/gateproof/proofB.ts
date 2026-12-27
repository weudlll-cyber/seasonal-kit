/**
 * @file   showcase/gateproof/proofB.ts
 * @brief  SCRATCH, for the red-then-green proof of the five gates on PR #232 (K272); reverted by the next commit.
 *
 * Responsibility: the other half of the import cycle and of the copied block in proofA.ts.
 * Source:         new for the proof, no source repository.
 */
import { proofATotal } from './proofA.js';

export const proofBTotal = 'b';

export function proofBRows(rows: number[]): number {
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
  return label.length + proofATotal([]);
}
