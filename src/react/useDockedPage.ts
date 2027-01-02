/**
 * @file   src/react/useDockedPage.ts
 * @brief  The docked screen marks its own page: `sk-docked-page` on the page's root while it is mounted (K325).
 *
 * Responsibility: ../../css/dock.css sizes the page around a docked screen by the class `sk-docked-page` on the page's
 *                 root. Until v0.69.x every game added it itself, three copies of a few lines (two on `#root` from a layout
 *                 effect, one as a fixed class on its own shell element); now `DockedScreen markPage` does it. `true` is
 *                 `#root`; a selector string is the screen's nearest ancestor that matches it (a page whose root is not
 *                 `#root`); `false` or nothing is no mark. The class is added only where it is not yet there and taken off only by
 *                 the one who added it, so a game that still marks its page itself (step A of the adoption leaves its code
 *                 in place until it deletes it) is not undone by an unmount. A screen asks for it, so none that did not mark
 *                 its page before is given a sized one by an upgrade, and a page that is sometimes not the sized one (a
 *                 host's frame, where it stays as high as its content) passes `false` there. It reads no size.
 *                 An other page (step B, K371) is marked `sk-other-page` instead: the page is not sized, it scrolls as a whole.
 * Depends on:     react
 * Used by:        ./DockedScreen.tsx
 * Source:         Mini Games apps/web/src/shell/useDockedPage.ts:17-26, Bingo apps/web/src/shell/DockedChat.tsx:47-56 and
 *                 Cases apps/web/src/App.tsx (the class on its `.shell` element) at their masters of 2026-12-30 (KIT-LIST
 *                 2026-12-25 row "Bingo 10-18; MG S10-12"); new in the kit (K325).
 */
import { useLayoutEffect, type RefObject } from 'react';

const DOCKED_PAGE = 'sk-docked-page';
const OTHER_PAGE = 'sk-other-page';

export function useDockedPage(
  screen: RefObject<Element | null>,
  mark: boolean | string,
  other = false,
): void {
  const mine = other ? OTHER_PAGE : DOCKED_PAGE;
  useLayoutEffect(() => {
    if (mark === false) return undefined;
    const root =
      mark === true ? document.getElementById('root') : (screen.current?.closest(mark) ?? null);
    if (root === null || root.classList.contains(mine)) return undefined;
    root.classList.add(mine);
    return () => {
      root.classList.remove(mine);
    };
  }, [screen, mark, mine]);
}
