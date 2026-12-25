/**
 * @file   src/testing/probeBlocks.ts
 * @brief  The probe's rule for the kit's base blocks: no block gets less space than its minimum (K262).
 *
 * Responsibility: `shortBlocks` finds each shown element that carries `data-sk-block="<name>"` (the
 *                 root of a base block, set by the kit's own component) and judges its box against
 *                 `blockLeast(name)`, the table of docs/HANDBOOK.md "Where a part stops shrinking or
 *                 growing": a least height and width in px, and for a part that fills its place
 *                 (`fills`: a banner its row's width, the help panel the whole play area) that it does
 *                 fill it. A block that is hidden (`display: none`, a closed layer) is not judged. An
 *                 unknown name is a finding too, so a block cannot be added without its minimum. The
 *                 finding names the block, the box it got and the least. Only measures the box of the
 *                 block as a whole; the controls inside are held by ./probeTargets' 44 px rule.
 *                 Like ./probeBase they are put into the page as source text, so `blockLeast` keeps its
 *                 table inside its own body.
 * Depends on:     ./probeBase (types)
 * Source:         new in the kit (K262).
 */
import type { Base, Steps } from './probeBase.js';
declare function blockLeast(name: string): {
    height: number;
    width: number;
    fills: string;
} | null;
declare function fillShort(el: Element, fills: string, box: DOMRect): string;
declare function shortBlocks(b: Base): Steps<string[]>;
export declare const BLOCKS: {
    blockLeast: typeof blockLeast;
    fillShort: typeof fillShort;
    shortBlocks: typeof shortBlocks;
};
export type Blocks = typeof BLOCKS;
export {};
