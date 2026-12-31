/**
 * @file   src/react/Confirm.tsx
 * @brief  The confirmation in the page, not in a browser dialog: `ConfirmButton` and `useConfirm` (K263).
 *
 * Responsibility: `ConfirmButton` is a button with its label; pressed, the same place shows the question,
 *                 a confirm button (the danger look where the caller says so) and "Keep" (`keepLabel` gives the
 *                 button another word: "Cancel", "Keep playing"; K333). Confirm runs the
 *                 action through ./useAction (busy and the refusal as one sentence, like ./ActionButton);
 *                 a refusal leaves the question open under its message. Escape and "Keep" go back and
 *                 send nothing. Focus moves to the confirm button when the question opens and back to the
 *                 button when it closes. `typed` adds a field: the confirm button stays locked until
 *                 exactly that text is typed (deleting an account by its own name); then the focus goes
 *                 to the field, as a locked button cannot take it. `useConfirm` is the same question
 *                 for a change that is no button (a select, a checkbox, a role change): `ask(request)`
 *                 shows `element` where the caller puts it; the control stays at its old value (the
 *                 caller applies the new one in `action`, and only there) and the focus goes back to what
 *                 held it. On a phone (the kit's phone view) the buttons stand under the question.
 *                 Minimum space: the question line and two 44 px buttons.
 * Depends on:     react, ./ActionButton (the tone's class), ./Messages, ./useAction, ./dockSight
 * Source:         seasonal-entertainment client/src/components/ConfirmDelete.jsx, seasonal-bingo-royale
 *                 apps/web/src/admin/AdminTestRounds.tsx (`Confirmed`) and seasonal-mini-games
 *                 apps/admin/src/ConfirmDialog.tsx (the typed "ask", `useConfirm`) at origin/master: the
 *                 same question built three times, the last as a window over the page.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from 'react';

import { buttonClass } from './ActionButton.js';
import { useViewMarks } from './dockSight.js';
import { ActionMessage } from './Messages.js';
import { useAction } from './useAction.js';

export interface ConfirmRequest {
  // The question, one sentence: what happens when it is confirmed.
  readonly question: ReactNode;
  readonly confirmLabel: string;
  // The word of the button that goes back and sends nothing ("Cancel", "Keep playing"); "Keep" where none is given.
  readonly keepLabel?: string;
  readonly danger?: boolean;
  // The text to type before the confirm button unlocks.
  readonly typed?: string;
  readonly action: () => Promise<unknown>;
}

interface ConfirmationProps extends ConfirmRequest {
  // Called when the question closes; `done` says the action worked.
  readonly onClose: (done: boolean) => void;
}

// The typed text of a confirmation that is locked until it is typed.
function TypedField(p: {
  readonly typed: string;
  readonly text: string;
  readonly onText: (text: string) => void;
  readonly field: RefObject<HTMLInputElement | null>;
}): ReactElement {
  return (
    <label className="sk-field">
      <span>Type “{p.typed}” to confirm</span>
      <input
        ref={p.field}
        className="sk-input"
        value={p.text}
        autoComplete="off"
        onChange={(e) => {
          p.onText(e.target.value);
        }}
      />
    </label>
  );
}

// The confirm button and "Keep", and under them the refusal of an action that failed.
function ConfirmButtons(p: {
  readonly label: string;
  readonly keepLabel: string;
  readonly danger: boolean;
  readonly locked: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  readonly confirm: RefObject<HTMLButtonElement | null>;
  readonly onKeep: () => void;
}): ReactElement {
  const messageId = useId();
  return (
    <>
      <div className="sk-confirm-buttons">
        <button
          ref={p.confirm}
          type="submit"
          className={buttonClass(p.danger ? 'danger' : 'primary')}
          disabled={p.busy || p.locked}
          aria-busy={p.busy}
          aria-describedby={p.error === null ? undefined : messageId}
        >
          {p.label}
        </button>
        <button type="button" className="sk-btn" disabled={p.busy} onClick={p.onKeep}>
          {p.keepLabel}
        </button>
      </div>
      {p.error === null ? null : (
        <ActionMessage tone="error" id={messageId}>
          {p.error}
        </ActionMessage>
      )}
    </>
  );
}

function Confirmation(p: ConfirmationProps): ReactElement {
  useViewMarks();
  const { busy, error, run } = useAction();
  const [text, setText] = useState('');
  const questionId = useId();
  const confirm = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  // The field first where there is one (a locked button takes no focus), else the confirm button.
  useEffect(() => {
    (field.current ?? confirm.current)?.focus();
  }, []);
  const unlocked = p.typed === undefined || text === p.typed;
  const submit = (e: SyntheticEvent): void => {
    e.preventDefault();
    if (!unlocked) return;
    void run(p.action).then((worked) => {
      if (worked) p.onClose(true);
    });
  };
  const escape = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || busy) return;
    // Only this question closes, not a layer around it that closes on Escape too.
    e.stopPropagation();
    p.onClose(false);
  };
  return (
    <form
      className="sk-confirm"
      role="group"
      aria-labelledby={questionId}
      data-sk-block="confirm"
      onSubmit={submit}
      onKeyDown={escape}
    >
      <p id={questionId} className="sk-confirm-question">
        {p.question}
      </p>
      {p.typed === undefined ? null : (
        <TypedField typed={p.typed} text={text} onText={setText} field={field} />
      )}
      <ConfirmButtons
        label={p.confirmLabel}
        keepLabel={p.keepLabel ?? 'Keep'}
        danger={p.danger === true}
        locked={!unlocked}
        busy={busy}
        error={error}
        confirm={confirm}
        onKeep={() => {
          p.onClose(false);
        }}
      />
    </form>
  );
}

export interface ConfirmButtonProps extends ConfirmRequest {
  // The button's label, before the question opens.
  readonly label: ReactNode;
  // Runs once the action worked and the question has closed.
  readonly onDone?: () => void;
}

export function ConfirmButton(p: ConfirmButtonProps): ReactElement {
  const [asking, setAsking] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  // The button is gone while the question stands, so the focus returns after it is back.
  const returning = useRef(false);
  useEffect(() => {
    if (asking || !returning.current) return;
    returning.current = false;
    trigger.current?.focus();
  }, [asking]);
  if (!asking) {
    return (
      <button
        ref={trigger}
        type="button"
        className={buttonClass(p.danger === true ? 'danger' : 'plain')}
        data-sk-block="confirm"
        onClick={() => {
          setAsking(true);
        }}
      >
        {p.label}
      </button>
    );
  }
  return (
    <Confirmation
      {...p}
      onClose={(done) => {
        returning.current = true;
        setAsking(false);
        if (done) p.onDone?.();
      }}
    />
  );
}

export interface Confirm {
  // Where the caller puts the question; null while none is asked.
  readonly element: ReactElement | null;
  readonly ask: (request: ConfirmRequest) => void;
}

export function useConfirm(): Confirm {
  const [asked, setAsked] = useState<{
    readonly request: ConfirmRequest;
    readonly turn: number;
  } | null>(null);
  const from = useRef<Element | null>(null);
  const ask = useCallback((request: ConfirmRequest): void => {
    from.current = document.activeElement;
    setAsked((was) => ({ request, turn: (was?.turn ?? 0) + 1 }));
  }, []);
  const element =
    asked === null ? null : (
      <Confirmation
        // A new question starts afresh: nothing typed for the one before.
        key={asked.turn}
        {...asked.request}
        onClose={() => {
          setAsked(null);
          (from.current as HTMLElement | null)?.focus();
        }}
      />
    );
  return { element, ask };
}
