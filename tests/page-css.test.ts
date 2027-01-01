/**
 * @file   tests/page-css.test.ts
 * @brief  The stylesheet of an other page: a page that scrolls as a whole (step B, K371).
 *
 * Responsibility: the screen's box is as high as its content and has no least height; the content's box does not scroll and takes no
 *                 share of a height; the chat's strip is held at the window's foot over the page's ground; nothing is forced with
 *                 `!important`, no `--fit` is read and no size of the window is asked; `dock.css` takes the sheet in.
 * Depends on:     vitest, ./css
 * Source:         new in the kit (K371).
 */
import { describe, expect, it } from 'vitest';

import { rule, sheet } from './css.js';

const page = sheet('page.css');

describe('css/page.css', () => {
  it('makes the screen as high as its content, with no least height', () => {
    const body = rule(page, ".sk-docked[data-sk-page='other']");
    expect(body).toMatch(/height:\s*auto/);
    expect(body).toMatch(/min-height:\s*0/);
  });

  it('lets the content overflow its box instead of scrolling in it', () => {
    const body = rule(
      page,
      ".sk-docked[data-sk-page='other'] > .sk-docked-content,\n.sk-docked[data-sk-page='other'] .sk-docked-main",
    );
    expect(body).toMatch(/flex:\s*none/);
    expect(body).toMatch(/overflow:\s*visible/);
  });

  it('holds the chat strip at the window’s foot over the page’s own ground', () => {
    const body = rule(page, ".sk-docked[data-sk-page='other'] > .sk-chat-dock");
    expect(body).toMatch(/position:\s*sticky/);
    expect(body).toMatch(/bottom:\s*0/);
    expect(body).toContain('var(--sk-color-background)');
  });

  it('draws a panel flat, whatever its look, and keeps a season as the one line above it (K378)', () => {
    const flat = rule(page, ".sk-docked[data-sk-page='other'] .sk-panel-block");
    expect(flat).toMatch(/border-width:\s*0/);
    expect(flat).toMatch(/border-radius:\s*0/);
    expect(flat).toMatch(/background:\s*none/);
    expect(flat).toMatch(/box-shadow:\s*none/);
    expect(flat).toMatch(/padding:\s*0;/);
    const tone = rule(page, ".sk-docked[data-sk-page='other'] .sk-panel-block[data-sk-tone]");
    expect(tone).toMatch(/border-top-width:\s*3px/);
  });

  it('forces nothing, reads no scale and asks for no window size', () => {
    expect(page).not.toContain('!important');
    expect(page).not.toContain('--fit');
    expect(page).not.toMatch(/@media|100vh|100dvh/);
  });

  it('is taken in by dock.css', () => {
    expect(sheet('dock.css')).toContain("@import './page.css';");
  });
});
