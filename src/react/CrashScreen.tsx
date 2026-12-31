/**
 * @file   src/react/CrashScreen.tsx
 * @brief  The screen a page shows when it broke and cannot go on: one message, one way out (K299).
 *
 * Responsibility: `CrashScreen` is the page's whole window with a heading ("Something went wrong"), one
 *                 sentence and one "Reload" button, in the kit's tokens (../../css/blocks.css,
 *                 `sk-crash`). It is an alert, centred, never under the 44 px of a button or the 14 px of the
 *                 text floor, and it holds still where the window is small: the message wraps, the
 *                 page scrolls. The sentence is the project's (`message`; one default), the reload is
 *                 the page's own reload (`onReload` replaces it, as a test needs), and `foot` is a slot
 *                 under the button for what only the project has (its build badge). `CrashBoundary` is
 *                 the error boundary that shows it: a React render that throws below it is replaced by
 *                 the screen, and `onError` hears the error (the project reports it where it keeps its
 *                 reports; the kit sends nothing anywhere). It does not catch what React's boundaries
 *                 cannot (event handlers, timers, promises): the project's own handler for those shows
 *                 `CrashScreen` itself.
 * Depends on:     react
 * Source:         seasonal-mini-games apps/web/src/shell/RootErrorBoundary.tsx and crashScreen.css at
 *                 origin/master (its O219 crash screen): the same markup and wording without its error
 *                 reporting, its build badge and its own colours.
 */
import { Component, type ErrorInfo, type ReactElement, type ReactNode } from 'react';

export interface CrashScreenProps {
  // The one sentence under the heading; the default says that reloading usually helps.
  readonly message?: ReactNode;
  // What "Reload" does; the page's own reload where it is not given.
  readonly onReload?: (() => void) | undefined;
  // What stands under the button (a build badge): the project's, never needed.
  readonly foot?: ReactNode;
}

const DEFAULT_MESSAGE = 'The page hit an error. Reloading usually fixes it.';

const reloadPage = (): void => {
  window.location.reload();
};

export function CrashScreen({
  message = DEFAULT_MESSAGE,
  onReload = reloadPage,
  foot,
}: CrashScreenProps): ReactElement {
  return (
    <div className="sk-crash" role="alert" data-sk-block="crash-screen" data-testid="crash-screen">
      <h1 className="sk-crash-title">Something went wrong</h1>
      <p className="sk-crash-message">{message}</p>
      <button type="button" className="sk-btn" onClick={onReload}>
        Reload
      </button>
      {foot === undefined ? null : <div className="sk-crash-foot">{foot}</div>}
    </div>
  );
}

export interface CrashBoundaryProps extends CrashScreenProps {
  readonly children: ReactNode;
  // Hears the error a render below threw, once, as React gives it.
  readonly onError?: (error: Error, info: ErrorInfo) => void;
}

export class CrashBoundary extends Component<CrashBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  override render(): ReactNode {
    const { children, message, onReload, foot } = this.props;
    return this.state.failed ? (
      <CrashScreen message={message} onReload={onReload} foot={foot} />
    ) : (
      children
    );
  }
}
