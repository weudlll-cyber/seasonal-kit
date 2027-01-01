/**
 * @file   src/react/index.ts
 * @brief  The `@seasonal/kit/react` entry: the screen building blocks over the kit's
 *         framework-free core.
 *
 * Responsibility: name everything a game's React code may import: the theme hooks and toggle,
 *                 the disclosure hook, the fit hooks (`useFitScale`, `useLeastRows`, `useDrawingBox`,
 *                 `usePinFit`) and the scroll box with its Tab stop (`ScrollBox`, `useScrollTabStop`),
 *                 the back link, the docked screen and its chat with the website's and an origin's chat
 *                 frame, the hooks a game's own chat room reports arrivals with and reads the dock's
 *                 sight from, the frames a game fills (the start card and the result), the season
 *                 icons, the ball, the player figure (`Figure`, K153), the step badges, the round's
 *                 focus mode: the game bar, its panels, full screen and the phase strip, the link back
 *                 to the shared call, the test-round marks, `useApiGet` and `useCountdown`;
 *                 the shared game parts of step 3 (`Panel`, K322; `Ranking`, K323; `Podium`, K324);
 *                 and the shared app header (K21). The development sign-in is its own entry
 *                 (`@seasonal/kit/react/dev`, ./dev), so a production bundle never holds it. React
 *                 is an optional peer dependency, so games without React never load
 *                 this entry (SECURITY.md).
 * Source:         new in the kit.
 */
export { AppHeader, } from './AppHeader.js';
export { ActionButton } from './ActionButton.js';
export { Banner } from './Banner.js';
export { ActionMessage, FieldMessage, } from './Messages.js';
export { sentenceOf, useAction } from './useAction.js';
export { LoadState } from './LoadState.js';
export { Panel } from './Panel.js';
export { Podium, } from './Podium.js';
export { Ranking, } from './Ranking.js';
export { CrashBoundary, CrashScreen, } from './CrashScreen.js';
export { HelpButton } from './HelpButton.js';
export { checkHelp, HELP_SECTIONS, } from './helpContent.js';
export { HelpPanel } from './HelpPanel.js';
export { useLoad } from './useLoad.js';
export { ConfirmButton, useConfirm, } from './Confirm.js';
export { BackLink } from './BackLink.js';
export { DockedScreen } from './DockedScreen.js';
export { useDockArrivals, useDockSight, useDockView, } from './dockSight.js';
export { GameBar, } from './GameBar.js';
export { PhaseStrip } from './PhaseStrip.js';
export { useFocusMode } from './useFocusMode.js';
export { useFullscreen } from './useFullscreen.js';
export { BackToCall } from './SharedCall.js';
export { StepBadges } from './StepBadges.js';
export { useApiGet, useApiGetRetry } from './useApiGet.js';
export { useCountdown } from './useCountdown.js';
export { usePanels } from './usePanels.js';
export { ResultFrame } from './ResultFrame.js';
export { SeasonIcon } from './SeasonIcon.js';
export { Ball } from './Ball.js';
export { Figure } from './Figure.js';
export { StartCard } from './StartCard.js';
export { TestBadge, TestersOnlyNotice, TestRoundSwitch, } from './TestRound.js';
export { ThemeToggle, useShownTheme, useTheme } from './theme.js';
export { useDisclosure } from './useDisclosure.js';
export { useFitScale } from './useFitScale.js';
export { ScrollBox } from './ScrollBox.js';
export { useScrollTabStop } from './useScrollTabStop.js';
export { useLeastRows } from './useLeastRows.js';
export { useDrawingBox } from './useDrawingBox.js';
export { usePinFit } from './usePinFit.js';
export { OriginChatFrame, WebsiteChatFrame, } from './WebsiteChatFrame.js';
