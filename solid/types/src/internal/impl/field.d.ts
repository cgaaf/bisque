// Generated from src: change that.

import { type Accessor } from "solid-js";
export type ValidityFlags = {
    badInput: boolean;
    customError: boolean;
    patternMismatch: boolean;
    rangeOverflow: boolean;
    rangeUnderflow: boolean;
    stepMismatch: boolean;
    tooLong: boolean;
    tooShort: boolean;
    typeMismatch: boolean;
    valueMissing: boolean;
    /** `null` until the field has been validated, and while it is disabled. */
    valid: boolean | null;
};
/** A field's validity as of its last validation: the flags, its error messages, and the value validated. */
export type FieldValidity = {
    state: ValidityFlags;
    errors: string[];
    /** The first of `errors`, or `""`. */
    error: string;
    value: unknown;
};
/** What a `validate` function may return: one or more messages for an invalid value, nothing for a valid one. */
export type ValidateResult = string | string[] | null | undefined | void;
export type Validate = (value: unknown, formValues: FormValues) => ValidateResult;
export type FormValues = Record<string, unknown>;
/** Errors keyed by field name, typically from a server. */
export type FormErrors = Record<string, string | string[] | undefined>;
/** A native control whose constraint validation (`required`, `pattern`, `type`…) a field reads. */
export type NativeControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
export type FieldValidationOptions = {
    name: string | undefined;
    /** The native control whose constraint validation counts. */
    input: NativeControl | undefined;
    /** What a submit focuses while the field is invalid. */
    control: HTMLElement | undefined;
    validate: Validate | undefined;
    /** The field's current value, for the form's values. */
    value: unknown;
    disabled: boolean;
    /** Invalid from outside: the `invalid` prop, or an error the form holds for this field's name. */
    invalid: boolean;
};
type FieldEntry = {
    name: () => string | undefined;
    value: () => unknown;
    control: () => HTMLElement | undefined;
    enabled: () => boolean;
    /** Validates now, as a submit does, and answers whether the field is valid. */
    validate: () => boolean;
    /** Whether the field is valid as last validated, external errors included. */
    valid: () => boolean;
};
/** The fields of one form. A plain object: it is read and written only while handling events. */
export type FormRegistry = {
    fields: Set<FieldEntry>;
};
export declare const UNVALIDATED: FieldValidity;
export declare function createFormRegistry(): FormRegistry;
/** The current value of every enabled, named field of a form. */
export declare function formValues(registry: FormRegistry | undefined): FormValues;
/**
 * Focuses a field's control. A control that can't take focus itself (a radio group, a checkbox group) passes it to
 * its checked radio or current item, else its first tabbable element. An input's text is selected.
 */
export declare function focusControl(control: HTMLElement | undefined): void;
/**
 * What a form does on submit: validates every enabled field, focuses the first invalid one in document order, and
 * answers whether the form may submit, with its values.
 */
export declare function submitForm(registry: FormRegistry | undefined): {
    valid: boolean;
    values: FormValues;
};
/**
 * Focuses the first field that `errors` (a form's new errors, from a server) holds an entry for, or that is invalid
 * as last validated. `errors` is passed in rather than read through the fields: in the effect that sees it change,
 * what the fields derive from it isn't updated yet.
 */
export declare function focusFirstInvalid(registry: FormRegistry | undefined, errors: FormErrors | undefined): void;
/** What a form's last submit came back with: `id` numbers the submits, so a field can tell one answer from the next. */
export type FormAnswer = {
    id: number;
    errors: FormErrors;
    values: FormValues;
};
export type FormSubmission = {
    pending: boolean;
    answer: FormAnswer;
};
type SubmitHandler = (values: FormValues) => FormErrors | void | Promise<FormErrors | void>;
/**
 * Sends a form's values to its handler and holds what happens: `pending` while the handler is out, then the
 * errors it resolved to, with the values they are about.
 *
 * This is plain signals and a promise, not a ReactiveScript action, on purpose. An action is one change, held
 * until it ends, and a submit validates every field inside it: the fields would join the change, and typing in
 * one while the request was out would not register until the server answered. The handler is started in a
 * microtask for the same reason: an action started inside a handler's run takes that run's writes with it. The
 * handler itself may well be an action that awaits; its hold is then its own.
 *
 * `send` does nothing while a request is out. `onDone` runs once the answer is on screen, `onError` if the
 * handler threw or its promise rejected.
 */
export declare function createSubmission(): [
    Accessor<FormSubmission>,
    (handler: SubmitHandler, values: FormValues, id: number, onDone: () => void, onError: (error: unknown) => void) => void
];
/** Hands a failure nobody handled to the page, as an uncaught error is: the console, `window.onerror`, monitoring. */
export declare function reportFailure(error: unknown): void;
/**
 * The messages `errors` holds for `name`, as a list. The same list each time for the same `errors` object (and one
 * shared empty list): an equation built from it then stays unchanged while those errors do, rather than handing a
 * new, equal list to everything that reads it on every change of the form (`UNSTABLE_MEMO_OUTPUT`).
 */
export declare function formErrorsFor(errors: FormErrors | undefined, name: string | undefined): string[];
/** `errors` without the entries for the names in `cleared`. */
export declare function withoutErrors(errors: FormErrors | undefined, cleared: string[]): FormErrors;
/**
 * A form's `errors` prop as its fields show it: without the entries whose field has changed since (`clear`), until
 * the errors themselves change. Derived, not reset by an effect when `errors` changes: an effect's reset would land
 * a flush after the new errors, and every field reading both would show the new errors with the old clearings first
 * (`EFFECT_RELAY_TEAR`). The errors are compared by content, as an object source is changed in place.
 */
export declare function createFormErrors(errors: Accessor<FormErrors | undefined>): [Accessor<FormErrors>, (name: string) => void];
/** Whether two values are the same, comparing arrays (a checkbox group's value) element by element. */
export declare function sameValue(a: unknown, b: unknown): boolean;
/** Whether a field's value counts as filled in: not empty, not `false`, not an empty list. */
export declare function isFilled(value: unknown): boolean;
/**
 * A field's validation. Returns the field's validity (`UNVALIDATED` until first validated) and `run`, which
 * validates `value` now:
 * - `"commit"` checks the native constraints of `options.input`, then, if they pass, `options.validate`. A missing
 *   value (`required`) counts only once the field was changed (`markDirty`) or a submit validated it, so a field
 *   isn't marked invalid before the user has done anything.
 * - `"revalidate"` retires the field's error, whatever it was, unless the input is still missing its value; it
 *   doesn't look for new errors, which wait for the next commit. It is what a change does when the field doesn't
 *   validate on change.
 * - `"reset"` returns the field to unvalidated, as it was before the user did anything: what a form reset does.
 *
 * While `form` is a registry, the field is in it, so a submit validates it. The input's `invalid` event (the
 * browser checked it: a native submit, `reportValidity()`) commits, so a field in a plain `<form>` shows its error
 * while the browser blocks the submit. With no registry, Enter in the input also commits first, so a `validate`
 * message is installed on the input before the browser's implicit submission checks it.
 */
export declare function createFieldValidation(form: Accessor<FormRegistry | undefined>, options: Accessor<FieldValidationOptions>): [
    Accessor<FieldValidity>,
    (value: unknown, how: "commit" | "revalidate" | "reset", markDirty: boolean) => void
];
/**
 * Submits the form of `control` if `event` is its shortcut: Enter without Shift, or Command or Control with Enter. It
 * does what Enter in a text input does: press the form's first submit button, which does nothing if that is disabled.
 */
export declare function submitByKey(event: KeyboardEvent, shortcut: "enter" | "mod+enter" | undefined, control: HTMLTextAreaElement | undefined): void;
/** Whether a part was given no children: a fixture's component passes `[]` when it has none. */
export declare function isEmptyView(view: unknown): boolean;
/**
 * Calls `onReset` once the form `element` belongs to has been reset, and not for a reset that was cancelled. The
 * `reset` event fires before the browser puts the controls back to their defaults (`defaultChecked`, the `value`
 * attribute), and a microtask queued from it still runs first, so this waits for a task: by then the browser's
 * reset is done, and the component makes its state agree with it (uncontrolled) or writes its value back over it
 * (controlled). One listener per owner of a value: a radio group or a checkbox group listens, its inputs don't, so
 * a reset is reported once.
 */
export declare function createFormReset(element: Accessor<Element | undefined>, onReset: () => void): void;
/**
 * Writes a controlled text input's value back after a form reset put its default there. Solid writes `value` only
 * when the bound value changes, and the owner's value didn't.
 */
export declare function setInputValue(input: HTMLInputElement | HTMLTextAreaElement | undefined, value: string): void;
export {};
