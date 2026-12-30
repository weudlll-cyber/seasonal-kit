/**
 * @file   src/index.ts
 * @brief  Public entry point of @seasonal/kit for the browser: the theme logic and the game
 *         side of the website integration.
 *
 * Responsibility: name everything a game's browser code may import from the package root: the
 *                 theme, the website sign-in, the chat embed and its arrivals, the call-view slot
 *                 with its messages, `isLocalPath` (since this version), `ROOT_FONT_EVENT` (the event a
 *                 game sends after it sets the root font itself, K280), `clockText`, the `FrameLink` type and the
 *                 player figure (K153): its catalogue for pickers, its code and parser, the seeded
 *                 random figure and its SVG, pure so the website's server uses them too.
 *                 The CSS files and the early theme script are their own exports; the Vite
 *                 plugin is `@seasonal/kit/vite` (Node only, kept out of browser bundles).
 *                 ./frameMessages stays internal: games use the typed links.
 * Source:         new in the kit (the entry point).
 */
export {
  applyTheme,
  onShownThemeChange,
  onSystemThemeChange,
  resolveTheme,
  shownTheme,
  storedTheme,
  storeTheme,
  systemTheme,
  type Theme,
} from './theme.js';
export {
  ApiError,
  basePathOf,
  createApiClient,
  type Api,
  type ApiCall,
  type ApiClientOptions,
} from './apiClient.js';
export { clockOffset, type ClockSample } from './serverClock.js';
export { isLocalPath } from './localPath.js';
// The event a game dispatches on `document` after it sets the page's root font itself (`detail.fontSize`, px).
export { ROOT_FONT_EVENT } from './refit.js';
export {
  signInAgain,
  signInAgainAfter,
  websiteLoginHref,
  websiteSignInHref,
} from './websiteSignIn.js';
export {
  chatEmbedUrl,
  connectChat,
  type ChatLinkOptions,
  type EmbedTheme,
  type FromChat,
  type ToChat,
} from './chatEmbed.js';
export {
  chatBarText,
  createChatArrivals,
  type ChatArrival,
  type ChatArrivals,
  type ChatArrivalsState,
} from './chatArrivals.js';
export {
  callEmbedUrl,
  connectCall,
  connectSharedCall,
  sharedCallEmbedUrl,
  type CallLinkOptions,
  type CallStatus,
  type FromCall,
  type ToCall,
} from './callView.js';
export {
  CALL_SLOT,
  callSlot,
  type CallSlot,
  type CallSlotForm,
  type CallSlotInput,
} from './callSlot.js';
export { DOCK_STRIP, dockStripHeight } from './dockStrip.js';
export type { FrameLink } from './frameMessages.js';
export { clockText } from './clock.js';
export {
  FIGURE_BEARDS,
  FIGURE_BODIES,
  FIGURE_BOTTOMS,
  FIGURE_CLOTHING,
  FIGURE_EXPRESSIONS,
  FIGURE_GLASSES,
  FIGURE_HAIR_COLOURS,
  FIGURE_HAIRS,
  FIGURE_HEADS,
  FIGURE_HEADWEAR,
  FIGURE_ITEMS,
  FIGURE_PATTERNS,
  FIGURE_SKINS,
  FIGURE_WHEELCHAIRS,
  type FigureColour,
  type FigureExpression,
  type FigurePart,
  type FigureSkin,
  type FigureSpec,
} from './figureCatalogue.js';
export { figureCode, parseFigure } from './figureCode.js';
export { randomFigure } from './figureRandom.js';
export { figureSvg, type FigurePose, type FigureSvgOptions, type FigureView } from './figureSvg.js';
