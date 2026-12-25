/**
 * @file   src/server/addressForm.test.ts
 * @brief  The stored form and the rate-limit key of an address: compressed, full, mapped, zone
 *         and invalid spellings.
 *
 * Responsibility:
 *                 - IPv4: stored as its /24, keyed as itself.
 *                 - IPv6: stored as its /48, keyed by its /64, whatever the spelling (compressed,
 *                   full, upper case, leading zeros, an embedded IPv4 tail).
 *                 - An IPv4-mapped IPv6 address, dotted or hex, is the IPv4 address in both.
 *                 - A zone id is ignored; text that is no address gives null.
 *                 - Two spellings of one network give one key, and a customer's other /64 gives
 *                   another.
 * Depends on:     vitest
 * Source:         seasonal-cases apps/server/src/addressKey.ts tests, rewritten for the kit.
 */
import { describe, expect, it } from 'vitest';

import { mappedV4, rateLimitKey, storedAddress } from './addressForm.js';

describe('an IPv4 address', () => {
  it('is stored as its /24 and keyed as itself', () => {
    expect(storedAddress('203.0.113.77')).toBe('203.0.113.0/24');
    expect(rateLimitKey('203.0.113.77')).toBe('203.0.113.77');
  });
});

describe('an IPv6 address', () => {
  it('is stored as its /48, whatever the spelling', () => {
    const spellings = [
      '2001:db8:1:2:3:4:5:6',
      '2001:0db8:0001:0002:0003:0004:0005:0006',
      '2001:DB8:1:2:3:4:5:6',
      '2001:db8:1::',
      '2001:db8:1:0:0:0:0:0',
    ];
    for (const spelling of spellings) expect(storedAddress(spelling)).toBe('2001:db8:1::/48');
  });

  it('is keyed by its /64, so one customer is one key', () => {
    expect(rateLimitKey('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2::/64');
    expect(rateLimitKey('2001:0DB8:0001:0002:ffff:ffff:ffff:ffff')).toBe('2001:db8:1:2::/64');
    expect(rateLimitKey('2001:db8:1:2::')).toBe('2001:db8:1:2::/64');
    expect(rateLimitKey('2001:db8:1:3::1')).toBe('2001:db8:1:3::/64');
  });

  it('reads the compressed forms: leading, middle, trailing and the whole address', () => {
    expect(rateLimitKey('::1')).toBe('0:0:0:0::/64');
    expect(rateLimitKey('::')).toBe('0:0:0:0::/64');
    expect(rateLimitKey('fe80::1')).toBe('fe80:0:0:0::/64');
    expect(rateLimitKey('2001:db8::5:6')).toBe('2001:db8:0:0::/64');
    expect(storedAddress('2001:db8:a::1')).toBe('2001:db8:a::/48');
  });

  it('reads an embedded IPv4 tail that is not the mapped form', () => {
    expect(rateLimitKey('64:ff9b::203.0.113.5')).toBe('64:ff9b:0:0::/64');
  });
});

describe('an IPv4 address written as IPv6', () => {
  it('is the IPv4 address, dotted or hex, in any case', () => {
    for (const mapped of ['::ffff:203.0.113.77', '::FFFF:203.0.113.77', '::ffff:cb00:714d']) {
      expect(storedAddress(mapped)).toBe('203.0.113.0/24');
      expect(rateLimitKey(mapped)).toBe('203.0.113.77');
    }
    expect(rateLimitKey('0:0:0:0:0:ffff:7f00:1')).toBe('127.0.0.1');
  });

  it('is told from an IPv6 address that only looks alike', () => {
    expect(mappedV4('::ffff:203.0.113.77')).toBe('203.0.113.77');
    expect(mappedV4('::fffe:cb00:714d')).toBeNull();
    expect(mappedV4('1::ffff:cb00:714d')).toBeNull();
    expect(mappedV4('203.0.113.77')).toBeNull();
    expect(mappedV4('nonsense')).toBeNull();
    expect(rateLimitKey('::fffe:cb00:714d')).toBe('0:0:0:0::/64');
  });
});

describe('a zone id', () => {
  it('is ignored', () => {
    expect(rateLimitKey('fe80::1%eth0')).toBe(rateLimitKey('fe80::1'));
    expect(storedAddress('fe80::1%eth0')).toBe('fe80:0:0::/48');
    expect(rateLimitKey('::ffff:203.0.113.77%eth0')).toBe('203.0.113.77');
  });

  it('does not make an IPv4 address of text that is no address', () => {
    expect(rateLimitKey('203.0.113.77%eth0')).toBeNull();
  });
});

describe('text that is no address', () => {
  it('gives null, so the caller stores nothing', () => {
    const invalid = ['', ' ', 'unknown', '999.1.1.1', '1.2.3', '203.0.113.77:80', '2001:db8::g'];
    for (const text of [...invalid, '1:2:3:4:5:6:7:8:9', '[::1]', '::1/64', 'localhost']) {
      expect(storedAddress(text)).toBeNull();
      expect(rateLimitKey(text)).toBeNull();
    }
  });
});
