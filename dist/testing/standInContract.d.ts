import type { Step } from '../stepShape.js';
export interface StandInMember {
    readonly id: number;
    readonly name: string;
    readonly role: 'member' | 'organiser' | 'admin';
    readonly canHost?: boolean;
    readonly canTest?: boolean;
    readonly emailVerified?: boolean;
    readonly steps?: readonly Step[];
    readonly figure?: string;
}
export declare const STAND_IN_FIGURES: readonly string[];
export declare function standInFigure(member: StandInMember): string;
export interface AuthorizeRequest {
    readonly method: string;
    readonly originalMethod: string | undefined;
    readonly origin: string | undefined;
    readonly siteOrigin: string;
    readonly testersOnly?: boolean;
}
export interface AuthorizeAnswer {
    readonly status: 204 | 403 | 405;
    readonly headers: Readonly<Record<string, string>>;
}
export declare function authorize(request: AuthorizeRequest, member: StandInMember | null): AuthorizeAnswer;
export declare const SESSION_COOKIE = "se.sid";
export declare const sessionCookieHeader: (id: number | string) => string;
export declare function sessionMemberId(cookie: string | undefined): string | undefined;
export interface AccountFeedAnswer {
    readonly status: 200 | 400;
    readonly body: Readonly<Record<string, unknown>>;
}
export declare function accountFeed(since: string | null): AccountFeedAnswer;
export declare function seasonFeed(now: number, testersOnly?: Readonly<Record<string, boolean>>): Readonly<Record<string, unknown>>;
export interface OpenRoundsRead {
    readonly rounds: readonly Readonly<Record<string, unknown>>[];
    readonly dropped: readonly string[];
}
export declare function checkOpenRounds(page: unknown, origin: string, now: number): OpenRoundsRead;
