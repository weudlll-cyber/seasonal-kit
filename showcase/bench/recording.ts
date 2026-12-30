/**
 * @file   showcase/bench/recording.ts
 * @brief  The screen bench's recording: a versioned JSON snapshot of what a screen needs to render (K308).
 *
 * Responsibility: `parseRecording` reads a recording and refuses what is not one: a version it does not read, a wrong
 *                 shape, a value that is not JSON, and anything that looks like a secret (a key named `password`,
 *                 `token`, `cookie`..., an e-mail address, an address with a password in it, a long token-like string).
 *                 A refusal names the path of the value, never the value. A recording holds the props of the screen and
 *                 the state of the stores it reads, nothing else; a player is a stand-in ("Player 1"), never a real
 *                 name (the recorder that writes games' recordings replaces names; this file checks what it can).
 * Depends on:     nothing
 * Used by:        ./BenchScreen.tsx, ../bench.spec.ts, tests/bench-recording.test.ts
 * Source:         new in the kit (K308, the screen bench).
 */

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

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
const EMAIL = /[^\s@/]+@[^\s@/]+\.[^\s@/]+/;
const URL_PASSWORD = /:\/\/[^\s/:@]+:[^\s/@]+@/;
// Thirty-two or more characters of a token's alphabet with no space: a key, a hash, a session id.
const LONG_TOKEN = /^[A-Za-z0-9+/_=-]{32,}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The paths of everything in `value` that is not JSON or looks like a secret. */
function problems(value: unknown, path: string): string[] {
  if (value === null || typeof value === 'boolean') return [];
  if (typeof value === 'number')
    return Number.isFinite(value) ? [] : [`${path}: not a finite number`];
  if (typeof value === 'string') {
    return EMAIL.test(value) || URL_PASSWORD.test(value) || LONG_TOKEN.test(value)
      ? [`${path}: looks like a secret or an address`]
      : [];
  }
  if (Array.isArray(value))
    return value.flatMap((item, i) => problems(item, `${path}[${String(i)}]`));
  if (isObject(value)) {
    return Object.entries(value).flatMap(([key, item]) => [
      ...(SECRET_KEY.test(key) ? [`${path}.${key}: the name says it holds a secret`] : []),
      ...problems(item, `${path}.${key}`),
    ]);
  }
  return [`${path}: not JSON`];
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
export function parseRecording(raw: unknown, name = 'recording'): Recording {
  if (!isObject(raw)) throw new Error(`${name}: not an object`);
  const keys = keyProblem(raw);
  if (keys !== undefined) throw new Error(`${name}: ${keys}`);
  const { screen, props, state } = raw;
  if (typeof screen !== 'string' || screen === '') throw new Error(`${name}: screen is not a name`);
  if (!isObject(props) || !isObject(state)) throw new Error(`${name}: props and state are objects`);
  const found = [...problems(props, 'props'), ...problems(state, 'state')];
  if (found.length > 0) throw new Error(`${name}: ${found.join('; ')}`);
  return {
    version: RECORDING_VERSION,
    screen,
    props: props as Recording['props'],
    state: state as Recording['state'],
  };
}
