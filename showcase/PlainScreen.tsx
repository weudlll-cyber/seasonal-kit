/**
 * @file   showcase/PlainScreen.tsx
 * @brief  The frameless look's parts on one page, in both themes (v0.55.0): `?screen=plain`.
 *
 * Responsibility: the glossy balls (five tones, both faces, three sizes), the caption, the plain
 *                 list at the normal and the dense pitch (one with a long name, one in a ScrollBox),
 *                 a bare panel beside a framed one, and lists in prose with their markers
 *                 (`#prose`, v0.56.0). ./plain.spec.ts measures it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { Ball, type BallSize, type BallTone } from '../src/react/index.js';
import { StopBox } from './StopBox.js';

const TONES: readonly BallTone[] = ['spring', 'summer', 'autumn', 'winter', 'accent'];
const SIZES: readonly BallSize[] = ['large', 'medium', 'small'];
const NAMES = ['Ada', 'Bo', 'Cleo', 'Alexandra Konstantinopolitan Schmidt', 'Eve'];

function Balls({ face }: { readonly face: 'disc' | 'tone' }): ReactElement {
  return (
    <div data-testid={`balls-${face}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {SIZES.flatMap((size) =>
        TONES.map((tone) => (
          <Ball
            key={`${size}-${tone}`}
            name={`${tone} ${size}`}
            label="7"
            tone={tone}
            size={size}
            face={face}
          />
        )),
      )}
    </div>
  );
}

function List({ dense, id }: { readonly dense: boolean; readonly id: string }): ReactElement {
  return (
    <ul
      id={id}
      className={dense ? 'sk-plain-list sk-plain-list--dense' : 'sk-plain-list'}
      style={{ width: 260 }}
    >
      {NAMES.map((name, i) => (
        <li key={name}>
          <span>{name}</span>
          <span>{100 - i * 10}</span>
        </li>
      ))}
    </ul>
  );
}

export function PlainScreen(): ReactElement {
  return (
    <div className="showcase-screen" style={{ display: 'grid', gap: 16, padding: 16 }}>
      <h2 className="sk-caption">Balls on a disc</h2>
      <Balls face="disc" />
      <h2 className="sk-caption">Balls on the tone</h2>
      <Balls face="tone" />
      <h2 className="sk-caption" id="caption">
        Standings
      </h2>
      <List dense={false} id="normal" />
      <List dense id="dense" />
      <StopBox id="boxed" style={{ height: 96, width: 260, overflowY: 'auto' }}>
        <ul className="sk-plain-list sk-plain-list--dense">
          {Array.from({ length: 12 }, (_, i) => (
            <li key={i}>Player {i + 1}</li>
          ))}
        </ul>
      </StopBox>
      <section id="prose">
        <p>A list in prose keeps its markers:</p>
        <ul>
          <li>
            Bullets in both themes
            <ul>
              <li>a circle inside a list</li>
            </ul>
          </li>
          <li>in the text’s colour</li>
        </ul>
        <ol>
          <li>First</li>
          <li>Second</li>
        </ol>
      </section>
      <div style={{ display: 'flex', gap: 16 }}>
        <div id="framed" className="sk-panel">
          Framed
        </div>
        <div id="bare" className="sk-panel sk-panel--bare">
          Bare
        </div>
        <div id="bare-inset" className="sk-panel sk-panel--inset sk-panel--bare">
          Bare inset
        </div>
      </div>
    </div>
  );
}
