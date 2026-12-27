/**
 * @file   src/devtools/signIn.ts
 * @brief  The development quick sign-in's request, checked: which of the game's dev accounts
 *         a click names.
 *
 * Responsibility: `devSignInAccount` reads a POST body `{ as }` and answers the game's account
 *                 for it: one of the game's named accounts (Bingo: host and three players; Mini
 *                 Games: those and admin), or a numbered load-check player (`load-001` …, the
 *                 game's own pattern, named `dev-<as>`; the pattern must match the whole name, and
 *                 a name has at most 64 characters). Anything else is null, and the route
 *                 answers 400. A load pattern with the g or y flag is refused (it would match
 *                 every other time); its error message is a dev marker (./bundle.ts
 *                 `KIT_DEV_MARKERS`), so the code is found if it ever reaches a production
 *                 bundle. The route itself stays the game's: it is registered only with the
 *                 game's dev switch, and its module is replaced by a stub in the production
 *                 bundle (./bundle, `devStubPlugin`), which the bundle test proves
 *                 (`devMarkersIn`). Framework-agnostic: no Fastify, no zod.
 * Source:         seasonal-bingo-royale apps/server/src/http/routes/devSignIn.ts at a43209a;
 *                 seasonal-mini-games apps/server/src/http/routes/devSignIn.ts at 8de30b2 (the
 *                 admin account, 3–4 digit load names).
 * Spec:           kit docs/ADOPTION.md "Dev tools"
 */

export interface DevAccount {
  readonly displayName: string;
  readonly roles: readonly string[];
}

export interface DevSignInRules {
  // The game's named accounts by the `as` its buttons send, e.g. `host`, `player-1`, `admin`.
  readonly accounts: Readonly<Record<string, DevAccount>>;
  // The load check's numbered players, e.g. /^load-\d{3}$/; none when absent.
  readonly load?: RegExp;
}

// The longest `as` a dev button sends; anything longer names no account.
const MAX_AS = 64;

// This message is also the server bundle's dev marker: KIT_DEV_MARKERS (./bundle) includes this constant.
export const DEV_SIGN_IN_MARKER = 'devSignInAccount: the load pattern has the g or y flag';

// The body's own `as` (never one inherited from a prototype), when the body is an object with
// a string `as` of at most MAX_AS characters.
function requestedName(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  if (!Object.hasOwn(body, 'as')) return null;
  const as = (body as Record<string, unknown>)['as'];
  return typeof as === 'string' && as.length <= MAX_AS ? as : null;
}

export function devSignInAccount(body: unknown, rules: DevSignInRules): DevAccount | null {
  if (rules.load !== undefined && (rules.load.global || rules.load.sticky)) {
    throw new TypeError(DEV_SIGN_IN_MARKER);
  }
  const as = requestedName(body);
  if (as === null) return null;
  // Own keys only: "toString" or "__proto__" never name an account.
  const named = Object.hasOwn(rules.accounts, as) ? rules.accounts[as] : undefined;
  if (named !== undefined) return named;
  // The whole name must match: an unanchored pattern lets no other text through.
  if (rules.load?.exec(as)?.[0] === as) return { displayName: `dev-${as}`, roles: [] };
  return null;
}
