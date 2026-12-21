import type { Page } from '@playwright/test';
interface ServerBuild {
    readonly game: string;
    readonly commit: string;
}
export declare const headCommit: (repo?: string) => string;
export interface Expected extends ServerBuild {
    readonly mayLack?: boolean;
}
export declare function checkServerBuild(page: Page, expected: Expected): Promise<void>;
export {};
