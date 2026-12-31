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
import { type ReactElement, type RefObject } from 'react';
export interface ConfirmInput {
    readonly label: string;
    readonly type?: 'text' | 'password';
    readonly minLength?: number;
    readonly maxLength?: number;
}
export declare function TypedField(p: {
    readonly typed: string;
    readonly text: string;
    readonly onText: (text: string) => void;
    readonly field: RefObject<HTMLInputElement | null>;
}): ReactElement;
export declare function InputField(p: {
    readonly input: ConfirmInput;
    readonly text: string;
    readonly onText: (text: string) => void;
    readonly field: RefObject<HTMLInputElement | null>;
}): ReactElement;
export declare function ConfirmButtons(p: {
    readonly label: string;
    readonly keepLabel: string;
    readonly danger: boolean;
    readonly locked: boolean;
    readonly busy: boolean;
    readonly error: string | null;
    readonly confirm: RefObject<HTMLButtonElement | null>;
    readonly onKeep: () => void;
}): ReactElement;
export interface ConfirmFields {
    readonly text: string;
    readonly setText: (text: string) => void;
    readonly given: string;
    readonly setGiven: (text: string) => void;
    readonly value: string;
    readonly unlocked: boolean;
    readonly confirm: RefObject<HTMLButtonElement | null>;
    readonly typedField: RefObject<HTMLInputElement | null>;
    readonly inputField: RefObject<HTMLInputElement | null>;
}
export declare function useConfirmFields(typed: string | undefined, input: ConfirmInput | undefined): ConfirmFields;
