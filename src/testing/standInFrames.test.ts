/**
 * @file   src/testing/standInFrames.test.ts
 * @brief  The stand-in's chat and call pages follow the theme they are given (v0.54.0).
 *
 * Responsibility: a page of either frame has a light ground by default, a dark one under
 *                 `data-sk-theme='dark'` (and `auto` under the browser's dark scheme), says its room
 *                 and theme in its label from the address and again after a `theme` message, and
 *                 its colour rules are the same for both frames. (The look itself is measured in a
 *                 browser: showcase/dock-call.spec.ts.)
 * Depends on:     vitest, ./standInFrames
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { framePage } from './standInFrames.js';

describe('the stand-in frames’ pages', () => {
  const chat = framePage('chat', null);
  const call = framePage('call', null);

  // The rules travel as the text of a constructed stylesheet (./pageStyle, v0.64.6).
  const rules = (page: string): string =>
    JSON.parse(/replaceSync\((".*")\);/.exec(page)?.[1] ?? '""') as string;

  it('are light by default and dark for a dark theme, auto following the browser', () => {
    for (const page of [chat, call].map(rules)) {
      expect(page).toContain('html { color-scheme: light; background: #ffffff;');
      expect(page).toContain(
        "html[data-sk-theme='dark'] { color-scheme: dark; background: #101a42;",
      );
      expect(page).toMatch(
        /@media \(prefers-color-scheme: dark\) \{\s*html\[data-sk-theme='auto'\] \{ color-scheme: dark;/,
      );
    }
  });

  it('write the label again when a theme message arrives, not only from the address', () => {
    for (const page of [chat, call]) {
      expect(page).toContain('function describe()');
      // Once for the address, once after the page's `theme` message.
      expect(page.match(/describe\(\);/g)).toHaveLength(2);
      expect(page).toContain("setAttribute('data-sk-theme', event.data.theme);\n      describe();");
    }
  });

  it('keep their label, room and theme in the one place they are read from', () => {
    expect(chat).toContain('<p>chat (stand-in)</p>');
    expect(call).toContain('<p>call (stand-in)</p>');
    expect(chat).not.toContain("textContent += ', '");
  });

  it('keep every message of the host, a view included, before they look at its type (v0.58.0)', () => {
    const page = framePage('chat', null);
    const kept = page.indexOf('window.received.push(event.data)');
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(page.indexOf("event.data.type === 'theme'"));
  });
});
