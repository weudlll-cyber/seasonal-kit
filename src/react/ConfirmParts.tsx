/**
 * @file   src/react/ConfirmParts.tsx
 * @brief  The parts of one confirmation question: its two fields, its buttons and the state of its fields (K263, K341).
 *
 * Responsibility: `TypedField` (the text to type before the confirm button unlocks), `InputField` (the field the
 *                 action needs: a reason, a password, a code), `ConfirmButtons` (the confirm button, the going-back
 *                 button and the refusal under them) and `useConfirmFields`, which holds what was typed and says
 *                 whether the confirm button is unlocked and what the action receives. The question itself, its
 *                 focus and its steps are ./Confirm.
 * Depends on:     react, ./ActionButton (the tone's class), ./Messages
 * Used by:        ./Confirm
 * Source:         split from ./Confirm (K341) when the field and the second step made it longer than a file should be.
 */
import { useEffect, useId, useRef, useState, type ReactElement, type RefObject } from 'react';

import { buttonClass } from './ActionButton.js';
import { ActionMessage } from './Messages.js';

export interface ConfirmInput {
  readonly label: string;
  readonly type?: 'text' | 'password';
  readonly minLength?: number;
  readonly maxLength?: number;
}

// The typed text of a confirmation that is locked until it is typed.
export function TypedField(p: {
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

// The field of `input`: a labelled input, text or password.
export function InputField(p: {
  readonly input: ConfirmInput;
  readonly text: string;
  readonly onText: (text: string) => void;
  readonly field: RefObject<HTMLInputElement | null>;
}): ReactElement {
  return (
    <label className="sk-field">
      <span>{p.input.label}</span>
      <input
        ref={p.field}
        className="sk-input"
        type={p.input.type ?? 'text'}
        value={p.text}
        maxLength={p.input.maxLength}
        autoComplete={p.input.type === 'password' ? 'current-password' : 'off'}
        onChange={(e) => {
          p.onText(e.target.value);
        }}
      />
    </label>
  );
}

// The confirm button and the going-back button, and under them the refusal of an action that failed.
export function ConfirmButtons(p: {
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

export interface ConfirmFields {
  readonly text: string;
  readonly setText: (text: string) => void;
  readonly given: string;
  readonly setGiven: (text: string) => void;
  // What the action receives: the field's text, trimmed (a password as typed).
  readonly value: string;
  readonly unlocked: boolean;
  readonly confirm: RefObject<HTMLButtonElement | null>;
  readonly typedField: RefObject<HTMLInputElement | null>;
  readonly inputField: RefObject<HTMLInputElement | null>;
}

// What was typed in a question's two fields, whether the confirm button is unlocked, and the focus: the field first
// where there is one (a locked button takes no focus), else the confirm button.
export function useConfirmFields(
  typed: string | undefined,
  input: ConfirmInput | undefined,
): ConfirmFields {
  const [text, setText] = useState('');
  const [given, setGiven] = useState('');
  const confirm = useRef<HTMLButtonElement>(null);
  const typedField = useRef<HTMLInputElement>(null);
  const inputField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    (typedField.current ?? inputField.current ?? confirm.current)?.focus();
  }, []);
  const value = input?.type === 'password' ? given : given.trim();
  const unlocked =
    (typed === undefined || text === typed) &&
    (input === undefined || value.length >= (input.minLength ?? 1));
  return { text, setText, given, setGiven, value, unlocked, confirm, typedField, inputField };
}
