// @vitest-environment jsdom
/**
 * @file   src/react/Panel.test.tsx
 * @brief  The panel block (K274): its heading, its body, its foot and its looks.
 *
 * Responsibility: the title is the heading at exactly the level given (the kit picks none); a foot and an aside
 *                 render only when given, in the foot and the head; the body is a named Tab stop only while it
 *                 scrolls and none otherwise; a body of text is no `sk-scroll-box` (no foot shadow, K271) and a body
 *                 that is a list is one, with its least rows watched (`watchLeastRows`); `look` and `tone` set the
 *                 attributes and the surface classes; the panel adds no text of its own and no landmark, and
 *                 a `LoadState` in the body shows its one state with no card of its own; a hidden title is read out
 *                 and not shown. Heights are stated by the test; jsdom lays nothing out.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K274).
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as leastRows from '../leastRows.js';
import { LoadState } from './LoadState.js';
import { Panel } from './Panel.js';

vi.mock('../leastRows.js', async (original) => ({
  ...(await original<typeof leastRows>()),
  watchLeastRows: vi.fn(() => () => undefined),
}));

// The body is 100 px high and its content `content` px; the one rule jsdom needs from css/panel.css, since it
// loads no stylesheet, is that the body's `overflow-y` lets it scroll.
function stubBox(content: number): void {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  document.head.insertAdjacentHTML(
    'beforeend',
    '<style id="rule">.sk-panel-body { overflow-y: auto; }</style>',
  );
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100);
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(content);
}

beforeEach(() => {
  vi.mocked(leastRows.watchLeastRows).mockClear();
});

afterEach(() => {
  cleanup();
  document.getElementById('rule')?.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Panel heading', () => {
  it.each([2, 3, 4, 5, 6] as const)(
    'is an h%i when the level is %i, and no other level',
    (level) => {
      render(
        <Panel title="Standings" level={level}>
          Text
        </Panel>,
      );
      const heading = screen.getByRole('heading', { name: 'Standings' });
      expect(heading.tagName).toBe(`H${String(level)}`);
      expect(screen.getAllByRole('heading')).toHaveLength(1);
    },
  );

  it('reads a hidden title out and does not show it', () => {
    render(
      <Panel title="Players" level={3} titleHidden>
        Text
      </Panel>,
    );
    expect(screen.getByRole('heading', { name: 'Players' }).className).toContain(
      'sk-visually-hidden',
    );
  });

  it('puts the aside in the head, and renders none when there is none', () => {
    const { rerender, container } = render(
      <Panel title="Players" level={3} aside={<span>12</span>}>
        Text
      </Panel>,
    );
    expect(container.querySelector('.sk-panel-head .sk-panel-aside')?.textContent).toBe('12');
    rerender(
      <Panel title="Players" level={3}>
        Text
      </Panel>,
    );
    expect(container.querySelector('.sk-panel-aside')).toBeNull();
  });
});

describe('Panel foot and surface', () => {
  it('renders a footer only when a foot is given, and it holds what was given', () => {
    const { rerender, container } = render(
      <Panel title="Room" level={2}>
        Text
      </Panel>,
    );
    expect(container.querySelector('footer')).toBeNull();
    rerender(
      <Panel title="Room" level={2} foot={<button type="button">Start</button>}>
        Text
      </Panel>,
    );
    expect(container.querySelector('footer.sk-panel-foot button')?.textContent).toBe('Start');
  });

  it('is the card by default and sets the inset and the plain look on the surface classes', () => {
    const { rerender } = render(
      <Panel title="Room" level={2}>
        Text
      </Panel>,
    );
    const root = (): HTMLElement =>
      document.querySelector('[data-sk-block="panel"]') as HTMLElement;
    expect(root().dataset['skLook']).toBe('card');
    expect(root().className).toBe('sk-panel sk-panel-block');
    rerender(
      <Panel title="Room" level={2} look="inset">
        Text
      </Panel>,
    );
    expect(root().className).toBe('sk-panel sk-panel-block sk-panel--inset');
    rerender(
      <Panel title="Room" level={2} look="plain">
        Text
      </Panel>,
    );
    expect(root().className).toBe('sk-panel sk-panel-block sk-panel--bare');
    expect(root().dataset['skLook']).toBe('plain');
  });

  it('marks a season as its tone, and none when none is given', () => {
    const { rerender } = render(
      <Panel title="Room" level={2} tone="winter">
        Text
      </Panel>,
    );
    const root = (): HTMLElement =>
      document.querySelector('[data-sk-block="panel"]') as HTMLElement;
    expect(root().dataset['skTone']).toBe('winter');
    rerender(
      <Panel title="Room" level={2}>
        Text
      </Panel>,
    );
    expect(root().hasAttribute('data-sk-tone')).toBe(false);
  });
});

describe('Panel as a whole', () => {
  it('adds no landmark and no text of its own', () => {
    const { container } = render(
      <Panel title="Room" level={2}>
        Text
      </Panel>,
    );
    expect(screen.queryByRole('region')).toBeNull();
    expect(container.textContent).toBe('RoomText');
  });
});

describe('Panel body', () => {
  it('is a Tab stop and a region named by the title while it scrolls', async () => {
    stubBox(400);
    render(
      <Panel title="Recent events" level={3}>
        Long text
      </Panel>,
    );
    const region = await screen.findByRole('region', { name: 'Recent events' });
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(region.className).toBe('sk-panel-body');
  });

  it('is neither where its content fits', () => {
    stubBox(100);
    const { container } = render(
      <Panel title="Recent events" level={3}>
        Short
      </Panel>,
    );
    const body = container.querySelector('.sk-panel-body') as HTMLElement;
    expect(body.hasAttribute('tabindex')).toBe(false);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('is no scroll box for running text, so no foot shadow lies over it', () => {
    const { container } = render(
      <Panel title="Help" level={3}>
        Text
      </Panel>,
    );
    expect(container.querySelector('.sk-scroll-box')).toBeNull();
    expect(leastRows.watchLeastRows).not.toHaveBeenCalled();
  });

  it('is a scroll box with its least rows watched when it is a list', () => {
    const { container } = render(
      <Panel title="Players" level={3} leastRows={3}>
        <ol>
          <li>Ada</li>
        </ol>
      </Panel>,
    );
    const body = container.querySelector('.sk-panel-body') as HTMLElement;
    expect(body.className).toBe('sk-scroll-box sk-panel-body');
    expect(leastRows.watchLeastRows).toHaveBeenCalledWith(body, 3);
  });

  it('holds a load state as it is, in no card of its own', () => {
    const { container } = render(
      <Panel title="Players" level={3} leastRows={3}>
        <LoadState status="empty">Nobody has joined yet.</LoadState>
      </Panel>,
    );
    expect(screen.getByText('Nobody has joined yet.').closest('.sk-panel-body')).not.toBeNull();
    expect(container.querySelectorAll('.sk-panel')).toHaveLength(1);
  });
});
