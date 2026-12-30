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
export { findWeakContainers } from './containers.js';
export { findLowContrast } from './contrast.js';
export { inBatches, latencies, watchServer, } from './load.js';
export { findFixedColours, findSmallText } from './guards.js';
export { captureLook, DESKTOP, PHONE, setTheme, settle, SWEEP_SIZES, } from './screens.js';
export { capture, TAKE_SIZES, } from './capture.js';
export { RASTER_ARGS } from './captureDeterminism.js';
export { screensFor } from './captureMap.js';
export { compareNights, compareTakes, readVerdict, } from './compareTakes.js';
// The old entry of the compare capture, until the games adopt `capture` (./compareCapture's header).
export { captureScreens, COMPARE_SIZES, } from './compareCapture.js';
export { playMatch, playOutFolder, } from './play.js';
export { PLAY_DAY, PLAY_NIGHT } from './playWindows.js';
export { parseRecording, RECORDING_VERSION, } from './recording.js';
export { findPrivacyGaps } from './privacyData.js';
export { checkServerBuild, headCommit } from './serverBuild.js';
export { probe, } from './probe.js';
export { DEFAULT_MEMBERS, startPreview, } from './preview.js';
export { startWebsiteStandIn } from './websiteStandIn.js';
export { sweep } from './sweep.js';
export { axeFinder } from './sweepAxe.js';
export { sharedSetup } from './sweepShare.js';
