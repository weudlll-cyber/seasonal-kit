/**
 * @file   src/react/useDockReserve.ts
 * @brief  React hook: the height a screen keeps free at the bottom for the chat dock to come,
 *         while it has no chat yet.
 *
 * Responsibility: on the dock's desktop view (./dockSight `useDockView`) the docked chat's strip
 *                 height (../dockStrip `dockStripHeight`): what the game set as
 *                 `--sk-dock-strip-height` at any window height (since v0.58.0, 100 to 190 px),
 *                 else `CALL_SLOT.height` (190 px), or in a window under `CALL_SLOT.lowBelow`
 *                 (760 px) high the low strip: 100 px, or what the game set as the deprecated
 *                 `--sk-dock-low-height` (since v0.54.0; ../callSlot, ../../css/dock.css). `from`
 *                 is the element that holds the token, the page by default (a screen's own);
 *                 on the phone view nothing (the chat bar comes in the layout). It follows the
 *                 window. A game without a chat sets it as its own bottom space, so the dock fits
 *                 later without a new layout (Cases 20). The first render reads the window, as
 *                 `useDockView` does.
 * Source:         seasonal-cases packages/ui/src/pending/useDockReserve.ts at cc75504 (BACKLOG 20).
 */
import { useEffect, useState } from 'react';
import { dockStripHeight } from '../dockStrip.js';
import { viewHeightPx } from '../viewMarks.js';
import { useDockView } from './dockSight.js';
// The window's height in px at a 16 px root font (../viewMarks), followed on a resize and on a
// root font change.
function useWindowHeight() {
    const [height, setHeight] = useState(viewHeightPx);
    useEffect(() => {
        const resized = () => {
            setHeight(viewHeightPx());
        };
        window.addEventListener('resize', resized);
        document.addEventListener('sk-root-font', resized);
        return () => {
            window.removeEventListener('resize', resized);
            document.removeEventListener('sk-root-font', resized);
        };
    }, []);
    return height;
}
export function useDockReserve(from) {
    const view = useDockView();
    const height = useWindowHeight();
    return view === 'desktop' ? dockStripHeight(height, from) : 0;
}
