/**
 * @file   src/testing/playProbe.ts
 * @brief  One role in one window of a played match: its probe pass, its pictures, its motion.
 *
 * Responsibility: `viewerOf(page, at, declared)` is ./playLoop's `Viewer` on a real page. A pass is
 *                 the sweep's probe (./probe, the same in-page source) without its wait for motion,
 *                 so the match is not held up: it says whether something moved instead. It is one
 *                 synchronous step in the page that puts back what it flips, so no frame is painted
 *                 in between. The pass is timed in the page, rule by rule. A page or box scrollbar is
 *                 noted as a finding of its own. A picture is the page as it renders, animations
 *                 running, nothing masked, at the window's pixel ratio (the compare tool's
 *                 screenshot).
 * Depends on:     ./compareCapture, ./playLoop (types), ./probe, ./probeBase (types), ./sweepMotion;
 *                 @playwright/test (types)
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import type { Page } from '@playwright/test';

import { pictureOf } from './compareCapture.js';
import type { Look, Seen, Viewer } from './playLoop.js';
import {
  declaredText,
  inPage,
  type IntendedOverlap,
  type Probe,
  type ProbeDeclarations,
} from './probe.js';
import type { Base } from './probeBase.js';
import { motionEnded } from './sweepMotion.js';

// What a game declares for its whole match, as for its sweep.
export interface PlayDeclared extends ProbeDeclarations {
  readonly overlaps?: readonly IntendedOverlap[];
}

// In the page: the scrollbars there are now, the page's and every box's.
export function scrollbars(b: Base): string[] {
  const over = (el: Element, x: boolean, y: boolean): boolean =>
    (y && el.scrollHeight > el.clientHeight + 1) || (x && el.scrollWidth > el.clientWidth + 1);
  const page = document.scrollingElement ?? document.documentElement;
  const found = over(page, true, true) ? ['the page has a scrollbar'] : [];
  for (const el of document.body.querySelectorAll('*')) {
    const style = getComputedStyle(el);
    const x = /auto|scroll/.test(style.overflowX);
    const y = /auto|scroll/.test(style.overflowY);
    if ((x || y) && b.shown(el) && over(el, x, y)) found.push(`${b.nameOf(el)} has a scrollbar`);
  }
  return found;
}

// The expression the page runs: the probe with every rule timed, and the scrollbars.
export function passSource(declared: string): string {
  return inPage(`(() => {
const parts = {};
const timed = Object.fromEntries(Object.entries(rules).map(([name, rule]) => [name, (...args) => {
  const from = performance.now();
  const value = rule(...args);
  parts[name] = (parts[name] ?? 0) + performance.now() - from;
  return value;
}]));
const from = performance.now();
const found = runProbe(44, base, timed, ${declared});
const bars = (${scrollbars.toString()})(base);
return { found, bars, parts, ms: performance.now() - from };
})()`);
}

interface Pass {
  readonly found: Omit<Probe, 'moving'>;
  readonly bars: readonly string[];
  readonly parts: Record<string, number>;
  readonly ms: number;
}

export function findingsOf(pass: Pick<Pass, 'found' | 'bars'>): Seen[] {
  const lists = Object.entries(pass.found).flatMap(([kind, value]: [string, unknown]) => {
    if (value === true) return [{ kind, what: 'the page scrolls sideways' }];
    return Array.isArray(value) ? value.map((what: string) => ({ kind, what })) : [];
  });
  return [...lists, ...pass.bars.map((what) => ({ kind: 'scrollbar', what }))];
}

export function viewerOf(
  page: Page,
  at: { readonly role: string; readonly window: string },
  declared: PlayDeclared = {},
): Viewer {
  const source = passSource(declaredText(declared.overlaps ?? [], declared));
  return {
    ...at,
    async look(): Promise<Look> {
      const moving = await motionEnded(page, declared.intendedMotion ?? [], 0, 0);
      const pass: Pass = await page.evaluate(source);
      return {
        findings: findingsOf(pass),
        moving: typeof moving === 'string',
        ms: pass.ms,
        parts: pass.parts,
      };
    },
    picture: () => pictureOf(page, { type: 'jpeg', quality: 85 }),
    moves: () => page.evaluate(() => document.querySelector('[data-sk-motion]') !== null),
  };
}
