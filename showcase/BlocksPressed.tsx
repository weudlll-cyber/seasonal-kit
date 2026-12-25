/**
 * @file   showcase/BlocksPressed.tsx
 * @brief  Presses the real buttons of a block once on mount, so the screen shows the state after them (K262).
 *
 * Responsibility: `Pressed` clicks the buttons named in `steps` (by their words or their `aria-label`), one after the other (the first one
 *                 by default: the block's own button), as a person would; the busy, failed and asking
 *                 states of a block are reached this way and never faked in markup. Never shipped.
 * Source:         new in the kit (K262).
 */
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';

export function Pressed(p: {
  readonly children: ReactNode;
  // The words of the buttons to press, in order; left out, the first button inside.
  readonly steps?: readonly string[];
  // For the box the buttons stand in, where it must lay out as part of a column.
  readonly className?: string;
}): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  // The steps of the first render only: a press that follows another render must not press again.
  const first = useRef(p.steps ?? []);
  useEffect(() => {
    const steps = first.current;
    let turn = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const press = (): void => {
      const buttons = [...(box.current?.querySelectorAll('button') ?? [])];
      const next =
        steps.length === 0
          ? buttons[0]
          : buttons.find(
              (b) => b.textContent === steps[turn] || b.getAttribute('aria-label') === steps[turn],
            );
      next?.click();
      turn += 1;
      if (turn < steps.length) timer = setTimeout(press, 0);
    };
    press();
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    <div ref={box} className={p.className}>
      {p.children}
    </div>
  );
}
