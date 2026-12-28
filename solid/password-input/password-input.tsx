// Generated from src/password-input/password-input.rx: change that.

// A password field with a button that shows what is typed. The field is an Input: a native <input type="password">
// that works in a Field. The library adds the button, and hides the text again when the form is sent.
import {
  action,
  createContext,
  createMemo,
  createSignal,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createRef, createId } from "../../src/internal/impl/props.ts";
import { createPasswordInput } from "../../src/internal/impl/password-input.ts";
import { field } from "../field/context.tsx";
import { Input, type InputComponentProps } from "../input/input.tsx";
import { type DivProps, type ButtonProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type PasswordInputContext = {
  visible: boolean;
  disabled: boolean;
  inputId: string;
  toggle: () => void;
  setInput: (element: HTMLInputElement) => void;
};

export const passwordInput = createContext<Accessor<PasswordInputContext>>();

export type PasswordInputRootProps = {
  // Whether the text is shown. It is hidden again when the form is submitted or reset, or the page is left.
  visible?: boolean;
  // Default: false.
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  // Disables the field and its button.
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function PasswordInputRoot(props: PasswordInputRootProps) {
  const setVisible = action(function* (next: boolean): Generator<unknown, void, any> {
    setUncontrolled(next);
    if (props.onVisibleChange) {
      const report = props.onVisibleChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const toggle = action(function* (): Generator<unknown, void, any> {
    setVisible(!isVisible());
  });
  const hide = action(function* (): Generator<unknown, void, any> {
    setVisible(false);
  });
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeInput(element);
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal<boolean>(untrack(() => props.defaultVisible ?? false));
  const [input, writeInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const generatedId = createId("password-input");
  const isVisible = createMemo(() => props.visible ?? uncontrolled());
  const isDisabled = createMemo(() => (props.disabled ?? false) || (f()?.disabled ?? false));
  const inputId = createMemo(() => f()?.controlId ?? generatedId);
  const capsLock = createPasswordInput(input, isVisible, hide);
  const rest = omit(props, "visible", "defaultVisible", "onVisibleChange", "disabled", "children");
  const own = createMemo(() => ({
    "data-visible": isVisible() ? "" : undefined,
    "data-capslock": capsLock() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
  }));
  const merged = createMemo(() => mergeProps(own(), rest));
  return (
    <PasswordInputProvider
      value={createMemo(() => ({
        visible: isVisible(),
        disabled: isDisabled(),
        inputId: inputId(),
        toggle: toggle,
        setInput: setInput,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </PasswordInputProvider>
  );
}

// The native input. Pass `autocomplete="new-password"` where a password is chosen rather than entered.
export function PasswordInputControl(props: InputComponentProps) {
  const writeInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    c().setInput(element);
  });
  const c = useContext(passwordInput);
  const setInput = createRef(writeInput);
  const own = createMemo(() => ({
    id: c().inputId,
    type: "password",
    autocomplete: "current-password",
    autocapitalize: "none",
    autocorrect: "off",
    spellcheck: "false",
    ref: setInput,
  }));
  const rest = omit(props, "disabled");
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <Input {...merged()} disabled={props.disabled === true || c().disabled} />;
}

// Shows and hides the text. Give it an `aria-label` that says "Show password" both ways: `aria-pressed` says
// whether it is on.
export function passwordInputToggle(c: Accessor<PasswordInputContext>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().toggle();
  });
  // Focus and the caret stay in the field when the button is pressed with a pointer.
  const keepFocus = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-pressed": c().visible ? "true" : "false",
    "aria-controls": c().inputId,
    disabled: c().disabled ? true : undefined,
    "data-visible": c().visible ? "" : undefined,
    onMouseDown: keepFocus,
    onClick: press,
  }));
}

export function PasswordInputToggle(props: ButtonProps) {
  const rest = omit(props, "children");
  const c = useContext(passwordInput);
  const own = passwordInputToggle(c);
  const merged = createMemo(() => mergeProps(own(), rest));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const PasswordInputProvider = passwordInput;
