import type { ChatArrivals } from '../chatArrivals.js';
import type { ChatView } from '../chatEmbed.js';
import { type DockView } from '../viewMarks.js';
export interface DockSightValue {
    readonly visible: boolean;
    readonly view: ChatView;
    readonly arrivals: ChatArrivals;
}
export declare const DockSight: import("react").Context<DockSightValue | null>;
export declare function useDockSight(): DockSightValue | null;
export declare function useDockArrivals(): ChatArrivals | null;
export type { DockView };
export declare function useViewMarks(listener?: (view: DockView) => void): void;
export declare function useViewHeight(): number;
export declare function useDockView(): DockView;
