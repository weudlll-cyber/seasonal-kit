// @vitest-environment jsdom
/**
 * @file   src/react/CrashScreen.test.tsx
 * @brief  The crash screen and its error boundary (K299).
 *
 * Responsibility: the screen has an alert with the heading, the one sentence (the default, or the project's) and
 *                 one Reload button that calls `onReload`, or the page's reload; the foot only where it is given. The boundary
 *                 shows its children until a render below it throws, then the screen, and `onError` hears that
 *                 error once; without `onError` it still shows the screen.
 * Depends on:     vitest, jsdom, @testing-library/react
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CrashBoundary, CrashScreen } from './CrashScreen.js';

afterEach(cleanup);

function Broken(): never {
  throw new Error('a render that failed');
}

describe('the crash screen', () => {
  it('is one alert: the heading, the default sentence and one Reload button', () => {
    render(<CrashScreen />);
    const alert = screen.getByRole('alert');
    expect(alert.querySelector('h1')?.textContent).toBe('Something went wrong');
    expect(alert.textContent).toContain('Reloading usually fixes it.');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(alert.getAttribute('data-sk-block')).toBe('crash-screen');
  });

  it('says the project’s sentence and shows its foot under the button', () => {
    render(<CrashScreen message="The board could not be drawn." foot={<span>build 1.2.3</span>} />);
    expect(screen.getByText('The board could not be drawn.')).toBeTruthy();
    expect(screen.getByText('build 1.2.3').parentElement?.className).toBe('sk-crash-foot');
    expect(screen.queryByText(/Reloading usually/)).toBeNull();
  });

  it('has no foot box where none is given', () => {
    const { container } = render(<CrashScreen />);
    expect(container.querySelector('.sk-crash-foot')).toBeNull();
  });

  it('calls onReload from its button', () => {
    const onReload = vi.fn();
    render(<CrashScreen onReload={onReload} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onReload).toHaveBeenCalledOnce();
  });

  it('reloads the page itself where no onReload is given', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    render(<CrashScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});

describe('the crash boundary', () => {
  // React logs what a boundary catches; the test keeps its output clean.
  const quiet = (): void => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  };
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows its children while nothing throws', () => {
    render(
      <CrashBoundary>
        <p>the page</p>
      </CrashBoundary>,
    );
    expect(screen.getByText('the page')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('replaces a page that throws with the screen and tells onError, once', () => {
    quiet();
    const onError = vi.fn();
    render(
      <CrashBoundary onError={onError} message="Sorry." foot="build 7">
        <Broken />
      </CrashBoundary>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Sorry.');
    expect(screen.getByText('build 7')).toBeTruthy();
    expect(onError).toHaveBeenCalledOnce();
    expect((onError.mock.calls[0]?.[0] as Error).message).toBe('a render that failed');
  });

  it('shows the screen without an onError too', () => {
    quiet();
    render(
      <CrashBoundary>
        <Broken />
      </CrashBoundary>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});
