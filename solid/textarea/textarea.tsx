// Generated from src/textarea/textarea.rx: change that.

import { action, createMemo, omit, onFlush, untrack, useContext } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps } from "../../src/internal/impl/props.ts";
import { submitByKey } from "../../src/internal/impl/field.ts";
import { field } from "../field/context.tsx";
import { fieldControl } from "../field/control.tsx";
import { type TextareaProps } from "../types.tsx";

export type TextareaComponentProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  // Which keys submit the textarea's form: "enter", with Shift+Enter for a new line, or "mod+enter" (Command or
  // Control with Enter), with Enter for a new line. Without it Enter always starts a new line.
  submitShortcut?: "enter" | "mod+enter";
} & Omit<TextareaProps, "value">;

// A native <textarea>. Inside a FieldRoot it is the field's control, exactly as Input is: labelled and described by
// the field's parts, disabled with it, and validated by it. It grows with its text in CSS: `field-sizing: content`.
export function Textarea(props: TextareaComponentProps) {
  // As in Input: the app's handler runs in a change of its own.
  const report = action(function* (next: string): Generator<unknown, void, any> {
    if (onValueChange()) {
      const handler = onValueChange();
      onFlush(() => {
        handler!(next);
      });
    }
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLTextAreaElement },
  ): Generator<unknown, void, any> {
    submitByKey(event, props.submitShortcut, event.currentTarget);
  });
  const f = useContext(field);
  const onValueChange = createMemo(() => props.onValueChange);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "submitShortcut",
    "disabled",
    "children",
  );
  const own = fieldControl(
    f,
    createMemo(() => props.value),
    untrack(() => props.defaultValue ?? ""),
    () => report,
    createMemo(() => props.disabled === true),
  );
  const merged = createMemo(() =>
    mergeProps(
      { ...own(), onKeyDown: keyDown },
      latest(() => rest),
    ),
  );
  return <textarea {...merged()} />;
}
