// Generated from src/autocomplete/autocomplete.rx: change that.

// An input with suggestions: its text is the value, and the options only help to fill it in. It is Combobox
// underneath (InputListRoot in ../combobox/combobox.rx, with the same list navigation): the parts read the
// `combobox` context, so a custom part imports `combobox` and the `combobox*` props functions from there. The
// popup is the same native `popover="manual"` element, anchored to the input with CSS anchor positioning.
import { omit } from "solid-js";
import {
  InputListRoot,
  ComboboxInput,
  ComboboxTrigger,
  ComboboxClear,
  ComboboxValue,
  ComboboxPopup,
  ComboboxArrow,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxEmpty,
  ComboboxStatus,
  ComboboxSeparator,
  type AutocompleteMode,
} from "../combobox/combobox.tsx";
import { type DivProps, type ButtonProps, type SpanProps, type InputProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type AutocompleteRootProps = {
  // The input's text.
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  // "list" (default) filters the suggestions by what was typed; "inline" shows the highlighted suggestion in the
  // input; "both" does both; "none" neither (the suggestions are static). Default: "list".
  mode?: AutocompleteMode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Whether a suggestion labelled `label` matches what was typed. Default: case- and accent-insensitive "contains".
  filter?: (label: string, query: string) => boolean;
  // Highlight the first matching suggestion as the user types. Default: false.
  autoHighlight?: boolean;
  // Whether the arrow keys go from the last suggestion back to the input, and on to the first. Default: true.
  loopFocus?: boolean;
  // Whether a click in the input opens the list. Default: false.
  openOnInputClick?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // Whether the suggestions are being fetched (`pending? results` for `results = await search(value)`):
  // AutocompleteEmpty stays empty, the list is `aria-busy`, and the popup and list carry `data-loading`.
  loading?: boolean;
  children?: JSX.Element;
};

export function AutocompleteRoot(props: AutocompleteRootProps) {
  return (
    <InputListRoot
      kind="autocomplete"
      mode={props.mode}
      inputValue={props.value}
      defaultInputValue={props.defaultValue ?? ""}
      onInputValueChange={props.onValueChange}
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={props.onOpenChange}
      filter={props.filter}
      autoHighlight={props.autoHighlight}
      loopFocus={props.loopFocus}
      openOnInputClick={props.openOnInputClick ?? false}
      disabled={props.disabled}
      readOnly={props.readOnly}
      required={props.required}
      loading={props.loading}
    >
      {props.children}
    </InputListRoot>
  );
}

// The text input; give it a `name` to submit its text with a <form>.
export function AutocompleteInput(props: InputProps) {
  return <ComboboxInput {...props} />;
}

export function AutocompleteTrigger(props: ButtonProps) {
  const rest = omit(props, "children");
  return <ComboboxTrigger {...rest}>{props.children}</ComboboxTrigger>;
}

export function AutocompleteClear(props: { keepMounted?: boolean } & ButtonProps) {
  const rest = omit(props, "keepMounted", "children");
  return (
    <ComboboxClear keepMounted={props.keepMounted} {...rest}>
      {props.children}
    </ComboboxClear>
  );
}

export function AutocompleteValue(props: { placeholder?: string } & SpanProps) {
  const rest = omit(props, "placeholder", "children");
  return (
    <ComboboxValue placeholder={props.placeholder} {...rest}>
      {props.children}
    </ComboboxValue>
  );
}

// Anchored to the input, on `side` and aligned to its `align` edge (default "bottom", "start"), at least as wide
// as it. It stays in the document while closed.
export function AutocompletePopup(
  props: {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
  } & DivProps,
) {
  return <ComboboxPopup {...props}>{props.children}</ComboboxPopup>;
}

export function AutocompleteList(props: DivProps) {
  const rest = omit(props, "children");
  return <ComboboxList {...rest}>{props.children}</ComboboxList>;
}

// A suggestion. Choosing it fills the input with its label: `label`, else its text.
// (Props pass through whole and `children` is read in the markup: destructuring it here would build the
// children before ComboboxItem provides its context.)
export function AutocompleteItem(props: { value: string; label?: string; disabled?: boolean } & DivProps) {
  return <ComboboxItem {...props}>{props.children}</ComboboxItem>;
}

// Props pass through whole, as for AutocompleteItem: ComboboxGroup provides a context its children read.
export function AutocompleteGroup(props: DivProps) {
  return <ComboboxGroup {...props}>{props.children}</ComboboxGroup>;
}

export function AutocompleteGroupLabel(props: DivProps) {
  const rest = omit(props, "children");
  return <ComboboxGroupLabel {...rest}>{props.children}</ComboboxGroupLabel>;
}

export function AutocompleteEmpty(props: DivProps) {
  const rest = omit(props, "children");
  return <ComboboxEmpty {...rest}>{props.children}</ComboboxEmpty>;
}

export function AutocompleteStatus(props: DivProps) {
  const rest = omit(props, "children");
  return <ComboboxStatus {...rest}>{props.children}</ComboboxStatus>;
}

export function AutocompleteSeparator(props: DivProps) {
  return <ComboboxSeparator {...props} />;
}

export function AutocompleteArrow(props: DivProps) {
  const rest = omit(props, "children");
  return <ComboboxArrow {...rest}>{props.children}</ComboboxArrow>;
}
