/**
 * @file   src/testing/recordingStandIn.ts
 * @brief  Stand-ins of the same shape for the values of fields a game names (K376): a seed, a commitment hash, a result's
 *         secret, so a screen that shows them can be recorded.
 *
 * Responsibility: `fieldStandIns(fields)` gives a table that replaces, in everything a recording holds, the value of every
 *                 key a game named with a stand-in of the same shape: the same length, a hex string stays hex (lower or
 *                 upper case), a digit stays a digit, a letter a letter of the same case, any other character as it is;
 *                 a number keeps its digit count. The stand-in is made from the order the values are met and the key's
 *                 name, never from the value, so the real value cannot be read back from it, and the same value is the
 *                 same stand-in for the table's life (every recording of a run). Only the named keys are touched: a
 *                 secret under any other key is still refused by `parseRecording`. `keysOf` gives the named keys, which
 *                 the recorder passes to `parseRecording` as open keys: what they hold is already a stand-in.
 * Depends on:     ./recording (types), node:crypto
 * Used by:        ./playRecorder.ts
 * Source:         new in the kit (K376), from Mini Games' seed and commitment hex on its verify and proof cards and
 *                 Cases' `result.secret` (the games' step A, 2027-01-01).
 */
import { createHash } from 'node:crypto';

import type { Json, NotSecret } from './recording.js';

/** A key of the game's own whose values are real and must not be written: each is replaced, with its reason (K376). */
export type StandInField = NotSecret;

const HEX_LOWER = /^[0-9a-f]+$/;
const HEX_UPPER = /^[0-9A-F]+$/;

// A run of hex digits of the length asked, from the key and the order number: sha256 chained as far as needed.
function digits(key: string, order: number, length: number): string {
  let out = '';
  let block = `${key}|${String(order)}`;
  while (out.length < length) {
    block = createHash('sha256').update(block).digest('hex');
    out += block;
  }
  return out.slice(0, length);
}

// The stand-in of one string: the same shape, from the digits of the order number.
function shaped(text: string, key: string, order: number): string {
  const hex = digits(key, order, text.length);
  // A run of digits stays decimal (it is hex too, and a number must stay a number).
  if (/^\d+$/.test(text))
    return Array.from(hex)
      .map((c) => String(Number.parseInt(c, 16) % 10))
      .join('');
  if (HEX_LOWER.test(text)) return hex;
  if (HEX_UPPER.test(text)) return hex.toUpperCase();
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return Array.from(text)
    .map((char, i) => {
      const n = Number.parseInt(hex[i] ?? '0', 16);
      if (/\d/.test(char)) return String(n % 10);
      if (/\p{Ll}/u.test(char)) return letters[n + (i % 10)] ?? 'a';
      if (/\p{Lu}/u.test(char)) return (letters[n + (i % 10)] ?? 'a').toUpperCase();
      return char;
    })
    .join('');
}

/** The keys a game named, each once and with its reason; a key without either is refused. */
export function keysOf(fields: readonly StandInField[], name = 'recorder'): ReadonlySet<string> {
  for (const { key, reason } of fields) {
    if (key === '' || reason.trim() === '')
      throw new Error(`${name}: a field that is replaced needs its name and a reason`);
  }
  return new Set(fields.map((field) => field.key));
}

// A container of a recording: its slots, by name for an object and by index for an array.
type Slots = Record<string, Json>;
const isSlots = (item: Json): item is Slots => typeof item === 'object' && item !== null;

export function fieldStandIns(fields: readonly StandInField[]): {
  readonly replace: <T extends Json>(value: T) => T;
} {
  const keys = keysOf(fields);
  // One table for each key: the value met, the order it was met in.
  const met = new Map<string, Map<string, number>>();
  const orderOf = (key: string, value: string): number => {
    const table = met.get(key) ?? new Map<string, number>();
    met.set(key, table);
    const known = table.get(value);
    if (known !== undefined) return known;
    table.set(value, table.size + 1);
    return table.size;
  };
  // Below a named key every string and number is a stand-in, in place; a boolean or null stays.
  const replaceBelow = (slots: Slots, key: string): void => {
    for (const [name, item] of Object.entries(slots)) {
      if (typeof item === 'string') {
        slots[name] = shaped(item, key, orderOf(key, item));
      } else if (typeof item === 'number') {
        const text = String(Math.abs(Math.trunc(item)));
        slots[name] = Number(shaped(text, key, orderOf(key, text)).replace(/^0(?=\d)/, '1'));
      } else if (isSlots(item)) {
        replaceBelow(item, key);
      }
    }
  };
  // Elsewhere the walk only looks for the named keys; a named key's value is wrapped so a plain string or
  // number under it is replaced the same way as one inside an object.
  const walk = (slots: Slots): void => {
    for (const [name, item] of Object.entries(slots)) {
      if (keys.has(name)) {
        const wrapped: Slots = { value: item };
        replaceBelow(wrapped, name);
        slots[name] = wrapped['value'] ?? null;
      } else if (isSlots(item)) {
        walk(item);
      }
    }
  };
  return {
    replace: <T extends Json>(value: T): T => {
      const copy = structuredClone(value);
      if (isSlots(copy)) walk(copy);
      return copy;
    },
  };
}
