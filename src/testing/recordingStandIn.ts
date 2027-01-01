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
  if (/^[0-9]+$/.test(text))
    return Array.from(hex)
      .map((c) => String(Number.parseInt(c, 16) % 10))
      .join('');
  if (HEX_LOWER.test(text)) return hex;
  if (HEX_UPPER.test(text)) return hex.toUpperCase();
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return Array.from(text)
    .map((char, i) => {
      const n = Number.parseInt(hex[i] ?? '0', 16);
      if (/[0-9]/.test(char)) return String(n % 10);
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
  // Below a named key every string and number is a stand-in; elsewhere the walk only looks for the named keys.
  const inside = (key: string, item: Json): Json => {
    if (typeof item === 'string') return shaped(item, key, orderOf(key, item));
    if (typeof item === 'number') {
      const text = String(Math.abs(Math.trunc(item)));
      return Number(shaped(text, key, orderOf(key, text)).replace(/^0(?=\d)/, '1'));
    }
    if (Array.isArray(item)) return item.map((one: Json) => inside(key, one));
    if (typeof item === 'object' && item !== null)
      return Object.fromEntries(
        Object.entries(item).map(([name, one]) => [name, inside(key, one)]),
      );
    return item;
  };
  const walk = (item: Json): Json => {
    if (Array.isArray(item)) return item.map(walk);
    if (typeof item !== 'object' || item === null) return item;
    return Object.fromEntries(
      Object.entries(item).map(([name, one]) => [
        name,
        keys.has(name) ? inside(name, one) : walk(one),
      ]),
    );
  };
  return { replace: <T extends Json>(value: T): T => walk(value) as T };
}
