/**
 * @file   src/testing/recording.ts
 * @brief  The screen bench's recording: a versioned JSON snapshot of what a screen needs to render (K308), the
 *         format the game recorder writes (K319) and the bench reads.
 *
 * Responsibility: `standIns()` is the table that replaces a game's real names with stable stand-ins ("Player 1", in the
 *                 order the names are first met) in everything a recording holds; `ScreenMount` is the contract a game
 *                 meets so the bench can draw its screens: one function for a screen, the recording in, the element out.
 *                 `parseRecording` reads a recording and refuses what is not one: a version it does not read, a wrong
 *                 shape, a value that is not JSON, and anything that looks like a secret (a key named `password`,
 *                 `token`, `cookie`..., an e-mail address, an address with a password in it, a long token-like string).
 *                 A refusal names the path of the value, never the value. A recording holds the props of the screen and
 *                 the state of the stores it reads, nothing else; a player is a stand-in ("Player 1"), never a real
 *                 name (`standIns` replaces names in what a game recorder writes; this file checks what it can). A
 *                 game may name a key of its own that is no secret (`NotSecret`: the exact key and a reason, K353).
 * Depends on:     nothing
 * Used by:        ./playRecorder.ts, ../../showcase/bench, tests/bench-recording.test.ts
 * Source:         new in the kit (K308, the screen bench; moved here from showcase/bench for K319).
 */

export type Json =
  null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

/** The recording's one version so far. A reader of a later version refuses an earlier reader's file and the other way round. */
export const RECORDING_VERSION = 1;

export interface Recording {
  readonly version: typeof RECORDING_VERSION;
  /** The name the bench's registry knows the screen by. */
  readonly screen: string;
  /** What the screen is given. */
  readonly props: { readonly [key: string]: Json };
  /** What the stores it reads hold. */
  readonly state: { readonly [key: string]: Json };
}

const KEYS = ['version', 'screen', 'props', 'state'];
// A key whose name says what it holds.
const SECRET_KEY = /pass(word|wd)?|token|secret|api[-_]?key|cookie|session|authorization|e-?mail/i;
const EMAIL = /@[\w-]+\./;
const URL_PASSWORD = /:\/\/[^\s/:@]+:[^\s/@]+@/;
// Thirty-two or more characters of a token's alphabet with no space: a key, a hash, a session id.
const LONG_TOKEN = /^[A-Za-z0-9+/_=-]{32,}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A key of a game's own that the checks would take for a secret by its name or its value but that is none (K353): a
 * `secret` that is the name of a game mode, a `commitment` that is a public hash. The reason is required and is kept
 * with the game's registration; the key is exact (not a pattern) and exempts only its own name and a string it holds.
 */
export interface NotSecret {
  readonly key: string;
  readonly reason: string;
}

/** The paths of everything in `value` that is not JSON or looks like a secret, but for the keys named `open`. */
function problems(value: unknown, path: string, open: ReadonlySet<string>): string[] {
  if (value === null || typeof value === 'boolean') return [];
  if (typeof value === 'number')
    return Number.isFinite(value) ? [] : [`${path}: not a finite number`];
  if (typeof value === 'string') {
    return EMAIL.test(value) || URL_PASSWORD.test(value) || LONG_TOKEN.test(value)
      ? [`${path}: looks like a secret or an address`]
      : [];
  }
  if (Array.isArray(value))
    return value.flatMap((item, i) => problems(item, `${path}[${String(i)}]`, open));
  if (isObject(value)) {
    return Object.entries(value).flatMap(([key, item]) => {
      const named = open.has(key);
      return [
        ...(SECRET_KEY.test(key) && !named
          ? [`${path}.${key}: the name says it holds a secret`]
          : []),
        ...(named && typeof item === 'string' ? [] : problems(item, `${path}.${key}`, open)),
      ];
    });
  }
  return [`${path}: not JSON`];
}

// The keys a game named as no secret; each needs a reason, and a key is named once.
function openKeys(notSecret: readonly NotSecret[], name: string): ReadonlySet<string> {
  for (const { key, reason } of notSecret) {
    if (key === '' || reason.trim() === '')
      throw new Error(`${name}: a key that is no secret needs its name and a reason`);
  }
  return new Set(notSecret.map((entry) => entry.key));
}

// What is wrong with the keys of a recording, or nothing: a version it does not read, a key too many or too few.
function keyProblem(raw: Record<string, unknown>): string | undefined {
  if (raw['version'] !== RECORDING_VERSION) {
    return `version ${JSON.stringify(raw['version'])} is not read here, only ${String(RECORDING_VERSION)}`;
  }
  const extra = Object.keys(raw).filter((key) => !KEYS.includes(key));
  const lacking = KEYS.filter((key) => !(key in raw));
  if (extra.length === 0 && lacking.length === 0) return undefined;
  return `keys ${KEYS.join(', ')} and no other (extra: ${extra.join(', ') || 'none'}, lacking: ${lacking.join(', ') || 'none'})`;
}

/**
 * A recording read from parsed JSON, or an error that names what is wrong and where.
 * @throws Error
 */
export function parseRecording(
  raw: unknown,
  name = 'recording',
  notSecret: readonly NotSecret[] = [],
): Recording {
  const open = openKeys(notSecret, name);
  if (!isObject(raw)) throw new Error(`${name}: not an object`);
  const keys = keyProblem(raw);
  if (keys !== undefined) throw new Error(`${name}: ${keys}`);
  const { screen, props, state } = raw;
  if (typeof screen !== 'string' || screen === '') throw new Error(`${name}: screen is not a name`);
  if (!isObject(props) || !isObject(state)) throw new Error(`${name}: props and state are objects`);
  const found = [...problems(props, 'props', open), ...problems(state, 'state', open)];
  if (found.length > 0) throw new Error(`${name}: ${found.join('; ')}`);
  return {
    version: RECORDING_VERSION,
    screen,
    props: props as Recording['props'],
    state: state as Recording['state'],
  };
}

/**
 * What a game exports so the bench can draw one of its screens: the recording in, the element out. The kit cannot import
 * game code, so the game gives one such function for each screen name it records (`{ 'result': (r) => <Result {...r.props} /> }`).
 * `Element` is the game's own React element type; the kit never reads it.
 */
export type ScreenMount<Element = unknown> = (recording: Recording) => Element;

const escaped = (text: string): string => text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

/**
 * A table of stand-ins for real names. A name gets "Player N" in the order it is first met, for the whole table's life,
 * so the same person is the same stand-in in every recording of a run. `replace` swaps every whole-word occurrence of
 * every name met so far, in every string of a value, longest name first (a name that holds another is not half replaced).
 */
export function standIns(): {
  readonly meet: (names: readonly string[]) => void;
  readonly replace: <T extends Json>(value: T) => T;
} {
  const given = new Map<string, string>();
  return {
    meet(names) {
      for (const name of names) {
        if (name.trim() !== '' && !given.has(name))
          given.set(name, `Player ${String(given.size + 1)}`);
      }
    },
    replace<T extends Json>(value: T): T {
      const known = [...given.keys()].sort((a, b) => b.length - a.length);
      if (known.length === 0) return value;
      // A name is a whole word: "Al" is not found inside "Also".
      const pattern = new RegExp(
        `(?<![\\p{L}\\p{N}])(?:${known.map(escaped).join('|')})(?![\\p{L}\\p{N}])`,
        'gu',
      );
      const swap = (name: string): string => given.get(name) ?? name;
      // One walk for every shape: a string is swapped, a container is rebuilt from its swapped parts, the rest stays.
      const walk = (item: Json): Json => {
        let result: Json = item;
        if (typeof item === 'string') result = item.replace(pattern, swap);
        else if (Array.isArray(item)) result = item.map(walk);
        else if (typeof item === 'object' && item !== null)
          result = Object.fromEntries(
            Object.entries(item).map(([key, inner]) => [key, walk(inner)]),
          );
        return result;
      };
      return walk(value) as T;
    },
  };
}
