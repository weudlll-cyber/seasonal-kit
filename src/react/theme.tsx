/**
 * @file   src/react/theme.tsx
 * @brief  React over the kit's theme logic: the page's theme with its toggle, the theme shown,
 *         and the light/dark toggle button.
 *
 * Responsibility: `useTheme` shows the theme <html data-theme> has (the early script's resolution; where there is
 *                 none it sets it before the first paint, never during a render, so it renders on a server
 *                 since v0.10.1), follows the system setting while nothing is stored, and stores a click's
 *                 choice. Its state is the page's, not the instance's (since v0.67.2, K228): any number of
 *                 toggles on a page show the same theme. `useShownTheme` follows <html data-theme> for parts that must match the
 *                 page (the website's chat frame). `ThemeToggle` is the round glass button with a
 *                 stroke icon, a moon in light mode and a sun in dark mode, in currentColor. Its
 *                 accessible name says what a click does ("Switch to dark theme"); the icon is
 *                 aria-hidden. Its look is ../../css/shell.css `sk-theme-toggle`; where it sits in
 *                 the bar stays the game's.
 * Source:         seasonal-mini-games apps/web/src/shell/theme.ts and ThemeToggle.tsx at 866df03;
 *                 seasonal-bingo-royale apps/web/src/shell/ThemeToggle.tsx at a43209a is the same
 *                 component. Built on ../theme (reused: resolveTheme, storeTheme, applyTheme,
 *                 onSystemThemeChange, shownTheme, onShownThemeChange).
 * Spec:           Seasonal Entertainment docs/DESIGN.md "Theme logic", "Icons"
 */
import { useLayoutEffect, useSyncExternalStore, type ReactElement } from 'react';

import {
  applyTheme,
  onShownThemeChange,
  onSystemThemeChange,
  resolveTheme,
  shownTheme,
  storeTheme,
  type Theme,
} from '../theme.js';

// The theme a render shows before the page's own is known: on a server, and in the client's
// first render, so the two match (hydration).
const UNRESOLVED_SHOWS: Theme = 'light';

// One state per page (v0.67.2, K228): the theme is what <html data-theme> says, which every instance reads
// and every instance writes, so two toggles on a page (the website's sidebar and its bar) never differ, and a
// change of the system setting, which each instance follows while nothing is stored, reaches them all.
// Before that each instance kept its own copy and the copies drifted apart.
const listeners = new Set<() => void>();

// The one write: <html data-theme>, and the page's instances told at once (the attribute's own observer
// tells them a microtask later, and tells of a change somebody else made).
function show(theme: Theme): void {
  applyTheme(theme);
  for (const listener of listeners) listener();
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  const stopShown = onShownThemeChange(notify);
  const stopSystem = onSystemThemeChange(show);
  return () => {
    listeners.delete(notify);
    stopShown();
    stopSystem();
  };
}

// On a server nothing is shown yet: 'auto', which renders as the placeholder.
const onServer = (): Theme | 'auto' => 'auto';

export function useTheme(): { readonly theme: Theme; readonly toggle: () => void } {
  const shown = useSyncExternalStore(subscribe, shownTheme, onServer);
  // Rendering never reads `window` or storage, so the toggle and the header render on a server (since
  // v0.10.1, audit 2026-11-22 "Noted"). Where the early script has not set the page's theme, the layout effect
  // does, before the browser paints, so the client never shows the placeholder.
  useLayoutEffect(() => {
    if (shownTheme() === 'auto') show(resolveTheme());
  }, []);
  const theme = shown === 'auto' ? UNRESOLVED_SHOWS : shown;
  const toggle = (): void => {
    const next: Theme = shownTheme() === 'dark' ? 'light' : 'dark';
    storeTheme(next);
    show(next);
  };
  return { theme, toggle };
}

export function useShownTheme(): Theme | 'auto' {
  return useSyncExternalStore(onShownThemeChange, shownTheme);
}

const SUN =
  'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';
const MOON = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z';

export function ThemeToggle(): ReactElement {
  const { theme, toggle } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="sk-theme-toggle"
      data-testid="theme-toggle"
      data-sk-theme-now={theme}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={toggle}
    >
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {theme === 'dark' ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d={SUN} />
          </>
        ) : (
          <path d={MOON} />
        )}
      </svg>
    </button>
  );
}
