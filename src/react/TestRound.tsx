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
import { useId, type ReactElement, type ReactNode } from 'react';

export function TestBadge(): ReactElement {
  return (
    <span className="sk-test-badge" data-testid="test-badge">
      TEST
      <span className="sk-visually-hidden"> round: it does not count</span>
    </span>
  );
}

export interface TestersOnlyNoticeProps {
  // The heading; default "Coming soon".
  readonly title?: string;
  // The line under it; default says the game is being tested.
  readonly children?: ReactNode;
}

export function TestersOnlyNotice(p: TestersOnlyNoticeProps): ReactElement {
  const headingId = useId();
  return (
    <section
      className="sk-panel sk-testers-only"
      aria-labelledby={headingId}
      data-testid="testers-only"
    >
      <h1 id={headingId}>{p.title ?? 'Coming soon'}</h1>
      <p>{p.children ?? 'This game is being tested and opens for everyone soon.'}</p>
    </section>
  );
}

export interface TestRoundSwitchProps {
  readonly checked: boolean;
  readonly onChange: (next: boolean) => void;
  // The visible name; default "Test round".
  readonly label?: string;
  readonly disabled?: boolean;
}

export function TestRoundSwitch(p: TestRoundSwitchProps): ReactElement {
  const helpId = useId();
  const label = p.label ?? 'Test round';
  return (
    <div className="sk-test-switch">
      <button
        type="button"
        role="switch"
        aria-checked={p.checked}
        aria-describedby={helpId}
        className="sk-btn"
        disabled={p.disabled === true}
        onClick={() => {
          p.onChange(!p.checked);
        }}
      >
        {label}: {p.checked ? 'on' : 'off'}
      </button>
      <p id={helpId} className="sk-field-help">
        Only testers, hosts and admins see a test round. It never counts.
      </p>
    </div>
  );
}
