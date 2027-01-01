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
export {
  AppHeader,
  type AppHeaderProps,
  type HeaderAccount,
  type HeaderLink,
} from './AppHeader.js';
export { ActionButton, type ActionButtonProps, type ButtonTone } from './ActionButton.js';
export { Banner, type BannerProps, type BannerTone } from './Banner.js';
export {
  ActionMessage,
  FieldMessage,
  type ActionMessageProps,
  type ActionTone,
  type FieldMessageProps,
} from './Messages.js';
export { sentenceOf, useAction, type Action, type ActionWords } from './useAction.js';
export { LoadState, type LoadStateProps } from './LoadState.js';
export { Panel, type PanelProps, type PanelTone } from './Panel.js';
export type { MoreButton, OwnAttrs } from './ownAttrs.js';
export {
  Podium,
  type PodiumPlaced,
  type PodiumPrize,
  type PodiumProps,
  type PodiumWinner,
} from './Podium.js';
export {
  Ranking,
  type RankColumn,
  type RankGroup,
  type RankMore,
  type RankingProps,
  type RankRowBase,
} from './Ranking.js';
export {
  CrashBoundary,
  CrashScreen,
  type CrashBoundaryProps,
  type CrashScreenProps,
} from './CrashScreen.js';
export { HelpButton, type HelpButtonProps } from './HelpButton.js';
export {
  checkHelp,
  HELP_SECTIONS,
  type HelpContent,
  type HelpKey,
  type HelpSection,
} from './helpContent.js';
export { HelpPanel, type HelpPanelProps } from './HelpPanel.js';
export { useLoad, type Load, type LoadOptions } from './useLoad.js';
export {
  ConfirmButton,
  useConfirm,
  type Confirm,
  type ConfirmButtonProps,
  type ConfirmInput,
  type ConfirmRequest,
} from './Confirm.js';
export { BackLink, type BackLinkProps } from './BackLink.js';
export { DockedScreen, type DockedScreenProps } from './DockedScreen.js';
export {
  useDockArrivals,
  useDockSight,
  useDockView,
  type DockSightValue,
  type DockView,
} from './dockSight.js';
export {
  GameBar,
  type BarAction,
  type BarFact,
  type BarIconName,
  type BarPress,
  type BarPressIconName,
  type BarToggle,
  type GameBarProps,
} from './GameBar.js';
export { PhaseStrip, type PhasePart, type PhaseStripProps } from './PhaseStrip.js';
export { useFocusMode } from './useFocusMode.js';
export { useFullscreen, type Fullscreen } from './useFullscreen.js';
export { BackToCall, type BackToCallProps } from './SharedCall.js';
export { StepBadges, type StepBadgesProps } from './StepBadges.js';
export { useApiGet, useApiGetRetry, type Loaded } from './useApiGet.js';
export { useCountdown } from './useCountdown.js';
export { usePanels, type Panels } from './usePanels.js';
export { ResultFrame, type ResultFrameProps } from './ResultFrame.js';
export { SeasonIcon, type SeasonIconProps } from './SeasonIcon.js';
export { Ball, type BallFace, type BallProps, type BallSize, type BallTone } from './Ball.js';
export { Figure, type FigureProps } from './Figure.js';
export { StartCard, type Season, type StartCardProps } from './StartCard.js';
export {
  TestBadge,
  TestersOnlyNotice,
  TestRoundSwitch,
  type TestersOnlyNoticeProps,
  type TestRoundSwitchProps,
} from './TestRound.js';
export { ThemeToggle, useShownTheme, useTheme } from './theme.js';
export { useDisclosure, type Disclosure } from './useDisclosure.js';
export { useFitScale } from './useFitScale.js';
export { ScrollBox } from './ScrollBox.js';
export { useScrollTabStop } from './useScrollTabStop.js';
export { useLeastRows } from './useLeastRows.js';
export { useDrawingBox } from './useDrawingBox.js';
export type { DrawingBox, DrawingBoxOptions } from '../drawingBox.js';
export { usePinFit } from './usePinFit.js';
export type { PinFit, PinFitOptions } from '../pinFit.js';
export {
  OriginChatFrame,
  WebsiteChatFrame,
  type OriginChatFrameProps,
  type WebsiteChatFrameProps,
} from './WebsiteChatFrame.js';
