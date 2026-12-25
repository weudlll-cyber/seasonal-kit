/**
 * @file   showcase/embed/standin.ts
 * @brief  The stand-ins of the website's chat and call pages take the kit's look (never shipped).
 *
 * Responsibility: the two stub pages (./chat, ./call) are documents of their own inside the dock's frames. They
 *                 take the kit's tokens, its font and the page's theme (`?theme=` where the address has it, as
 *                 the chat's does; else the stored choice, which the framing page set on the same origin), so the
 *                 dark dock shows a dark frame in the kit's surface, text and font and not a white box in a
 *                 serif face. Showcase only: the real pages are the website's.
 * Depends on:     ../../css/tokens.css, ../../css/fonts.css, ../../src/theme, ./standin.css
 * Source:         new in the kit.
 */
import '../../css/tokens.css';
import '../../css/fonts.css';
import './standin.css';
import { applyTheme, resolveTheme } from '../../src/theme.js';

const asked = new URLSearchParams(window.location.search).get('theme');
applyTheme(asked === 'dark' || asked === 'light' ? asked : resolveTheme());
