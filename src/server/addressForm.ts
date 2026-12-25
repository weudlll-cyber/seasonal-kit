/**
 * @file   src/server/addressForm.ts
 * @brief  A visitor's address in the two forms a game may keep: the coarse one it stores, and the
 *         key a rate limit counts by.
 *
 * Responsibility: `storedAddress` is what a game may store of a visitor's address: an IPv4
 *                 address as its /24 ("203.0.113.0/24"), an IPv6 address as its /48
 *                 ("2001:db8:1::/48"). `rateLimitKey` is what a limit counts by: an IPv4 address
 *                 as itself, an IPv6 address by its /64 ("2001:db8:1:2::/64"), the smallest
 *                 network a provider hands one customer, so one customer with millions of
 *                 addresses is one key (the RateLimiter's header asks games for it). An IPv4
 *                 address written as IPv6 (`::ffff:a.b.c.d`, or the hex form `::ffff:cb00:7105`
 *                 the URL parser gives) is the IPv4 address in both. A zone id (`%eth0`) names
 *                 an interface, not a network, and is ignored. Text that is no address gives
 *                 `null`: the caller then stores nothing (and counts the request under one
 *                 shared key of its own). `mappedV4` (the one reader of the mapped form) is
 *                 also used by `./guardedAddress.ts`. Neither function throws.
 * Depends on:     node:net (`isIP` decides what is an address; the URL parser writes an IPv6
 *                 address in its one compressed form, so the groups are read from that)
 * Source:         seasonal-cases apps/server/src/addressKey.ts (`addressKey`) at 1fb69a4. Changed:
 *                 `isIP` instead of hand parsing, null for non-addresses, the hex mapped form,
 *                 and the stored /24 and /48 form added (owner decision of 2026-12-25).
 * Spec:           docs/HANDBOOK.md "Addresses a game stores or counts"
 */
import { isIP } from 'node:net';

// An address without its zone id, with its family; null when it is no address.
function parsed(text: string): { address: string; family: 4 | 6 } | null {
  const family = isIP(text);
  if (family === 4) return { address: text, family };
  if (family !== 6) return null;
  return { address: text.split('%')[0] ?? text, family };
}

// The eight 16-bit groups of a valid IPv6 address without a zone id. The URL parser writes the
// address compressed and lower case, with an embedded IPv4 tail as two hex groups, so only "::"
// and plain hex groups are left to read.
function groupsOf(address: string): readonly number[] {
  const canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const [head = '', tail] = canonical.split('::');
  const read = (part: string): number[] =>
    part === '' ? [] : part.split(':').map((group) => Number.parseInt(group, 16));
  const front = read(head);
  const back = tail === undefined ? [] : read(tail);
  return [...front, ...Array<number>(8 - front.length - back.length).fill(0), ...back];
}

// The IPv4 address inside the groups of an IPv4-mapped address ("::ffff:a.b.c.d"), or null.
function v4Inside(groups: readonly number[]): string | null {
  if (groups.slice(0, 5).some((n) => n !== 0) || groups[5] !== 0xffff) return null;
  const [high = 0, low = 0] = groups.slice(6);
  return `${String(high >> 8)}.${String(high & 255)}.${String(low >> 8)}.${String(low & 255)}`;
}

// The IPv4 address written as IPv6 (any spelling of "::ffff:a.b.c.d"), or null for any other text.
export function mappedV4(text: string): string | null {
  const found = parsed(text);
  return found?.family === 6 ? v4Inside(groupsOf(found.address)) : null;
}

// The address as IPv4 text (a mapped one unwrapped) or as IPv6 groups; null when it is no address.
function plainForm(ip: string): { v4: string } | { v6: readonly number[] } | null {
  const found = parsed(ip);
  if (found === null) return null;
  if (found.family === 4) return { v4: found.address };
  const v6 = groupsOf(found.address);
  const v4 = v4Inside(v6);
  return v4 === null ? { v6 } : { v4 };
}

// The first `count` groups as hex without leading zeros, then "::/bits".
const network = (groups: readonly number[], count: number, bits: number): string =>
  `${groups
    .slice(0, count)
    .map((n) => n.toString(16))
    .join(':')}::/${String(bits)}`;

export function storedAddress(ip: string): string | null {
  const form = plainForm(ip);
  if (form === null) return null;
  if ('v4' in form) return `${form.v4.split('.').slice(0, 3).join('.')}.0/24`;
  return network(form.v6, 3, 48);
}

export function rateLimitKey(ip: string): string | null {
  const form = plainForm(ip);
  if (form === null) return null;
  return 'v4' in form ? form.v4 : network(form.v6, 4, 64);
}
