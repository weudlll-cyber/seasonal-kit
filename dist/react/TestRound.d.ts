/**
 * @file   src/react/TestRound.tsx
 * @brief  The parts of a test round every game shows alike: its TEST badge, the "Coming soon"
 *         notice and the host's "Test round" switch (K139).
 *
 * Responsibility: three small parts, each the game's to place and to feed with its own data:
 *                 - `TestBadge`: "TEST" in the live colour pair, the kit's contrast-checked one, as
 *                   a square-cornered tag with a dashed inner line so it is not read as the "live"
 *                   badge; its text follows the screen's scale where it is on a fitted root
 *                   (`--sk-fit-font-size-small`, plain token elsewhere) and never goes under the
 *                   text floor. A hidden sentence says what it means for a reader who cannot see
 *                   it. A game puts it on every screen of a test round: in the start card's `badge`,
 *                   a result's `lines`, the game bar's `lead`, the header.
 *                 - `TestersOnlyNotice`: the screen a game answers with, in place of the game, to
 *                   anyone who may not enter while the game's card is "Coming soon"
 *                   (`mayEnter`, ../server/identity): a panel with a heading and one line that the
 *                   game is being tested. Words are the game's through `title` and `children`.
 *                 - `TestRoundSwitch`: the host's choice at the start of a round (a `role="switch"`
 *                   button, the kit's `sk-btn`, 44 px, off by default). The game keeps the value,
 *                   sends it with the start and never changes it afterwards. The kit has no host
 *                   controls of its own, so the switch is not wired into any frame: without it
 *                   nothing changes for a game.
 * Depends on:     react, ../../css/components.css
 * Source:         new in the kit (K139).
 */
import { type ReactElement, type ReactNode } from 'react';
export declare function TestBadge(): ReactElement;
export interface TestersOnlyNoticeProps {
    readonly title?: string;
    readonly children?: ReactNode;
}
export declare function TestersOnlyNotice(p: TestersOnlyNoticeProps): ReactElement;
export interface TestRoundSwitchProps {
    readonly checked: boolean;
    readonly onChange: (next: boolean) => void;
    readonly label?: string;
    readonly disabled?: boolean;
}
export declare function TestRoundSwitch(p: TestRoundSwitchProps): ReactElement;
