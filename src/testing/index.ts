/**
 * @file   src/testing/index.ts
 * @brief  The `@seasonal/kit/testing` entry: what a game's own Vitest and Playwright suites use.
 *
 * Responsibility: name the test tools (`ROOT_FONT_EVENT`, since v0.68.0, K280: the event that tells the page its
 *                 root font was set, which the sweep and the capture send; `checkServerBuild` and `headCommit`, since v0.66.8: is the
 *                 server the game and commit under test; `playMatch`, sk-play, since v0.61.0, K172: a demo match
 *                 watched all the way through (its option `screens` is the game recorder, K319: `ScreenRecorder`,
 *                 `ScreenReader`, `RecordedScreen`, and for the bench `parseRecording`, `ScreenMount`; `playOutFolder`,
 *                 K315, is the folder it writes into); `capture` and `compareTakes`, since test tools step 2: the
 *                 pictures of a set of screens, the same every time, and two or more takes set against each
 *                 other; `captureScreens`, since v0.51.0, K140, is the old entry of `capture`): the sizes, the theme switch, the screenshots of a look,
 *                 the probe and the sweep, the load check's measuring helpers, the website's
 *                 stand-in and its local preview (`startPreview`, since v0.46.0), the container hardening check, the privacy data list's check, and the
 *                 static guards for colours, token contrast and text size. Test code only:
 *                 no other entry of the kit imports it, so it never reaches a game's bundle
 *                 (tests/package.test.ts), and it imports nothing at run time but Node's own
 *                 modules (Playwright is a type here, and an optional peer for that).
 * Source:         new in the kit (K66); see each module's header.
 */
// The event the sweep, the capture and a game's own test send on `document` after they set the root font (K280).
export { ROOT_FONT_EVENT } from '../refit.js';
export { findWeakContainers, type ContainerRole, type HardeningOptions } from './containers.js';
export { findLowContrast, type ContrastInput, type ContrastPair } from './contrast.js';
export {
  inBatches,
  latencies,
  watchServer,
  type Latencies,
  type ServerLoad,
  type WatchOptions,
} from './load.js';
export { findFixedColours, findSmallText, type GuardOptions } from './guards.js';
export {
  captureLook,
  DESKTOP,
  PHONE,
  setTheme,
  settle,
  SWEEP_SIZES,
  type Size,
  type Theme,
} from './screens.js';
export {
  capture,
  TAKE_SIZES,
  type CaptureOptions as TakeOptions,
  type CaptureScreen,
} from './capture.js';
export { RASTER_ARGS, type Fixtures } from './captureDeterminism.js';
export { screensFor, type Choice, type MapEntry } from './captureMap.js';
export type { TakeEntry } from './captureTake.js';
export {
  compareNights,
  compareTakes,
  readVerdict,
  type Take,
  type Verdict,
} from './compareTakes.js';
// The old entry of the compare capture, until the games adopt `capture` (./compareCapture's header).
export {
  captureScreens,
  COMPARE_SIZES,
  type CaptureEntry,
  type CaptureOptions,
} from './compareCapture.js';
export {
  playMatch,
  playOutFolder,
  type PlayOptions,
  type PlayPages,
  type PlayResult,
  type PlayRole,
  type PlayScript,
} from './play.js';
export type { PlayDeclared } from './playProbe.js';
export type { RecordedScreen, ScreenReader, ScreenRecorder } from './playRecorder.js';
export { PLAY_DAY, PLAY_NIGHT, type PlayWindow } from './playWindows.js';
export {
  parseRecording,
  RECORDING_VERSION,
  type Json,
  type NotSecret,
  type Recording,
  type ScreenMount,
} from './recording.js';
export type { StandInField } from './recordingStandIn.js';
export { findPrivacyGaps } from './privacyData.js';
export { checkServerBuild, headCommit, type Expected as ExpectedBuild } from './serverBuild.js';
export {
  probe,
  type IntendedOverlap,
  type IntendedPart,
  type Probe,
  type ProbeDeclarations,
} from './probe.js';
export {
  DEFAULT_MEMBERS,
  startPreview,
  type Preview,
  type PreviewMember,
  type PreviewSettings,
} from './preview.js';
export type { OpenRoundsRead, StandInMember } from './standInContract.js';
export type { StandInGame } from './standInProxy.js';
export { startWebsiteStandIn, type StandInOptions, type WebsiteStandIn } from './websiteStandIn.js';
export { sweep, type Allowed, type SweepOptions, type SweepScreen } from './sweep.js';
export { axeFinder, type AxeFinder, type AxeRun } from './sweepAxe.js';
export type { Check } from './sweepChecks.js';
export { sharedSetup, type SharedSetup } from './sweepShare.js';
export type { VisibleFloor } from './sweepFloors.js';
export type { IntendedMotion } from './sweepMotion.js';
