/**
 * @file   showcase/sweep/FitContent.tsx
 * @brief  The content of the fitted test screens (./Fitted, ./FittedGrid): a title, a lead and cards.
 *
 * Responsibility: `FitContent` is the fitted root's fixed content, as a game's screen holds it: a title, a lead and
 *                 three cards, each a heading, two sentences and a 44 px button. Every size is a fit token, so
 *                 it follows the screen's scale. Never shipped.
 * Source:         new in the kit (K168, v0.60.3), moved out of ./Fitted.
 */
import type { ReactElement } from 'react';

const CARDS = ['Warm up', 'Round one', 'Final'];

export function FitContent(): ReactElement {
  return (
    <>
      <h1>Winter cup</h1>
      <p className="sweep-fit-lead">Six rounds, one winner, and a prize for every player.</p>
      <ul className="sweep-fit-cards">
        {CARDS.map((name) => (
          <li key={name}>
            <h2>{name}</h2>
            <p>Answer fast and keep your streak. The faster, the more points.</p>
            <button type="button" className="sk-bar-button sweep-button">
              Join
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
