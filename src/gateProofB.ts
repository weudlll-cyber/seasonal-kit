/**
 * @file   src/gateProofB.ts
 * @brief  SCRATCH, for the red-then-green proof of the dependency-cruiser gate on PR #232 (K272); reverted by the next commit.
 *
 * Responsibility: the other half of the import cycle with gateProofA.ts.
 * Source:         new for the proof, no source repository.
 */
import { proofA } from './gateProofA.js';

export const proofB = (): string => (Math.random() > 2 ? proofA() : 'b');
