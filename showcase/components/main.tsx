/**
 * @file   showcase/components/main.tsx
 * @brief  The kit's base components on one page, for a look in both themes.
 *
 * Responsibility: one set of controls, the kit's (`css/components.css`). `?theme=light|dark` as
 *                 the showcase's other pages; the header's toggle switches. The look review that
 *                 once drew three games' rules beside it is closed (K95); no game's copy is kept
 *                 here (audit 05-1). Never shipped.
 * Source:         new in the kit (K78).
 */
import '../../css/tokens.css';
import '../../css/fonts.css';
import '../../css/shell.css';
import '../../css/fit.css';
import '../../css/components.css';
import './page.css';

import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

import { ThemeToggle } from '../../src/react/index.js';
import { storeTheme } from '../../src/theme.js';

// The kit's own classes; the page is the review of `css/components.css` alone (K78, closed by K95).
const kit = {
  button: (kind?: 'primary' | 'danger' | 'big'): string =>
    `sk-btn${kind === undefined ? '' : ` sk-btn--${kind}`}`,
  panel: 'sk-panel',
  inset: 'sk-panel sk-panel--inset',
  field: 'sk-field',
  input: 'sk-input',
  select: 'sk-select',
  chip: 'sk-chip',
  live: 'sk-badge-live',
};

function Controls(): ReactElement {
  return (
    <section className="components-column look-kit" aria-label="Kit components">
      <h2>Kit components</h2>
      <div className="components-row">
        <button type="button" className={kit.button('primary')}>
          Primary
        </button>
        <button type="button" className={kit.button()}>
          Second
        </button>
        <button type="button" className={kit.button('danger')}>
          Leave
        </button>
        <button type="button" className={kit.button('primary')} disabled>
          Disabled
        </button>
      </div>
      <button type="button" className={kit.button('big')}>
        Start the round
      </button>
      <div className={kit.panel}>
        <p>A panel on the page.</p>
        <div className={kit.inset}>An inner panel.</div>
      </div>
      <label className={kit.field}>
        <span>Display name</span>
        <input className={kit.input} placeholder="e.g. Ana" />
      </label>
      <label className={kit.field}>
        <span>Season</span>
        <select className={kit.select} defaultValue="winter">
          <option value="winter">Winter</option>
          <option value="spring">Spring</option>
        </select>
      </label>
      <label className={kit.field}>
        <span>Locked now</span>
        <input className={kit.input} defaultValue="30 s" disabled />
      </label>
      <p className="components-row">
        <span className={kit.chip}>12 players</span>
        <span className={kit.live}>LIVE</span>
      </p>
    </section>
  );
}

const theme = new URLSearchParams(window.location.search).get('theme');
if (theme === 'light' || theme === 'dark') storeTheme(theme);

const root = document.getElementById('root');
if (root !== null) {
  createRoot(root).render(
    <main className="components-page">
      <header className="components-row">
        <h1>Base components</h1>
        <ThemeToggle />
      </header>
      <div className="components-grid">
        <Controls />
      </div>
    </main>,
  );
}
