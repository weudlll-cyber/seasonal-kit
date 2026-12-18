/**
 * @file   src/pinFit.ts
 * @brief  Whether a part can stay pinned above a docked screen's content: its height against the room in sight.
 *
 * Responsibility: `watchPinFit(el, { share }, onPin)` marks an element `data-sk-pin` and says, at once and
 *                 again only where it changed, `{ pinned, height, room }`: the element's height, the height in
 *                 sight around it (./sightWatch: the docked screen's content box, never more than the
 *                 window shows) and whether the element is at most `share` of that room (half by default).
 *                 A part that is more than that cannot stay above what it pins: it scrolls away with the
 *                 page. It looks again in the next frame, never inside an observer's delivery, after a new
 *                 size of the element or the screen, a resize and each fitting, so a game needs no observer
 *                 of its own on the screen's height and cannot start a loop with one. The mark's value is
 *                 `pinned` or `free`, for a stylesheet.
 * Depends on:     ./sightWatch
 * Used by:        ./react/usePinFit
 * Source:         new in the kit (v0.66.4); it replaces what Seasonal Cases measures itself
 *                 (apps/web/src/stage/usePlaqueFit.ts, BACKLOG 112).
 */
import { sightOf, watchSight } from './sightWatch.js';

export interface PinFit {
  // Whether the element is at most `share` of the room in sight: it may stay pinned.
  readonly pinned: boolean;
  // The element's height, in CSS px.
  readonly height: number;
  // The height in sight around it, in CSS px.
  readonly room: number;
}

export interface PinFitOptions {
  // The most of the room the element may take and stay pinned, above 0 and at most 1 (half by default).
  readonly share?: number | undefined;
}

const PIN_MARK = 'data-sk-pin';

export function watchPinFit(
  el: HTMLElement,
  options: PinFitOptions,
  onPin: (pin: PinFit) => void,
): () => void {
  const share = options.share ?? 0.5;
  let said = '';
  // Marked at once, so the fit finds it (./refit) before it has a height.
  el.setAttribute(PIN_MARK, '');
  const stop = watchSight(el, (main) => {
    const height = el.offsetHeight;
    const room = sightOf(main);
    // An element that is not laid out has no height to say.
    if (height <= 0) return;
    const pinned = height <= room * share;
    el.setAttribute(PIN_MARK, pinned ? 'pinned' : 'free');
    const now = `${String(pinned)} ${String(height)} ${String(room)}`;
    if (now === said) return;
    said = now;
    onPin({ pinned, height, room });
  });
  return () => {
    stop();
    el.removeAttribute(PIN_MARK);
  };
}
