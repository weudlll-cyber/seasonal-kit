import { capture, TAKE_SIZES } from './capture.js';
import { TAKE_INSTANT } from './captureDeterminism.js';
export { instantAfter } from './captureDeterminism.js';
export const COMPARE_INSTANT = TAKE_INSTANT;
export const COMPARE_SIZES = TAKE_SIZES;
export const captureScreens = (page, screens, options) => capture(page, screens, { ...options, schemes: ['light'] });
