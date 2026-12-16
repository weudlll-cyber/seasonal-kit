// @vitest-environment jsdom
/**
 * @file   src/react/useResultBox.test.tsx
 * @brief  The result's first part follows the box it scrolls in (v0.52.1, K138).
 *
 * Responsibility: `--sk-result-box` on the first part is the scrolling ancestor's client height
 *                 less where the part starts in it and the box's bottom padding, at any depth and
 *                 with a landmark (`<main>`) between; none where nothing scrolls above it (the
 *                 page), where the box is as tall as the window or taller (and then never looked at
 *                 again), where no room is left, or without a ResizeObserver; it measures again
 *                 when the box changes size or a bar above the part changes; it goes with the part.
 *                 jsdom lays nothing out, so the boxes' numbers are data attributes here.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useResultBox } from './useResultBox.js';

const sizes: { fire: () => void } = { fire: () => undefined };
const WINDOW = 900;

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        sizes.fire = callback;
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
  const number = (el: Element, name: string): number => Number(el.getAttribute(name) ?? 0);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function high(
    this: HTMLElement,
  ) {
    return this === document.documentElement ? WINDOW : number(this, 'data-height');
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect(
    this: Element,
  ) {
    const top = number(this, 'data-top');
    const height = number(this, 'data-tall');
    return { top, height, bottom: top + height } as DOMRect;
  });
  // The box scrolls where the data says so; the padding below it is data too.
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    (el: Element) =>
      ({
        overflowY: el.hasAttribute('data-scrolls') ? 'auto' : 'visible',
        paddingBottom: `${String(number(el, 'data-padding'))}px`,
        marginBottom: `${String(number(el, 'data-margin'))}px`,
        borderBottomWidth: `${String(number(el, 'data-border'))}px`,
        position: el.getAttribute('data-position') ?? 'static',
        getPropertyValue: () => '22px',
      }) as unknown as CSSStyleDeclaration,
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Part(p: { readonly children?: ReactNode }): ReactElement {
  const ref = useResultBox();
  return (
    <div ref={ref} data-testid="part" data-top="40">
      {p.children}
    </div>
  );
}

const part = (): HTMLElement =>
  document.querySelector<HTMLElement>('[data-testid="part"]') ?? document.body;
const value = (): string => part().style.getPropertyValue('--sk-result-box');

describe('useResultBox', () => {
  it('is the scrolling box’s height less where the part starts and its bottom padding', () => {
    render(
      <section data-scrolls="" data-height="600" data-top="10" data-padding="16">
        <Part />
      </section>,
    );
    // 600 - (40 - 10) - 16
    expect(value()).toBe('554px');
  });

  it('finds the box through a landmark of the game’s own, at any depth', () => {
    render(
      <div data-scrolls="" data-height="500" data-top="0">
        <main>
          <div>
            <Part />
          </div>
        </main>
      </div>,
    );
    expect(value()).toBe('460px');
  });

  it('counts the scroll already made, so it does not change while the box scrolls', () => {
    render(
      <div data-scrolls="" data-height="500" data-top="0">
        <Part />
      </div>,
    );
    expect(value()).toBe('460px');
    // Scrolled by 100: the part's top is 100 higher, the box's is not.
    vi.spyOn(HTMLElement.prototype, 'scrollTop', 'get').mockReturnValue(100);
    part().setAttribute('data-top', '-60');
    sizes.fire();
    expect(value()).toBe('460px');
  });

  it('has none in the page, where nothing above it scrolls', () => {
    render(
      <main data-height="500">
        <Part />
      </main>,
    );
    expect(value()).toBe('');
  });
});

describe('useResultBox, where it gives no measure and when it looks again', () => {
  it('has none for a box as tall as the window, and does not look at it again', () => {
    render(
      <div data-scrolls="" data-height={String(WINDOW)} data-top="0">
        <Part />
      </div>,
    );
    expect(value()).toBe('');
    // The box shrinks later: it was as tall as the window once, so the CSS keeps its fallback.
    document.querySelector('[data-scrolls]')?.setAttribute('data-height', '300');
    sizes.fire();
    expect(value()).toBe('');
  });

  it('has none when no room is left in the box', () => {
    render(
      <div data-scrolls="" data-height="30" data-top="0">
        <Part />
      </div>,
    );
    expect(value()).toBe('');
  });

  it('measures again when the box changes size or a bar above the part does', () => {
    render(
      <div data-scrolls="" data-height="500" data-top="0">
        <Part />
      </div>,
    );
    expect(value()).toBe('460px');
    document.querySelector('[data-scrolls]')?.setAttribute('data-height', '400');
    sizes.fire();
    expect(value()).toBe('360px');
    part().setAttribute('data-top', '90');
    sizes.fire();
    expect(value()).toBe('310px');
  });
});

describe('useResultBox, when the box or the part goes', () => {
  it('takes the property away when the box stops scrolling, and with the part', () => {
    const view = render(
      <div data-scrolls="" data-height="500" data-top="0">
        <Part />
      </div>,
    );
    const first = part();
    document.querySelector('[data-scrolls]')?.removeAttribute('data-scrolls');
    sizes.fire();
    expect(value()).toBe('');
    document.querySelector('[data-height]')?.setAttribute('data-scrolls', '');
    sizes.fire();
    expect(value()).toBe('460px');
    view.unmount();
    expect(first.style.getPropertyValue('--sk-result-box')).toBe('');
  });

  it('does nothing without a ResizeObserver', () => {
    vi.unstubAllGlobals();
    vi.stubGlobal('ResizeObserver', undefined);
    render(
      <div data-scrolls="" data-height="500" data-top="0">
        <Part />
      </div>,
    );
    expect(value()).toBe('');
  });
});

describe('useResultBox, the part’s least height (K186)', () => {
  const least = (): string => part().style.getPropertyValue('--sk-first-min');

  it('is the head and the two floors, in the page too, and follows the head', () => {
    const view = render(
      <main data-height="500">
        <Part>
          <div className="sk-result-head" data-tall="50" />
          <div className="sk-result-reveal" />
        </Part>
      </main>,
    );
    // 50 + 22 + 22 (the stub gives every property 22 px); gaps and frame read as 0 here
    expect(least()).toBe('94px');
    expect(value()).toBe('');
    document.querySelector('.sk-result-head')?.setAttribute('data-tall', '70');
    sizes.fire();
    expect(least()).toBe('114px');
    const first = part();
    view.unmount();
    expect(first.style.getPropertyValue('--sk-first-min')).toBe('');
  });

  it('is not set for a part without a head and a reveal', () => {
    render(
      <main data-height="500">
        <Part />
      </main>,
    );
    expect(least()).toBe('');
  });
});

describe('useResultBox, what else is in the box (v0.64.0)', () => {
  it('takes off what the part’s wrappers add under it', () => {
    render(
      <div data-scrolls="" data-height="500" data-top="0">
        <main data-padding="8" data-border="1">
          <Part />
        </main>
      </div>,
    );
    // 500 - 40 - (8 + 1)
    expect(value()).toBe('451px');
  });

  it('leaves room for "More below" where something follows the part, shown or not', () => {
    render(
      <div className="sk-scroll-box" data-scrolls="" data-height="500" data-top="0">
        <Part />
        <p data-top="600" data-tall="30">
          more
        </p>
      </div>,
    );
    expect(value()).toBe('438px');
    // The strip comes: the box's inside is 22 px lower, the answer is the same.
    const box = document.querySelector<HTMLElement>('.sk-scroll-box');
    box?.setAttribute('data-height', '478');
    if (box !== null) box.dataset['skScrolls'] = 'true';
    sizes.fire();
    expect(value()).toBe('438px');
  });

  it.each([
    ['lies over the box', { 'data-position': 'absolute', 'data-top': '600', 'data-tall': '30' }],
    ['stands beside the part', { 'data-top': '40', 'data-tall': '30' }],
    ['takes no height', { 'data-top': '600' }],
  ])('leaves no room for a strip for what %s', (_, attributes) => {
    render(
      <div className="sk-scroll-box" data-scrolls="" data-height="500" data-top="0">
        <Part />
        <p {...attributes}>aside</p>
      </div>,
    );
    part().setAttribute('data-tall', '100');
    sizes.fire();
    expect(value()).toBe('460px');
  });
});
