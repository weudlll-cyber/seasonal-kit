/**
 * @file   src/gateProofA.ts
 * @brief  SCRATCH, for the red-then-green proof of the dependency-cruiser gate on PR #232 (K272); reverted by the next commit.
 *
 * Responsibility: one half of an import cycle with gateProofB.ts (the cruiser reads `src/` only).
 * Source:         new for the proof, no source repository.
 */
import { proofB } from './gateProofB.js';

export const proofA = (): string => proofB();
