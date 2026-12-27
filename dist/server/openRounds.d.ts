declare const OPEN_ROUNDS_VERSION = 1;
export declare const OPEN_ROUNDS_CACHE_CONTROL = "public, max-age=30";
export interface OpenRoundInput {
    readonly id: string;
    readonly title: string;
    readonly kind: string;
    readonly startsAt: Date | string | null;
    readonly signupClosesAt: Date | string | null;
    readonly players: number;
    readonly maxPlayers: number | null;
    readonly joinUrl: string;
}
export interface OpenRound {
    readonly id: string;
    readonly title: string;
    readonly kind: string;
    readonly startsAt: string | null;
    readonly signupClosesAt: string | null;
    readonly players: number;
    readonly maxPlayers: number | null;
    readonly joinUrl: string;
}
export interface OpenRoundsPage {
    readonly version: typeof OPEN_ROUNDS_VERSION;
    readonly rounds: readonly OpenRound[];
}
export type OpenRoundDrop = 'id' | 'title' | 'time' | 'count' | 'joinUrl' | 'closed';
export interface OpenRoundsOptions {
    readonly origin: string;
    readonly now?: number;
    readonly onDrop?: (id: string, why: OpenRoundDrop) => void;
}
export declare function openRoundsPage(rounds: Iterable<OpenRoundInput>, options: OpenRoundsOptions): OpenRoundsPage;
export {};
