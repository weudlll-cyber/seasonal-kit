/**
 * @file   src/server/identityName.test.ts
 * @brief  The identity's id and name at their edges: each test fails if the check it names is changed.
 *
 * Responsibility: an id that only starts like one (`7e3`, `0`, `07`, `7.5`) is refused; so is a name
 *                 that is empty, no UTF-8, or a character a header cannot carry (U+0141 would be cut
 *                 to its low byte and read as a plain "A"); the game name is cut to 24 characters and
 *                 its spaces become underscores, the website's name stays whole.
 * Depends on:     vitest
 * Source:         new in the kit; moved out of ./edges.test.ts (audit 08-13), where mutation testing
 *                 found these edges unguarded (night audit 2026-11-25, piece 3).
 */
import { describe, expect, it } from 'vitest';

import { IDENTITY_HEADERS, identityFrom } from './identity.js';

describe('the identity', () => {
  const who = { [IDENTITY_HEADERS.id]: '7', [IDENTITY_HEADERS.name]: 'Ana' };

  it('refuses an id that only starts like one, and a name that is empty or no UTF-8', () => {
    expect(identityFrom(who, 'each')).not.toBeNull();
    for (const id of ['7e3', '0', '07', '7.5']) {
      expect(identityFrom({ ...who, [IDENTITY_HEADERS.id]: id }, 'each')).toBeNull();
    }
    expect(identityFrom({ ...who, [IDENTITY_HEADERS.name]: '' }, 'each')).toBeNull();
    const lone = 'An' + String.fromCharCode(0xfc);
    expect(identityFrom({ ...who, [IDENTITY_HEADERS.name]: lone }, 'each')).toBeNull();
    // U+0141 would be cut to its low byte, 0x41, and read as a plain "A": no header carries it.
    const cut = 'An' + String.fromCharCode(0x141);
    expect(identityFrom({ ...who, [IDENTITY_HEADERS.name]: cut }, 'each')).toBeNull();
    const wide = 'An' + String.fromCharCode(0x20ac);
    expect(identityFrom({ ...who, [IDENTITY_HEADERS.name]: wide }, 'each')).toBeNull();
  });

  it('cuts the game name to 24 characters and turns spaces into underscores', () => {
    const name = 'Walter Weudl-Administrator Extra';
    const out = identityFrom({ ...who, [IDENTITY_HEADERS.name]: name }, 'each');
    expect(out?.displayName).toBe('Walter_Weudl-Administrat');
    expect(out?.websiteName).toBe(name);
  });
});
