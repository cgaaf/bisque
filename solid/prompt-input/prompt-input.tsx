// Generated from src/prompt-input/prompt-input.rx: change that.

// What a person writes to an assistant. It is a <form> with a <textarea> that grows with its text (`field-sizing: content`),
// and one button, which sends and then stops the reply. The browser submits, and the library adds the keys, the state
// of the one button, and what happens to the text: it leaves the field when it is sent and comes back if that fails.
import {
  action,
  createContext,
  createMemo,
  createSignal,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept, createRef } from "../../src/internal/impl/props.ts";
import { focusElement } from "../internal/dom.ts";
import { createFormReset, reportFailure } from "../../src/internal/impl/field.ts";
import { createFields } from "../../src/internal/impl/shared.ts";
import { createSending, createTouchScreen } from "../../src/internal/impl/prompt-input.ts";
import { Textarea, type TextareaComponentProps } from "../textarea/textarea.tsx";
import { type ButtonProps, type FormProps, type PartProps } from "../types.tsx";

export type PromptInputContext = {
  value: string;
  setValue: (value: string) => void;
  // A reply is being written: the button stops it.
  replying: boolean;
  // The text is on its way.
  sending: boolean;
  disabled: boolean;
  // Whether a press of the button does something.
  ready: boolean;
  // Enter is a new line, because the keyboard on the screen has no Shift+Enter.
  touch: boolean;
  stop: () => void;
  setField: (element: HTMLElement) => void;
};

export const promptInput = createContext<Accessor<PromptInputContext>>();

export type PromptInputRootProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  // Called with the text, without space around it, when a person sends it. The field is empty by then. Return a promise,
  // or be an action that awaits, and nothing more can be sent until it ends. If it rejects, the text is back in the
  // field, before what was typed since.
  onSend?: (text: string) => void | Promise<void>;
  // Called when `onSend` throws or its promise rejects. Without it the failure is reported to the page as an uncaught error.
  onSendError?: (error: unknown) => void;
  // A reply is being written. The next text can be typed, and is sent once this is false. Default: false.
  replying?: boolean;
  // Stops the reply. With it the button is a stop button while `replying`.
  onStop?: () => void;
  disabled?: boolean;
} & Omit<FormProps, "onSubmit">;

export function PromptInputRoot(props: PromptInputRootProps) {
  const setValue = action(function* (next: string): Generator<unknown, void, any> {
    setUncontrolled(next);
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const reset = action(function* (): Generator<unknown, void, any> {
    if (props.value === undefined && value() !== first()) {
      setValue(first());
    }
  });
  const setField = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeField(element);
  });
  const stop = action(function* (): Generator<unknown, void, any> {
    if (props.onStop) {
      const handler = props.onStop;
      onFlush(() => {
        handler();
      });
    }
  });
  const submit = action(function* (event: SubmitEvent): Generator<unknown, void, any> {
    event.preventDefault();
    const text = value().trim();
    // The keyboard of a touch screen is left to close, which makes room for the reply.
    if (!touch()) {
      focusElement(field());
    }
    if (!ready() || isReplying()) {
      return;
    }
    setValue("");
    if (props.onSend) {
      start(props.onSend, text, (error, here) => {
        failed(text, error, here);
      });
    }
  });
  const failed = action(function* (
    text: string,
    error: unknown,
    here: boolean,
  ): Generator<unknown, void, any> {
    if (here) {
      setValue(
        value() === ""
          ? text
          : `${text}
${value()}`,
      );
    }
    if (props.onSendError) {
      props.onSendError(error);
    } else {
      reportFailure(error);
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal(untrack(() => props.defaultValue ?? ""));
  const first = createMemo(() => untrack(() => props.defaultValue ?? ""));
  const [field, writeField] = createSignal<HTMLElement | undefined>(undefined);
  const value = createMemo(() => props.value ?? uncontrolled());
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  const isReplying = createMemo(() => latest(() => props.replying) ?? false);
  const canStop = createMemo(() => latest(() => props.onStop) !== undefined);
  const touch = createTouchScreen();
  const [sending, start] = createSending();
  createFormReset(field, reset);
  const ready = createMemo(
    () => !isDisabled() && (isReplying() ? canStop() : !sending() && value().trim() !== ""),
  );
  const shared = createFields(
    createMemo(() => ({
      value: value(),
      setValue: setValue,
      replying: isReplying(),
      sending: sending(),
      disabled: isDisabled(),
      ready: ready(),
      touch: touch(),
      stop: stop,
      setField: setField,
    })),
  );
  const own = createMemo(() => ({
    "data-replying": isReplying() ? "" : undefined,
    "data-sending": sending() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    onSubmit: submit,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), props, [
        "value",
        "defaultValue",
        "onValueChange",
        "onSend",
        "onSendError",
        "replying",
        "onStop",
        "disabled",
      ]),
    ),
  );
  return (
    <PromptInputProvider value={shared}>
      <form {...merged()}>{props.children}</form>
    </PromptInputProvider>
  );
}

// The text. Enter sends it and Shift+Enter starts a new line. On a touch screen, whose keyboard has no Shift+Enter, Enter
// starts a new line and the button sends.
export function PromptInputField(
  props: Omit<TextareaComponentProps, "value" | "defaultValue" | "onValueChange">,
) {
  const writeField = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    c().setField(element);
  });
  const c = useContext(promptInput);
  const setElement = createRef(writeField);
  const own = createMemo(() => ({
    rows: 1,
    enterkeyhint: c().touch ? "enter" : "send",
    submitShortcut: c().touch ? "mod+enter" : "enter",
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Textarea
      {...merged()}
      value={c().value}
      onValueChange={c().setValue}
      disabled={c().disabled || props.disabled === true}
    />
  );
}

// Spread on a <button> in the form.
export function promptInputSend(c: Accessor<PromptInputContext>): Accessor<PartProps> {
  // The button changes what it does under the finger. The second press of a double click, and those of a key that is held,
  // are meant for what it did: they neither stop the reply that the first one asked for, nor send what is in the field
  // once the first one has stopped the reply.
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    const isSecond = event.detail > 1;
    // Once the app has stopped the reply the button is a submit button again, before the browser acts on this press.
    if (c().replying || isSecond) {
      event.preventDefault();
    }
    if (c().replying && c().ready && !isSecond) {
      c().stop();
    }
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.repeat && event.key === "Enter") {
      event.preventDefault();
    }
  });
  const isReplying = createMemo(() => c().replying);
  const isReady = createMemo(() => c().ready);
  const isSending = createMemo(() => c().sending);
  return createMemo<PartProps>(() => ({
    type: isReplying() ? "button" : "submit",
    "aria-disabled": isReady() ? undefined : "true",
    "aria-busy": isSending() ? "true" : undefined,
    "data-disabled": isReady() ? undefined : "",
    "data-replying": isReplying() ? "" : undefined,
    onClick: press,
    onKeyDown: keyDown,
  }));
}

// Sends the text, and stops the reply while one is written. It is one button, so what has the focus stays. Give it a name
// for each: read `replying` from the app, or from the context.
export function PromptInputSend(props: ButtonProps) {
  const c = useContext(promptInput);
  const own = promptInputSend(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const PromptInputProvider = promptInput;
