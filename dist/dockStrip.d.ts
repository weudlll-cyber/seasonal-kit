/** The docked chat strip's limits in px: the least a game may set (K126) and the full strip of a tall window. */
export declare const DOCK_STRIP: {
    readonly least: 100;
    readonly full: 190;
};
export declare function dockStripHeight(windowHeight: number, element?: Element): number;
