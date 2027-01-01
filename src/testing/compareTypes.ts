/**
 * @file   src/testing/compareTypes.ts
 * @brief  The types of a compare run's verdict: a take, a result, the night, the verdict (test tools, step 2).
 *
 * Responsibility: the shapes `compareTakes` writes into `verdict.json` and the picture review reads
 *                 (./reviewFile, ./reviewGroups, ./reviewCheck), in one file so that the review does not import the
 *                 compare and the compare the review (no circular import). Types only, no code.
 * Depends on:     ./reviewDifference (types)
 * Source:         moved out of `compareTakes.ts` (picture review, K379).
 */
import type { Difference, Region } from './reviewDifference.js';

export interface Take {
  readonly label: string;
  readonly dir: string;
}

export type Kind = 'changed' | 'unchanged' | 'notComparable';

// One picture of one take against the same picture of the base.
export interface Result {
  readonly take: string;
  readonly screen: string;
  readonly size: string;
  readonly scheme: string;
  readonly mode: string;
  readonly kind: Kind;
  // For a changed picture: how many pixels differ, the box round them ("412x96" or "sizes differ") and
  // the side-by-side image's path under the verdict's folder.
  readonly pixels?: number;
  readonly area?: string;
  readonly image?: string;
  // For the picture review: where the change is, its kind, the marked part under it and the group it is in.
  readonly region?: Region;
  readonly difference?: Difference;
  readonly part?: string;
  readonly group?: string;
  // For a picture that cannot be compared.
  readonly reason?: string;
}

export interface Night {
  readonly new: readonly string[];
  readonly gone: readonly string[];
  readonly stayed: readonly string[];
}

export interface Verdict {
  readonly base: string;
  readonly takes: readonly string[];
  readonly results: readonly Result[];
  // The picture review's group count for this run (./reviewFile): `sk-review check` holds the review to it.
  readonly review?: { readonly groups: number };
  // Against the night before, where there was one.
  readonly night?: Night;
}
