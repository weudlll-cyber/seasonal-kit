/**
 * @file   src/react/usePlayAreaBox.ts
 * @brief  React hook: lays a layer over the screen's play area and keeps it there (K262).
 *
 * Responsibility: `usePlayAreaBox(layer)` finds the docked screen's content box (`.sk-docked-main`, what
 *                 ./DockedScreen draws above the chat strip and the call) and gives the layer its place as
 *                 `--sk-help-top`, `--sk-help-left`, `--sk-help-width` and `--sk-help-height` (document
 *                 coordinates, for a layer positioned in the page), marking it `data-sk-over`. It follows
 *                 the box when the window, the box or the page around it changes size (the header folds,
 *                 a keyboard opens), so the layer is never a size that is right at one window only. With
 *                 no docked screen on the page there is no mark and the layer's stylesheet fills the
 *                 window. The strip, the call and the bar stay outside the layer, so they stay in sight
 *                 and usable. Written through the CSSOM, as the page's policy allows (K192).
 * Depends on:     react
 * Source:         new in the kit (K262).
 */
import { useLayoutEffect, type RefObject } from 'react';

const PLAY_AREA = '.sk-docked-main';
const PROPS = ['--sk-help-top', '--sk-help-left', '--sk-help-width', '--sk-help-height'] as const;

// Where the page's origin lies in the window: the page itself, or a positioned body's padding box.
function originOf(): { readonly x: number; readonly y: number } {
  const body = document.body;
  if (getComputedStyle(body).position === 'static')
    return { x: -window.scrollX, y: -window.scrollY };
  const box = body.getBoundingClientRect();
  return { x: box.left + body.clientLeft, y: box.top + body.clientTop };
}

export function usePlayAreaBox(layer: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = layer.current;
    const area = document.querySelector(PLAY_AREA);
    if (el === null || area === null) return undefined;
    const follow = (): void => {
      const box = area.getBoundingClientRect();
      const origin = originOf();
      const values = [box.top - origin.y, box.left - origin.x, box.width, box.height];
      PROPS.forEach((name, i) => {
        el.style.setProperty(name, `${String(values[i])}px`);
      });
    };
    el.setAttribute('data-sk-over', '');
    follow();
    // The box itself, what it stands in and the page: any of them moves the box without resizing it.
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(follow);
    for (const part of [area, area.parentElement, document.body]) {
      if (part !== null) watch?.observe(part);
    }
    window.addEventListener('resize', follow);
    return () => {
      window.removeEventListener('resize', follow);
      watch?.disconnect();
      el.removeAttribute('data-sk-over');
      for (const name of PROPS) el.style.removeProperty(name);
    };
  }, [layer]);
}
