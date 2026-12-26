/**
 * @file   src/testing/standInFrames.test.ts
 * @brief  The stand-in's chat and call pages follow the theme they are given (v0.54.0).
 *
 * Responsibility: a page of either frame has a light ground by default, a dark one under
 *                 `data-sk-theme='dark'` (and `auto` under the browser's dark scheme), says its room
 *                 and theme in its label from the address and again after a `theme` message, and
 *                 its colour rules are the same for both frames. (The look itself is measured in a
 *                 browser: showcase/dock-call.spec.ts.)
 * Depends on:     vitest, ./standInFrames, ../../tests/framePage (the page runs in jsdom)
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { openFramePage, tellFrame } from '../../tests/framePage.js';
import { framePage } from './standInFrames.js';

const ground = (sheet: string, selector: string): string | undefined =>
  new RegExp(`${selector} \\{[^}]*?background: (#[0-9a-f]+)`).exec(sheet)?.[1];

describe('the stand-in frames’ pages', () => {
  const chat = framePage('chat', null);
  const call = framePage('call', null);

  // The rules travel as the text of a constructed stylesheet (./pageStyle, v0.64.6).
  const rules = (page: string): string =>
    JSON.parse(/replaceSync\((".*")\);/.exec(page)?.[1] ?? '""') as string;

  it('are light by default and dark for a dark theme, auto following the browser', () => {
    for (const page of [chat, call].map(rules)) {
      const light = ground(page, 'html');
      const dark = ground(page, "html\\[data-sk-theme='dark'\\]");
      expect(light).toBeDefined();
      expect(dark).toBeDefined();
      expect(dark).not.toBe(light);
      expect(page).toContain('html { color-scheme: light;');
      expect(page).toContain("html[data-sk-theme='dark'] { color-scheme: dark;");
      expect(ground(page, "html\\[data-sk-theme='auto'\\]")).toBe(dark);
      expect(page).toMatch(/@media \(prefers-color-scheme: dark\)/);
    }
  });

  it('say their room and theme from the address, and again when a theme message arrives', () => {
    for (const [frame, host] of [
      ['chat', 'seasonal-chat-host'],
      ['call', 'seasonal-call-host'],
    ] as const) {
      const dom = openFramePage(
        framePage(frame, null),
        `https://stand-in.example/embed/${frame}?room=bingo&theme=light`,
      );
      const { document } = dom.window;
      expect(document.querySelector('p')?.textContent).toBe(
        `${frame} (stand-in), room bingo, theme light`,
      );
      expect(document.documentElement.getAttribute('data-sk-room')).toBe('bingo');
      tellFrame(dom, { source: host, type: 'theme', theme: 'dark' });
      expect(document.documentElement.getAttribute('data-sk-theme')).toBe('dark');
      expect(document.querySelector('p')?.textContent).toBe(
        `${frame} (stand-in), room bingo, theme dark`,
      );
      tellFrame(dom, { source: host, type: 'theme', theme: 'neon' });
      expect(document.documentElement.getAttribute('data-sk-theme')).toBe('dark');
    }
  });

  it('say only their name when the address asks for nothing', () => {
    const dom = openFramePage(framePage('chat', null), 'https://stand-in.example/embed/chat');
    expect(dom.window.document.querySelector('p')?.textContent).toBe('chat (stand-in)');
    expect(dom.window.document.title).toBe('chat (stand-in)');
  });

  it('keep every message of the host, a view included, before they look at its type (v0.58.0)', () => {
    const page = framePage('chat', null);
    const kept = page.indexOf('window.received.push(event.data)');
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(page.indexOf("event.data.type === 'theme'"));
  });
});
