/**
 * @file   src/figureDraw.ts
 * @brief  The player figure's drawing helpers: SVG elements and movable groups from numbers and
 *         fixed names only (K153).
 *
 * Responsibility: `el` writes one SVG element from a tag and attributes whose values are numbers
 *                 (rounded to two decimals) or strings from the kit's own tables; nothing a user
 *                 typed ever reaches it. `INK` is the dark outline every shape carries (`inked` draws with it). `part`
 *                 writes a movable group: class `sk-fig-<name>`, `data-sk-part`, its pivot (the
 *                 joint) in `data-sk-pivot`, and `transform="translate(pivot) rotate(turn)"`, so
 *                 the group's own drawing has the joint at 0 0 and a later animation only changes
 *                 the rotation (or adds a translation) of a group, never the drawing.
 * Source:         new in the kit (K153).
 */
export declare const INK = "#22202a";
export declare const SHOE = "#2d2a30";
type Value = string | number;
export declare function nums(strings: TemplateStringsArray, ...values: readonly number[]): string;
export declare function pick<T>(table: readonly T[], i: number): T;
export declare function el(tag: string, attrs: Readonly<Record<string, Value>>): string;
export declare function inked(fill: string, width?: number): Readonly<Record<string, Value>>;
export declare function lined(stroke: string, width: number): Readonly<Record<string, Value>>;
export declare function outlinedLine(path: string, colour: string, width: number): string;
export type Pivot = readonly [number, number];
export declare function part(name: string, pivot: Pivot, body: string, turn?: number): string;
export declare const still: (name: string, body: string) => string;
export {};
