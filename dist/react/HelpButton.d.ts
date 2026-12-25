/**
 * @file   src/react/HelpButton.tsx
 * @brief  The "?" button that opens the help, and the one place for it in the header and the game bar (K262).
 *
 * Responsibility: `HelpButton` is a 44 px bar button showing "?" with the accessible name "Help"
 *                 (`aria-expanded`, `aria-controls` while open). Pressed, it opens ./HelpPanel with the
 *                 project's content; the panel closes with its Close button, with the "?" button again or
 *                 with Escape from inside it, and the focus goes back to the "?" button (./useDisclosure,
 *                 reused). Nothing else changes: no route, no new page, no state of the game lost or
 *                 paused. ./AppHeader and ./GameBar take it through their one `help` prop and put it in
 *                 one fixed place (the header's controls just before the theme toggle, the bar's last
 *                 button); a project passes its content and nothing else. Minimum space: 44 px.
 * Depends on:     react, ./HelpPanel, ./barButtonClass, ./helpContent, ./useDisclosure
 * Source:         new in the kit (K262).
 */
import type { ReactElement } from 'react';
import type { HelpContent } from './helpContent.js';
export interface HelpButtonProps {
    readonly content: HelpContent;
    readonly buttonClassName?: string;
}
export declare function HelpButton(p: HelpButtonProps): ReactElement;
