/**
 * @file   showcase/stepSamples.ts
 * @brief  The sample step badges of a member, with the showcase's own icons.
 *
 * Responsibility: `SAMPLE_STEPS`, a member's three steps as the website sends them, at the address the
 *                 contract names (the files are showcase/public/media/step-icons/). ./Headers.tsx
 *                 uses all three, ./StepLists.tsx the first two. Never shipped.
 * Source:         new in the kit (audit 2026-12-26, 05-16: the two screens each wrote the icons).
 */
import type { Step } from '../src/stepShape.js';

const icon = (n: number): string => `/media/step-icons/${String(n).padStart(32, '0')}.webp`;

export const SAMPLE_STEPS: readonly Step[] = [
  { ladder: 'holder', name: 'Diamond holder', icon: icon(1) },
  { ladder: 'farmer', name: 'Golden farmer', icon: icon(2) },
  { ladder: 'investor', name: 'Early investor', icon: icon(3) },
];
