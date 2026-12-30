import { capture, TAKE_SIZES } from './capture.js';
export const COMPARE_SIZES = TAKE_SIZES;
export const captureScreens = (page, screens, options) => capture(page, screens, { ...options, schemes: ['light'] });
