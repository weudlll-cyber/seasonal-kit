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
 *                 `input` adds a field the action needs (a reason, a password, a code: the confirm button stays locked
 *                 until it is long enough, `action` receives the text) and `after` asks a second question in the same
 *                 place once the first action worked (K341). The fields, the buttons and their state are ./ConfirmParts.
 * Depends on:     react, ./ActionButton (the tone's class), ./ConfirmParts, ./useAction, ./dockSight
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
  type SyntheticEvent,
} from 'react';

import { buttonClass } from './ActionButton.js';
import {
  ConfirmButtons,
  InputField,
  TypedField,
  useConfirmFields,
  type ConfirmInput,
} from './ConfirmParts.js';
import { useViewMarks } from './dockSight.js';
import { useAction } from './useAction.js';

export type { ConfirmInput } from './ConfirmParts.js';

export interface ConfirmRequest {
  // The question, one sentence: what happens when it is confirmed.
  readonly question: ReactNode;
  readonly confirmLabel: string;
  // The word of the button that goes back and sends nothing ("Cancel", "Keep playing"); "Keep" where none is given.
  readonly keepLabel?: string;
  readonly danger?: boolean;
  // The text to type before the confirm button unlocks.
  readonly typed?: string;
  // A field the action needs (a reason for the audit log, a password, a code, K341): the confirm button stays
  // locked until it has `minLength` characters (1 where none is given), and `action` receives what was typed
  // (trimmed, a password as typed).
  readonly input?: ConfirmInput;
  // A second question asked in the same place once this action worked, in place of closing (a step-up code after
  // the question; K341). Its own `input`, `danger` and `action` apply; the control closes after the last.
  readonly after?: ConfirmRequest;
  readonly action: (input: string) => Promise<unknown>;
  // The question on one line, for a bar (K355): the question takes the room the buttons leave and is cut with "…" where
  // it does not fit (its full text is the tooltip where it is a string); a refusal still takes a row under it. For the
  // plain question; with `typed` or `input` the form needs its rows and `inline` is not used.
  readonly inline?: boolean | undefined;
  // The game's own marks (K356): on the button before the question and on the question's form, a class after the kit's.
  readonly 'data-testid'?: string | undefined;
  readonly className?: string | undefined;
  readonly title?: string | undefined;
}

// The attributes of the game's own marks, for the button and for the form.
const marksOf = (
  p: Pick<ConfirmRequest, 'data-testid' | 'className' | 'title'>,
  base: string,
): { className: string; 'data-testid'?: string | undefined; title?: string | undefined } => ({
  className: [base, p.className].filter(Boolean).join(' '),
  'data-testid': p['data-testid'],
  title: p.title,
});

interface ConfirmationProps extends ConfirmRequest {
  // Called when the question closes; `done` says the action worked.
  readonly onClose: (done: boolean) => void;
}

function Confirmation(p: ConfirmationProps): ReactElement {
  useViewMarks();
  const { busy, error, run } = useAction();
  const f = useConfirmFields(p.typed, p.input);
  const questionId = useId();
  const submit = (e: SyntheticEvent): void => {
    e.preventDefault();
    if (!f.unlocked) return;
    void run(() => p.action(f.value)).then((worked) => {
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
      {...marksOf(p, p.inline === true ? 'sk-confirm sk-confirm--inline' : 'sk-confirm')}
      role="group"
      aria-labelledby={questionId}
      data-sk-block="confirm"
      onSubmit={submit}
      onKeyDown={escape}
    >
      <p
        id={questionId}
        className="sk-confirm-question"
        title={p.inline === true && typeof p.question === 'string' ? p.question : undefined}
      >
        {p.question}
      </p>
      {p.typed === undefined ? null : (
        <TypedField typed={p.typed} text={f.text} onText={f.setText} field={f.typedField} />
      )}
      {p.input === undefined ? null : (
        <InputField input={p.input} text={f.given} onText={f.setGiven} field={f.inputField} />
      )}
      <ConfirmButtons
        label={p.confirmLabel}
        keepLabel={p.keepLabel ?? 'Keep'}
        danger={p.danger === true}
        locked={!f.unlocked}
        busy={busy}
        error={error}
        confirm={f.confirm}
        onKeep={() => {
          p.onClose(false);
        }}
      />
    </form>
  );
}

// The question and, where its request has an `after`, the second one in the same place once the first worked (K341).
// Each step is its own `Confirmation` (nothing typed carries over); only the last step's success closes the whole.
function Question(p: ConfirmationProps): ReactElement {
  const [step, setStep] = useState<{ readonly request: ConfirmRequest; readonly turn: number }>({
    request: p,
    turn: 0,
  });
  const { after } = step.request;
  return (
    <Confirmation
      key={step.turn}
      {...step.request}
      // The game's marks and the one-line form belong to the place, so the second question keeps them.
      data-testid={p['data-testid']}
      className={p.className}
      title={p.title}
      inline={p.inline}
      onClose={(done) => {
        if (done && after !== undefined) setStep({ request: after, turn: step.turn + 1 });
        else p.onClose(done);
      }}
    />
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
        {...marksOf(p, buttonClass(p.danger === true ? 'danger' : 'plain'))}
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
    <Question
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
      <Question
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
