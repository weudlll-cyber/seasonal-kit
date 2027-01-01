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
import { type ReactElement, type ReactNode } from 'react';
import { type ConfirmInput } from './ConfirmParts.js';
export type { ConfirmInput } from './ConfirmParts.js';
export interface ConfirmRequest {
    readonly question: ReactNode;
    readonly confirmLabel: string;
    readonly keepLabel?: string;
    readonly danger?: boolean;
    readonly typed?: string;
    readonly input?: ConfirmInput;
    readonly after?: ConfirmRequest;
    readonly action: (input: string) => Promise<unknown>;
    readonly inline?: boolean | undefined;
    readonly 'data-testid'?: string | undefined;
    readonly className?: string | undefined;
    readonly title?: string | undefined;
}
export interface ConfirmButtonProps extends ConfirmRequest {
    readonly label: ReactNode;
    readonly onDone?: () => void;
}
export declare function ConfirmButton(p: ConfirmButtonProps): ReactElement;
export interface Confirm {
    readonly element: ReactElement | null;
    readonly ask: (request: ConfirmRequest) => void;
}
export declare function useConfirm(): Confirm;
