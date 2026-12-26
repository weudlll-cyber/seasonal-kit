/** What to show for a failed call: the server's sentence where it answered with one. */
export declare function sentenceOf(error: unknown): string;
export interface Action {
    readonly busy: boolean;
    readonly error: string | null;
    readonly run: (action: () => Promise<unknown>) => Promise<boolean>;
}
export declare function useAction(): Action;
