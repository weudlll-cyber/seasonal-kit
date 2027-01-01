// @vitest-environment jsdom
/**
 * @file   src/react/Panel.test.tsx
 * @brief  `Panel`: a titled section with a body that scrolls and a foot, no fit needed (K322).
 *
 * Responsibility: the title is a heading of the level the project gives (there is no default); the section is
 *                 named by it, or by `label` where no title shows; a head is rendered only where there is a title or
 *                 an aside; the foot is a footer only where given; the three looks and the tone set their class and
 *                 data attribute; the body is the kit's scroll box and gets the title as its name where that is a
 *                 string, `label` first, and `leastRows` reaches the box; the panel needs no `--fit`, no height and
 *                 no scroll box of its own to render; no word of the kit's own appears.
 * Depends on:     vitest, jsdom, @testing-library/react
 *                 The options of K370: the solid look, a band above the head and a wash behind the panel (both clip the panel
 *                 and are off by default; the wash is hidden from readers), and a panel with no title and an aside.
 * Source:         new in the kit (K322, K370).
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Panel } from './Panel.js';
import { useLeastRows } from './useLeastRows.js';
import { useScrollTabStop } from './useScrollTabStop.js';

// The hooks have their own tests; here only what the panel hands them is read.
vi.mock('./useScrollTabStop.js', () => ({ useScrollTabStop: vi.fn(() => () => undefined) }));
vi.mock('./useLeastRows.js', () => ({ useLeastRows: vi.fn(() => () => undefined) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Panel, its parts', () => {
  it('shows the title as the heading of the given level and names the section by it', () => {
    render(
      <Panel title="Patterns" level={3}>
        <p>rows</p>
      </Panel>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Patterns' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Patterns' })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('puts the aside in the head and the foot in a footer, and renders neither where it is not given', () => {
    const { container } = render(
      <Panel
        title="Recent"
        level={2}
        aside={<span>12</span>}
        foot={<button type="button">All</button>}
      >
        <p>rows</p>
      </Panel>,
    );
    const head = container.querySelector('header.sk-panel-head') as HTMLElement;
    expect(within(head).getByText('12')).toBeTruthy();
    const foot = container.querySelector('footer.sk-panel-foot') as HTMLElement;
    expect(within(foot).getByRole('button', { name: 'All' })).toBeTruthy();
    cleanup();
    const bare = render(
      <Panel title="Recent" level={2}>
        <p>rows</p>
      </Panel>,
    ).container;
    expect(bare.querySelector('footer')).toBeNull();
    expect(bare.querySelector('.sk-panel-aside')).toBeNull();
  });

  it('is named by its label and has no head where no title shows and no aside is given', () => {
    const { container } = render(
      <Panel label="Settings">
        <p>rows</p>
      </Panel>,
    );
    expect(container.querySelector('header')).toBeNull();
    expect(screen.getByRole('region', { name: 'Settings' })).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('keeps a head for an aside alone', () => {
    const { container } = render(
      <Panel label="Settings" aside={<span>3</span>}>
        <p>rows</p>
      </Panel>,
    );
    expect(container.querySelector('header')?.textContent).toBe('3');
  });
});

describe('Panel, its words and attributes', () => {
  it('has no word of its own: only what it is given is in it', () => {
    const { container } = render(
      <Panel title="A" level={4} foot="F" aside="S">
        B
      </Panel>,
    );
    expect(container.textContent).toBe('ASBF');
  });

  it('passes the section its own attributes and class', () => {
    render(
      <Panel title="A" level={2} id="side" className="mine" data-testid="p">
        B
      </Panel>,
    );
    const section = screen.getByTestId('p');
    expect(section.id).toBe('side');
    expect(section.className).toContain('mine');
    expect(section.className).toContain('sk-panel-block');
  });
});

describe('Panel, its looks and its body', () => {
  it('is the card by default, and takes the inset and the plain look', () => {
    const look = (v: 'card' | 'inset' | 'solid' | 'plain' | undefined): HTMLElement => {
      cleanup();
      render(
        <Panel title="A" level={2} data-testid="p" {...(v === undefined ? {} : { look: v })}>
          B
        </Panel>,
      );
      return screen.getByTestId('p');
    };
    expect(look(undefined).getAttribute('data-sk-look')).toBe('card');
    expect(look('card').className).toBe('sk-panel sk-panel-block');
    expect(look('inset').className).toBe('sk-panel sk-panel--inset sk-panel-block');
    const plain = look('plain');
    expect(plain.className).toBe('sk-panel sk-panel--bare sk-panel-block');
    expect(plain.getAttribute('data-sk-look')).toBe('plain');
  });

  it('marks its block and its season tone', () => {
    render(
      <Panel title="A" level={2} tone="winter" data-testid="p">
        B
      </Panel>,
    );
    const section = screen.getByTestId('p');
    expect(section.getAttribute('data-sk-block')).toBe('panel');
    expect(section.getAttribute('data-sk-tone')).toBe('winter');
  });

  it('has the kit scroll box as its body and gives the hooks what they need', () => {
    const { container } = render(
      <Panel title="Standings" level={2} leastRows={3}>
        <p>rows</p>
      </Panel>,
    );
    const body = container.querySelector('.sk-panel-body') as HTMLElement;
    expect(body.classList.contains('sk-scroll-box')).toBe(true);
    expect(vi.mocked(useLeastRows)).toHaveBeenCalledWith(3);
    expect(vi.mocked(useScrollTabStop)).toHaveBeenCalledWith(undefined, 'Standings');
  });

  it('names the body by label first, and by nothing where the title is not text', () => {
    render(
      <Panel title={<em>Standings</em>} level={2} label="Standings, all rows">
        B
      </Panel>,
    );
    expect(vi.mocked(useScrollTabStop)).toHaveBeenLastCalledWith(undefined, 'Standings, all rows');
    cleanup();
    render(
      <Panel title={<em>Standings</em>} level={2}>
        B
      </Panel>,
    );
    expect(vi.mocked(useScrollTabStop)).toHaveBeenLastCalledWith(undefined, undefined);
    expect(vi.mocked(useLeastRows)).toHaveBeenLastCalledWith(undefined);
  });
});

describe('Panel, the options of the website inventory (K370)', () => {
  it('takes the solid look: the card’s class, its own mark, and no clip', () => {
    render(
      <Panel title="A" level={2} look="solid" data-testid="p">
        B
      </Panel>,
    );
    const section = screen.getByTestId('p');
    expect(section.className).toBe('sk-panel sk-panel-block');
    expect(section.getAttribute('data-sk-look')).toBe('solid');
    expect(section.hasAttribute('data-sk-clip')).toBe(false);
  });

  it('puts a band before the head and a wash first, clips the panel, and hides the wash from readers', () => {
    const { container } = render(
      <Panel
        title="A"
        level={2}
        band={<img alt="Spring" src="x.png" />}
        wash={<i data-testid="w" />}
        data-testid="p"
      >
        B
      </Panel>,
    );
    const section = screen.getByTestId('p');
    expect(section.hasAttribute('data-sk-clip')).toBe(true);
    const kids = [...section.children].map((c) => c.className);
    expect(kids).toEqual([
      'sk-panel-wash',
      'sk-panel-band',
      'sk-panel-head',
      'sk-scroll-box sk-panel-body',
    ]);
    expect(container.querySelector('.sk-panel-wash')?.getAttribute('aria-hidden')).toBe('true');
    expect(within(section).getByRole('img', { name: 'Spring' })).toBeTruthy();
  });
});

describe('Panel, the clip of a band or a wash and the head of a link (K370)', () => {
  it('clips for a band alone and for a wash alone, and draws neither where none is given', () => {
    const one = (extra: { band?: string; wash?: string }): HTMLElement => {
      cleanup();
      render(
        <Panel title="A" level={2} data-testid="p" {...extra}>
          B
        </Panel>,
      );
      return screen.getByTestId('p');
    };
    expect(one({ band: 'b' }).hasAttribute('data-sk-clip')).toBe(true);
    expect(one({ wash: 'w' }).hasAttribute('data-sk-clip')).toBe(true);
    const none = one({});
    expect(none.hasAttribute('data-sk-clip')).toBe(false);
    expect(none.querySelector('.sk-panel-band, .sk-panel-wash')).toBeNull();
  });

  it('is a head with only an aside, named by its label, for a link that has no heading', () => {
    const { container } = render(
      <Panel label="Next game" aside={<a href="/games">More</a>} data-testid="p">
        B
      </Panel>,
    );
    const section = screen.getByTestId('p');
    expect(section.getAttribute('aria-label')).toBe('Next game');
    expect(container.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull();
    expect(
      within(container.querySelector('.sk-panel-head') as HTMLElement).getByRole('link', {
        name: 'More',
      }),
    ).toBeTruthy();
  });
});
