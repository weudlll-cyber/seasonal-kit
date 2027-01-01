/**
 * @file   tests/fit-guarantee-css.test.ts
 * @brief  The CSS side of the fit's guarantee (K168, v0.60.0): the last resort scrolls whatever a game
 *         wrote, and the bars grow with the fit.
 *
 * Responsibility: css/fit.css makes a box marked `data-sk-fit="scroll"` scroll with `!important`
 *                 (a game's `overflow: hidden` never clips a screen, nothing is cut), loads the
 *                 list box's stylesheet and the thin scrollbar, and defines `--sk-bar-scale` as max(1,
 *                 the fit) up to the ceiling, on the page and on a fitted root; css/bar.css grows
 *                 the game bar's and the phase strip's text and spacing with it, and the 44 px
 *                 targets with nothing. css/scroll-box.css draws the foot shadow, shows every row of
 *                 the lists of the phone page, and holds the viewer's own row at the box's edge on an
 *                 opaque ground with its corners, its gap and its band (K261); css/dock-sheet.css keeps
 *                 the open chat sheet on a phone without room fixed to the window and its title whole
 *                 (v0.64.4); the app header grows with the fit (v0.60.1).
 * Source:         new in the kit (K168).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const css = (file: string): string =>
  readFileSync(new URL(`../css/${file}`, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replaceAll(/\s+/g, ' ');

describe('the last resort', () => {
  const fit = css('fit.css');

  it('makes the marked box scroll, whatever overflow a game gave it', () => {
    expect(fit).toContain("[data-sk-fit='scroll'] { overflow-y: auto !important; }");
  });

  it('lets the list that ends an area take what is left of it and scroll in it', () => {
    const box = css('scroll-box.css');
    expect(box).toContain(
      '.sk-list-area { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }',
    );
    expect(box).toContain(
      '.sk-list-area > .sk-list-rest { flex: 1 1 0; min-height: var(--sk-floor-row, 22px); overflow-y: auto; contain: size; }',
    );
  });

  it('gives a root that scrolls in a grown grid its own height, for WebKit’s subgrid rows', () => {
    expect(fit).toContain("[data-sk-fit-grow] > [data-sk-fit='scroll'] { height: max-content; }");
  });

  it('brings the "More below" sign and the thin scrollbar with it', () => {
    expect(fit).toContain("@import './scroll-box.css';");
    expect(css('scroll-box.css')).toContain("@import './scrollbars.css';");
  });
});

describe('the list’s foot and the viewer’s own row (K261)', () => {
  it('draws the foot shadow over the rows out of the box’s flow, anchored to its box, that the scroll position fades (K275)', () => {
    const box = css('scroll-box.css');
    // Its height is a registered property that does not inherit: a wrapper's 0 stays off the lists inside it.
    expect(box).toContain(
      "@property --sk-list-shadow-height { syntax: '<length>'; inherits: false; initial-value: 22px; }",
    );
    expect(box).toContain(':where(.sk-scroll-box)::after {');
    // Out of the flow (K275), absolute and never fixed (K294): a scrolling ancestor clips it, so it never lies over the bar.
    // Its right edge is the box's less its scrollbar (`--sk-scrollbar`, ownHeld.ts), as the rows' is (K365).
    expect(box).toContain(
      'position: absolute; position-anchor: auto; inset: auto calc(anchor(right) + var(--sk-scrollbar, 0px)) anchor(bottom) anchor(left);',
    );
    expect(box).not.toContain('position: fixed');
    // Cut to its own rectangle: its filtered layer showed one or two device pixels below the box (K304, KF-28).
    expect(box).toContain('clip-path: inset(0);');
    // It takes the height set on its own box, which a registered property that does not inherit hides from it (KF-21).
    expect(box).toContain('--sk-list-shadow-height: inherit;');
    // The fade follows the last child's view, so a box's bottom padding takes nothing from it.
    expect(box).toContain('animation-timeline: --sk-foot;');
    expect(box).toContain(
      'animation-range: entry calc(100% - var(--sk-list-shadow-height)) entry 100%;',
    );
    // The port reaches far above the box: a last child taller than the box still fades at the end, not from the top.
    expect(box).toContain(
      ':where(.sk-scroll-box) > :last-child { view-timeline: --sk-foot block; view-timeline-inset: -100000px 0; }',
    );
    expect(box).toContain(':where(.sk-scroll-box) { timeline-scope: --sk-foot; }');
    // Not drawn where the page scrolls as a whole: no list scrolls there.
    expect(box).toContain("[data-sk-fit='scroll'] .sk-scroll-box::after,");
    expect(box).toContain('.sk-docked-main::after,');
  });

  it('shows every row of the lists of the phone page, a scrolling screen and the whole reading in one rule, size containment undone (K277)', () => {
    const box = css('scroll-box.css');
    // One rule for the three, and it also undoes `contain: size` of the list area's list: the list was measured 0 px.
    // The phone's page leaves a list area's rest out (K289): it scrolls in its box and takes no room from the stage above.
    expect(box).toContain(
      "[data-sk-fit='scroll'] .sk-scroll-box, [data-sk-reading='whole'] .sk-scroll-box, html[data-sk-view='phone'] .sk-docked-main .sk-scroll-box:not(.sk-list-rest, [data-sk-fit-scale] *) { overflow: visible !important; flex: none !important; height: auto !important; max-height: none !important; min-height: 0 !important; contain: none !important; }",
    );
    // The rule selects lists only: a fitted screen's own scroller has its own mark, not this class, so no exception names it.
    expect(css('fit.css')).not.toContain("[data-sk-reading='whole'] .sk-scroll-box");
    expect(box).toContain(
      "html[data-sk-view='phone'] .sk-docked-main .sk-scroll-box:not(.sk-list-rest, [data-sk-fit-scale] *)::after,",
    );
    expect(box).not.toContain('[data-sk-fit-scale], [data-sk-fit-scale] *');
  });

  it('gives the box a fit turns into the screen’s scroller its own mark, with what the list class gave it', () => {
    const fit = css('fit.css');
    expect(fit).toContain(
      ":where([data-sk-fit='scroll']) { box-sizing: border-box; min-height: 0; }",
    );
    expect(css('scrollbars.css')).toContain("[data-sk-fit='scroll'],");
  });

  it('gives the own row an opaque ground that a translucent colour of a game cannot thin', () => {
    expect(css('scroll-box.css')).toContain('background-color: var(--sk-list-ground) !important;');
  });
});

describe('the own row’s hold (K261, K276)', () => {
  it('draws a row above the foot-held row out and lets a pointer through it (K365)', () => {
    expect(css('scroll-box.css')).toContain(
      '.sk-scroll-box [data-sk-own-cut] { opacity: 0; pointer-events: none; }',
    );
  });

  it('holds the own row a gap inside the box’s edge only while it is scrolled out, and paints its corners and that gap on the ground', () => {
    const sheet = css('scroll-box.css');
    // The gap is scaled by how far the box is scrolled from the row's own place (K276): 0 at its place.
    expect(sheet).toContain(
      'top: var(--sk-own-top, calc(var(--sk-own-gap) * var(--sk-own-held-top))); bottom: calc(var(--sk-own-gap) * var(--sk-own-held-foot));',
    );
    expect(sheet).toContain('@keyframes sk-own-held-top { to { --sk-own-held-top: 1; } }');
    expect(sheet).toContain('@keyframes sk-own-held-foot { from { --sk-own-held-foot: 1; } }');
    // The plate is the row's own box-shadow, a ring of the gap and 1 px (K292), only while the kit has marked
    // the row held, composed with the shadow a game gives the row; no pseudo-element paints it.
    expect(sheet).toContain(
      '.sk-scroll-box [data-sk-own]:not(tr) { container-type: scroll-state; --sk-own-plate: 0 0 0 0 transparent; box-shadow: var(--sk-own-plate), var(--sk-own-shadow, 0 0 0 0 transparent); }',
    );
    expect(sheet).toContain(
      '.sk-scroll-box [data-sk-own][data-sk-own-held] { --sk-own-reach: calc( (var(--sk-own-gap) + 1px) * min(1, calc(var(--sk-own-held-top) + var(--sk-own-held-foot))) );',
    );
    // The ring is the row's shape grown by the reach, and the corners of the row-plus-gap rectangle are covered by shadows
    // with a spread of minus the row's corner (which the kit reads, src/react/ownHeld.ts): square corners, the row's
    // rectangle drawn in by it, moved by the corner plus the reach so that each lies inside the rectangle, three at each
    // corner (K303, KF-27; K305, KF-29: sideways copies of the ring reached the corner past each side of the row).
    expect(sheet).toContain(
      '--sk-own-far: calc(var(--sk-own-corner, 0px) + var(--sk-own-reach)); --sk-own-in: calc(-1 * var(--sk-own-corner, 0px)); --sk-own-plate: 0 0 0 var(--sk-own-reach) var(--sk-list-ground), calc(-1 * var(--sk-own-far)) calc(-1 * var(--sk-own-far)) 0 var(--sk-own-in) var(--sk-list-ground),',
    );
    // One ring, twelve squares: no shadow of the plate but the ring has the reach as its spread.
    expect(sheet.split('0 var(--sk-own-reach) var(--sk-list-ground)')).toHaveLength(2);
    expect(sheet.split('0 var(--sk-own-in) var(--sk-list-ground)')).toHaveLength(13);
    // Held at the head, the band over the rows above is off by the kit's mark (Firefox has no scroll-state query).
    expect(sheet).toContain(
      ".sk-scroll-box [data-sk-own][data-sk-own-held='top']:not(tr)::before { opacity: 0; }",
    );
    expect(sheet).not.toContain('--sk-own-lap');
    expect(sheet).not.toContain('[data-sk-own]:not(tr)::after');
  });
});

describe('the own row’s shadow band (K261)', () => {
  // One rule for the own row's band: it is seen only where the held row covers list content above it inside the same
  // scroll box. The box clips it, so a row first in its list shows none over what stands above the box, and a list
  // that is part of the phone's page does not clip, so it has none.
  it('lays the foot shadow’s gradient over the rows above the own row, with one exclusion (table rows and pin copies)', () => {
    const sheet = css('scroll-box.css');
    expect(sheet).toContain(
      ".sk-scroll-box [data-sk-own]:not(tr)::before { content: ''; position: absolute; inset: auto 0 100%;",
    );
    expect(sheet).toContain(
      'opacity: 0; pointer-events: none; animation: sk-foot-shadow linear both;',
    );
    expect(sheet).not.toContain(':first-child');
    // The band follows the row itself, whatever its place in the list: no rule names a first child, and a
    // game builds no copy of the row, so none names one.
    expect(sheet).not.toContain('data-sk-own-pin');
  });

  it('holds a table row flush with the box’s edge, and plates it as any held own row (K301, KF-25): the box clips at a whole device pixel, so a gap of a fraction of one lies under the row’s lower edge', () => {
    const sheet = css('scroll-box.css');
    expect(sheet).toContain(
      '.sk-scroll-box tr[data-sk-own] { --sk-own-gap: 0px; --sk-own-plate: 0 0 0 0 transparent; box-shadow: var(--sk-own-plate),',
    );
    // The plate's rule is the one of every own row: it does not leave a table row out.
    expect(sheet).not.toContain('[data-sk-own-held]:not(tr)');
  });

  it('fills a table row as one box, the wash over the ground, under the game’s own shadow: a `background` of a row is drawn cell by cell and leaves a hairline at a column edge that lies at a fraction of a device pixel', () => {
    expect(css('scroll-box.css')).toContain(
      'var(--sk-own-shadow, 0 0 0 0 transparent), inset 0 0 0 100vmax var(--sk-color-card), inset 0 0 0 100vmax var(--sk-list-ground); }',
    );
  });

  it('draws no band in a list that is part of the phone’s page, which does not clip', () => {
    expect(css('scroll-box.css')).toContain(
      "html[data-sk-view='phone'] .sk-docked-main .sk-scroll-box:not(.sk-list-rest, [data-sk-fit-scale] *) [data-sk-own]::before { display: none; }",
    );
  });
});

describe('the open chat sheet on a phone without room (v0.64.4)', () => {
  // The sheet's rules are in dock-sheet.css since v0.67.1.
  const dock = css('dock-sheet.css');

  it('is fixed to the window, so a game’s scrolling box cannot cut it off', () => {
    expect(dock).toContain("[data-sk-sheet-over='fixed'] .sk-chat-dock-body { position: fixed;");
  });

  it('keeps its title whole: Close takes its own line', () => {
    expect(dock).toMatch(/\.sk-chat-dock-head \{ display: flex; flex-wrap: wrap;/);
    expect(dock).toMatch(/\.sk-chat-dock-head h2 \{ flex: none;[^}]*overflow-wrap: normal; \}/);
  });
});

describe('the bars grow with the fit', () => {
  const fit = css('fit.css');
  const bar = css('bar.css');

  it('defines the bar scale as 1 at least and the ceiling at most, on the page and on a root', () => {
    const scale = (of: string): string =>
      `--sk-bar-scale: min( var(--sk-bar-cap, var(--sk-fit-ceiling)), var(--sk-fit-ceiling), max(1, ${of}) );`;
    expect(fit).toContain(
      `:where(.sk-header, .sk-game-bar, .sk-phase-strip):where(:not([data-sk-fit-scale] *)) { ${scale('var(--sk-fit-page, 1)')} }`,
    );
    // A header inside a fitted root takes its own limit too.
    expect(fit).toContain(
      `[data-sk-fit-scale], [data-sk-fit-scale] :where(.sk-header) { ${scale('var(--fit, 1)')} }`,
    );
  });

  it('scales the game bar’s text and spacing and the phase strip’s, never a target', () => {
    const capped =
      'min(calc(var(--sk-bar-scale, 1) * var(--sk-font-size-small)), var(--sk-font-size-body))';
    // The bar's text, the strip's text and its line, in one rule: each never past the next larger
    // token and never under the floor.
    const flat = bar.replaceAll(/\s+/g, ' ');
    expect(flat).toContain(
      `.sk-game-bar, .sk-phases, .sk-phase-line { font-size: max( var(--sk-floor-text), ${capped} ); }`,
    );
    expect(bar.split(capped)).toHaveLength(2);
    expect(bar).toContain('gap: calc(var(--sk-bar-scale, 1) * var(--sk-space-1))');
    expect(bar).toContain(
      'padding: calc(var(--sk-bar-scale, 1) * 0.3rem) calc(var(--sk-bar-scale, 1) * 0.6rem);',
    );
    expect(bar).toContain('min-height: var(--sk-hit-target);');
    expect(bar).not.toMatch(/--sk-hit-target\)? ?\*|\* ?var\(--sk-hit-target/);
  });
});

describe('the app header grows with the fit (v0.60.1)', () => {
  const header = css('header.css');
  const account = css('header-account.css');
  const scale = 'var(--sk-bar-scale, 1)';

  it('scales its padding, gaps, emblem and pills, and its text up to the next token', () => {
    expect(header).toContain(`padding: calc(${scale} * var(--sk-header-pad)) var(--sk-gutter);`);
    expect(header).toContain(
      `font-size: min(calc(${scale} * var(--sk-font-size-body)), var(--sk-font-size-lead));`,
    );
    expect(header).toContain(`width: calc(${scale} * 42px);`);
    expect(header).toContain(`padding: 0 calc(${scale} * 0.95rem);`);
    expect(account).toContain(`padding: 0 calc(${scale} * 0.8rem);`);
    const capped = `min(calc(${scale} * var(--sk-font-size-small)), var(--sk-font-size-body))`;
    expect(header.split(capped)).toHaveLength(2);
    expect(account.split(capped)).toHaveLength(2);
  });

  it('keeps every target at 44 px and invents no second variable', () => {
    expect(header).toContain('min-height: var(--sk-hit-target);');
    expect(account).toContain('min-height: var(--sk-hit-target);');
    expect(header + account).not.toMatch(/--sk-header-scale|--sk-fit-header/);
  });
});

describe('the list’s foot shadow is light (K360, K365)', () => {
  it('has its ink at 12 %, not the 24 % that read as a solid grey band nor the 45 % before it', () => {
    const sheet = css('scroll-box.css');
    expect(sheet).toMatch(/clamp\(0, calc\(\(0\.6 - l\) \* 100\), 1\) 0 0 \/ 12%/);
    expect(sheet).not.toMatch(/0 0 \/ (24|45)%/);
  });
});
