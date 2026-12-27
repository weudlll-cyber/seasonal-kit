/**
 * @file   src/react/Ball.tsx
 * @brief  The glossy ball with a short label (v0.55.0, K146).
 *
 * Responsibility: one round ball in a season colour, the accent or a colour the game gives, drawn by
 *                 ../../css/ball.css. `face` is `disc` (a white centre disc carries the label, the
 *                 default) or `tone` (the label on the colour). `size` is `large`, `medium` (the
 *                 default) or `small`. The game passes the accessible `name` (the ball is one
 *                 image for a screen reader; its label is for the eyes), so it says what the ball
 *                 means ("Number 7", "Place 1"), not the same letters again. It has no motion.
 * Source:         new in the kit (K146), for the glossy balls of seasonal-bingo-royale
 *                 (apps/web/src/game/glossBall.css at 1acb90d).
 */
import type { CSSProperties, ReactElement } from 'react';

import { useViewMarks } from './dockSight.js';
import type { Season } from './StartCard.js';

export type BallTone = Season | 'accent';
export type BallSize = 'large' | 'medium' | 'small';
export type BallFace = 'disc' | 'tone';

export interface BallProps {
  // What the ball means, for a screen reader.
  readonly name: string;
  // The short text on it: a number, a letter or two.
  readonly label: string;
  // A season colour or the accent; a game's own colour goes in `color` instead.
  readonly tone?: BallTone;
  // Any CSS colour (a token, `#9a7fd1`), instead of `tone`.
  readonly color?: string;
  readonly size?: BallSize;
  readonly face?: BallFace;
  readonly className?: string;
}

export function Ball(p: BallProps): ReactElement {
  useViewMarks();
  const own = p.color === undefined ? undefined : ({ '--sk-ball-tone': p.color } as CSSProperties);
  return (
    <span
      className={['sk-ball', p.className].filter(Boolean).join(' ')}
      role="img"
      aria-label={p.name}
      data-sk-tone={p.color === undefined ? (p.tone ?? 'autumn') : undefined}
      data-sk-size={p.size ?? 'medium'}
      data-sk-face={p.face ?? 'disc'}
      style={own}
    >
      <span aria-hidden="true">{p.label}</span>
    </span>
  );
}
