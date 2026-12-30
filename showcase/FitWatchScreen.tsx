/**
 * @file   showcase/FitWatchScreen.tsx
 * @brief  A fitted screen under a clock that ticks, in a box that scrolls, and a `<details>` that opens (K320).
 *
 * Responsibility: `?screen=fit-watch&case=<case>` shows a fitted root with a clock line, a kit list that the fit reads at
 *                 its least rows (and shows in full), and a `<details>`. `case=scroller` (the default): the root stands in a box
 *                 with no height of its own, itself in a 300 px box that scrolls, so the fit's readings (the list as low as its
 *                 least rows) shorten the box that scrolls and a browser clamps its scroll; `case=page`: the same on the page, which
 *                 scrolls; `case=details`: a box of 300 px that clips, in which the `<details>` that opens grows a part and not
 *                 the box. `&tick=<ms>` writes a new text into the clock every `<ms>` (a clock). ./fitWatch.spec.ts reads them.
 *                 Never shipped.
 * Depends on:     react, ../src/react/useFitScale, ./StopBox
 * Source:         new in the kit (K320), from Mini Games' Mind Games phone page (master 19272821, kit v0.68.0).
 */
import { useEffect, useState, type ReactElement } from 'react';

import { useFitScale } from '../src/react/useFitScale.js';
import { StopBox } from './StopBox.js';

const params = new URLSearchParams(window.location.search);

// A text that changes with each tick and keeps its size (the digits are one width).
function useClock(): string {
  const every = Number(params.get('tick') ?? 0);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (Number.isNaN(every) || every <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCount((n) => n + 1);
    }, every);
    return () => {
      window.clearInterval(timer);
    };
  }, [every]);
  return `tick ${String(1000 + (count % 1000))}`;
}

// The screen: a clock, a list of 30 rows (3 are its least), a part with a `<details>`.
function Root(props: { readonly clock: string }): ReactElement {
  const root = useFitScale<HTMLDivElement>('fit-watch');
  return (
    <div ref={root} data-testid="fw-root">
      <p data-testid="fw-clock" style={{ margin: 0, height: 24 }}>
        {props.clock}
      </p>
      <StopBox id="fw-list" leastRows={3} style={{ overflowY: 'auto' }}>
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i} data-sk-row="" style={{ margin: 0, height: 24 }}>
            row {i + 1}
          </p>
        ))}
      </StopBox>
      <details data-testid="fw-details">
        <summary style={{ height: 24 }}>More</summary>
        <div style={{ height: 'calc(200px * var(--fit, 1))' }}>what is behind it</div>
      </details>
    </div>
  );
}

// The case `details`: the box clips at 300 px whatever the root holds, so what opens grows a part, never the box.
function DetailsCase(props: { readonly clock: string }): ReactElement {
  const root = useFitScale<HTMLDivElement>('fit-watch-details');
  return (
    <div data-testid="fw-box" style={{ height: 300, overflow: 'hidden' }}>
      <div ref={root} data-testid="fw-root">
        <p data-testid="fw-clock" style={{ margin: 0, height: 'calc(100px * var(--fit, 1))' }}>
          {props.clock}
        </p>
        <details data-testid="fw-details">
          <summary style={{ height: 24 }}>More</summary>
          <div style={{ height: 'calc(300px * var(--fit, 1))' }}>what is behind it</div>
        </details>
      </div>
    </div>
  );
}

export function FitWatchScreen(): ReactElement {
  const clock = useClock();
  const which = params.get('case') ?? 'scroller';
  if (which === 'details') return <DetailsCase clock={clock} />;
  if (which === 'page') {
    // The page itself scrolls: a spacer under the screen keeps it long at every reading.
    return (
      <div data-testid="fw-box" style={{ overflow: 'hidden' }}>
        <Root clock={clock} />
        <div style={{ height: 1200 }} />
      </div>
    );
  }
  return (
    <div
      data-testid="fw-scroller"
      style={{ height: 300, overflowY: 'auto', overflowAnchor: 'none' }}
    >
      <div data-testid="fw-box" style={{ overflow: 'hidden' }}>
        <Root clock={clock} />
      </div>
    </div>
  );
}
