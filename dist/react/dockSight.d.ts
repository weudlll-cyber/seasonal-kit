import type { ChatArrivals } from '../chatArrivals.js';
import type { ChatView } from '../chatEmbed.js';
export interface DockSightValue {
    readonly visible: boolean;
    readonly view: ChatView;
    readonly arrivals: ChatArrivals;
}
export declare const DockSight: import("react").Context<DockSightValue | null>;
export declare function useDockSight(): DockSightValue | null;
export declare function useDockArrivals(): ChatArrivals | null;
export type DockView = 'desktop' | 'phone';
export declare function useDockView(): DockView;
