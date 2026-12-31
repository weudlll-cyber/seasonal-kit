/** Seconds a unit took, by its key. */
export type Times = Readonly<Record<string, number>>;
/** The key of a unit: the names of its screens. */
export declare const keyOf: (unit: readonly {
    readonly name: string;
}[]) => string;
/**
 * The times in the file `path`; none where `path` is unset, empty or names no file. A file that is not a record of
 * numbers is refused: a balance that silently fell back would hide a typo.
 */
export declare function readTimes(path: string | undefined): Times;
/** The seconds of a unit by its key: as measured, else the mean of the measured, else 1. */
export declare function weigher(times: Times): (key: string) => number;
/** Writes the times; a file of a part that was cut short still holds the units it finished. */
export declare function writeTimes(path: string, times: Times): void;
