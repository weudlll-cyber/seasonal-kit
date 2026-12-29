/**
 * @file   src/react/useScrollTabStop.ts
 * @brief  React hook: a box that scrolls inside itself is a Tab stop while it scrolls.
 *
 * Responsibility: a watched element gets `tabindex="0"` while it scrolls: its content is taller
 *                 than it and its computed `overflow-y` lets it (`auto` or `scroll`; since
 *                 v0.39.1, a clipped or showing overflow is no scrolling), or, since v0.49.3, its
 *                 content is wider than it and its `overflow-x` lets it. It has none otherwise,
 *                 so a screen at rest has no extra stop (axe `scrollable-region-focusable`,
 *                 WCAG 2.1.1). The hook looks again when the box's size changes and when its
 *                 content, style or class does (the screen's scale, a new line). The hook answers
 *                 a ref callback (since v0.40.0): put it on a box that may render later, and it
 *                 watches from the moment the box is there until it leaves. With a ref of the
 *                 caller's instead, it watches the box that ref holds when the component mounts.
 *                 A scrolling ancestor is added to the size observer in the next frame (since v0.63.0,
 *                 BACKLOG 154): an observation added inside the observer's own delivery is the browser's
 *                 "ResizeObserver loop" notice.
 *                 Without a ResizeObserver (a test's DOM) it does nothing. The box names itself
 *                 and, since v0.68.0 (K291), carries `data-sk-scroll-stop` while it is a stop, which the kit's focus
 *                 ring is drawn by (a stop of an ancestor has `data-sk-ancestor-stop`).
 *                 Exported for games since v0.39.0. A second argument, a name (since v0.48.1,
 *                 ResultFrame's reveal), makes the box a `role="region"` with that
 *                 `aria-label` while it scrolls and neither otherwise. Since v0.52.1 a box that stops
 *                 scrolling (so stops being a Tab stop) leaves no scrolling ancestor with nothing
 *                 to focus: that ancestor becomes a Tab stop, unnamed (`settleAncestors` below; its name is the
 *                 game's). Since v0.53.0 the box is marked `data-sk-scrolling` for a moment after each
 *                 scroll (./scrollingMark), so the thin scrollbar of the result's boxes shows while they
 *                 move (K141). Since v0.68.0 (K292) it also marks the box's own row `data-sk-own-held` while it is
 *                 held at an edge (./ownHeld).
 * Source:        seasonal-mini-games apps/web/src/components/scrollTabStop.ts (feat/kit-0.22),
 *                 as a hook; the style and the class are watched too.
 */
import { type RefCallback, type RefObject } from 'react';
export declare function useScrollTabStop(box?: RefObject<HTMLElement | null>, label?: string): RefCallback<HTMLElement>;
