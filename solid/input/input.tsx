// Generated from src/input/input.rx: change that.

import { action, createMemo, omit, onFlush, untrack, useContext } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps } from "../../src/internal/impl/props.ts";
import { field } from "../field/context.tsx";
import { fieldControl, type FieldControlProps } from "../field/control.tsx";

export type InputComponentProps = FieldControlProps;

// A native <input>. Inside a FieldRoot it is the field's control: labelled and described by the field's parts,
// disabled with it, and validated by it. `onValueChange` receives the new value on every input.
export function Input(props: InputComponentProps) {
  // The app's handler is called in a change of its own (`onFlush`), never in the one the keystroke makes: a handler
  // that writes what a loading question reads (a check as the person types), or that saves, would hold the input's
  // own state and the field's with it until the answer lands, every keystroke queued behind the first.
  const report = action(function* (next: string): Generator<unknown, void, any> {
    if (onValueChange()) {
      const handler = onValueChange();
      onFlush(() => {
        handler!(next);
      });
    }
  });
  const f = useContext(field);
  const onValueChange = createMemo(() => props.onValueChange);
  const rest = omit(props, "value", "defaultValue", "onValueChange", "disabled", "children");
  const own = fieldControl(
    f,
    createMemo(() => props.value),
    untrack(() => props.defaultValue ?? ""),
    () => report,
    createMemo(() => props.disabled === true),
  );
  const merged = createMemo(() =>
    mergeProps(
      own(),
      latest(() => rest),
    ),
  );
  return <input {...merged()} />;
}
