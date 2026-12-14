export declare const MARKER = ".sk-compare";
export interface Places {
    readonly root: string;
    readonly cloneRoot: string;
}
export declare function withRoot(places: Places, root: string | undefined): Places;
export declare function defaultPlaces(): Places;
export declare function placesFor(places: Places, root: string | undefined, repo: string): Places;
export declare function checkedGame(game: string): string;
export declare function within(root: string, ...parts: string[]): string;
export declare const cloneFolder: (places: Places, game: string) => string;
export interface Deleted {
    readonly deleted: readonly string[];
    readonly left: readonly string[];
}
export declare function cleanGame(places: Places, game: string): Deleted;
export declare function cleanClone(places: Places, game: string): Deleted;
export declare function cleanMade(places: Places, game: string): Deleted;
export declare function freshFolder(places: Places, game: string, kitVersion: string): string;
