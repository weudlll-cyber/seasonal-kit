/**
 * @file   src/server/trust.test.ts
 * @brief  Trusted proxies and the proxy secret at their edges.
 *
 * Responsibility: the mapped IPv4 form of a trusted address (and no other mapped text), the prefix limits (32 for
                  IPv4, 128 for IPv6), and a secret that matches exactly, never an empty one, and
                  nothing that is not a string.
 * Depends on:     vitest
 * Source:         new in the kit; moved out of ./edges.test.ts (audit 08-13), where mutation testing
 *                 found these edges unguarded (night audit 2026-11-25, piece 3).
 */
import { describe, expect, it } from 'vitest';

import { secretMatches, trustedPeers } from './trust.js';

describe('trusted proxies and secrets', () => {
  it('takes the mapped IPv4 form of a trusted address, and no other mapped text', () => {
    const trusted = trustedPeers(['172.18.0.0/16']);
    expect(trusted('172.18.0.3')).toBe(true);
    expect(trusted('::ffff:172.18.0.3')).toBe(true);
    expect(trusted('x::ffff:172.18.0.3')).toBe(false);
    expect(trusted('::ffff:172.19.0.3')).toBe(false);
    expect(trusted('::ffff:172.18.0.3.4')).toBe(false);
    expect(trusted('::ffff:abc.18.0.3')).toBe(false);
  });

  it('takes a prefix up to 32 for IPv4 and 128 for IPv6, in words', () => {
    expect(trustedPeers(['10.0.0.1/32'])('10.0.0.1')).toBe(true);
    expect(trustedPeers(['::1/128'])('::1')).toBe(true);
    expect(() => trustedPeers(['10.0.0.1/33'])).toThrow('Not a trusted proxy range: 10.0.0.1/33');
    expect(() => trustedPeers(['::1/129'])).toThrow('Not a trusted proxy range: ::1/129');
    expect(() => trustedPeers(['10.0.0.1/8/8'])).toThrow('Not a trusted proxy range: 10.0.0.1/8/8');
    expect(() => trustedPeers(['10.0.0.1/ '])).toThrow(RangeError);
    expect(trustedPeers(['uniquelocal'])('10.0.0.1')).toBe(false);
  });

  it('matches a secret exactly, never an empty one, and nothing that is not a string', () => {
    const matches = secretMatches('s3cret');
    expect(matches('s3cret')).toBe(true);
    expect(matches('')).toBe(false);
    expect(matches(['s3cret'])).toBe(false);
    expect(matches(undefined)).toBe(false);
    expect(secretMatches('')('')).toBe(false);
    expect(secretMatches('')('x')).toBe(false);
  });
});
