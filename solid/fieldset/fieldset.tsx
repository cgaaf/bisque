// Generated from src/fieldset/fieldset.rx: change that.

// A native <fieldset> named by its native <legend>. The browser provides the group role, the name (from the
// fieldset's first <legend> child), and disabling: a disabled fieldset disables every form control inside it, and
// `:disabled` matches the fieldset and those controls. This family tells the Fields inside that they are disabled.
import { action, createContext, createMemo, createSignal, omit, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergePropsExcept, createRef, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import { type FieldsetProps, type LegendProps } from "../types.tsx";

// Read optionally: a Field inside a disabled fieldset is disabled.
export type FieldsetContext = {
  disabled: boolean;
};

export const fieldset = createContext<Accessor<FieldsetContext | undefined>>(() => undefined);

export type FieldsetRootProps = {
  // Disables every Field and control inside it. Default: false.
  disabled?: boolean;
} & FieldsetProps;

export function FieldsetRoot(props: FieldsetRootProps) {
  const writeElement = action(function* (fieldset: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(fieldset);
  });
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  // Often `disabled={pending? save}`, or read from an answer that can fail: a failure there is the app's to show.
  const safe: FieldsetRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["disabled"],
    [],
  );
  const isDisabled = createMemo(() => safe.disabled ?? false);
  // Disabled while a control inside had focus (a section locked while its save is out), that control takes focus
  // back when the fieldset is enabled again.
  createFocusKeeper(element, isDisabled);
  const setElement = createRef(writeElement);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ disabled: isDisabled() ? true : undefined, ref: setElement }, safe, ["disabled"]),
    ),
  );
  return (
    <FieldsetProvider value={createMemo(() => ({ disabled: isDisabled() }))}>
      <fieldset {...merged()}>{safe.children}</fieldset>
    </FieldsetProvider>
  );
}

// The fieldset's name. Make it the fieldset's first child: only that legend names it. Style a disabled one with
// `fieldset:disabled > legend`.
export function FieldsetLegend(props: LegendProps) {
  const rest = omit(props, "children");
  return <legend {...rest}>{props.children}</legend>;
}

// A context is its own provider. These are names JSX takes for a component.
const FieldsetProvider = fieldset;
