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
import type { ReactElement } from 'react';
import type { Season } from './StartCard.js';
export type BallTone = Season | 'accent';
export type BallSize = 'large' | 'medium' | 'small';
export type BallFace = 'disc' | 'tone';
export interface BallProps {
    readonly name: string;
    readonly label: string;
    readonly tone?: BallTone;
    readonly color?: string;
    readonly size?: BallSize;
    readonly face?: BallFace;
    readonly className?: string;
}
export declare function Ball(p: BallProps): ReactElement;
