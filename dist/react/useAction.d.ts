/** A game's own sentences for the plain cases; each one left out keeps the kit's (K347). */
export interface ActionWords {
    readonly failed?: string;
    readonly noAnswer?: string;
    readonly refused?: string;
    readonly answered?: (status: number) => string;
}
/**
 * What to show for a failed call: the server's sentence where it answered with one, else the
 * game's own `words` or the kit's plain ones.
 */
export declare function sentenceOf(error: unknown, words?: ActionWords): string;
export interface Action {
    readonly busy: boolean;
    readonly error: string | null;
    readonly run: (action: () => Promise<unknown>) => Promise<boolean>;
}
export declare function useAction(words?: ActionWords): Action;
