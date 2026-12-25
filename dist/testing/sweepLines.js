export function linesOf(seen) {
    const named = (l, list) => list.map((i) => `${l}: ${i}`);
    return [
        ...(seen.hScroll ? ['the page scrolls sideways'] : []),
        ...named('outside the window', seen.outside),
        ...named('cut text', seen.cut),
        ...named('small control', seen.smallTargets),
        ...named('overlapping control', seen.overlaps),
        ...named('clipped fitted root', seen.clippedFits),
        ...named('fitted screen scrolls in a window it should fit', seen.fitScrolls),
        ...named('fixed parts over one another', seen.fixedOverlaps),
        ...named('content in a collapsed box', seen.collapsedFits),
        ...named('content under the sign', seen.signOverlaps),
        ...named('a box whose height depends on the sign', seen.signJumps),
        ...named('the sign’s words outside their strip', seen.signWords),
        ...named('a part over text or a control', seen.coveredParts),
        ...named('a panel with nothing in it', seen.emptyPanels),
        ...named('the same row twice', seen.twinRows),
        ...named('a block under its minimum space', seen.shortBlocks),
        ...named('text size outside the tokens', seen.textSizes),
        ...seen.moving,
    ];
}
