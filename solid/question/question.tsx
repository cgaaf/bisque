// Generated from src/question/question.rx: change that.

// A multiple-choice question: one answer or several, in a survey or a quiz. It is a Radio Group or a Checkbox Group,
// whose native inputs, keyboard, form and Field it keeps. This family adds what a question needs beyond a list of
// inputs: an answer that stands alone ("None of these"), a limit, ruling answers out, and marking the answers against
// the right ones.
//
// The question itself is the FieldLabel of a FieldRoot around it, so its description, error and validation are the
// field's too.
import {
  Show,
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
import {
  mergeProps,
  mergePropsExcept,
  createId,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { createFormReset, setInputValue } from "../../src/internal/impl/field.ts";
import {
  choose,
  toggleRuledOut,
  isFull,
  verdictOf,
  matchesAnswer,
} from "../../src/internal/impl/question.ts";
import { RadioGroup, RadioRoot } from "../radio/radio.tsx";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { CheckboxRoot } from "../checkbox/checkbox.tsx";
import { field } from "../field/context.tsx";
import {
  type ButtonProps,
  type DivProps,
  type InputProps,
  type LabelProps,
  type SpanProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type QuestionVerdictKind = "correct" | "incorrect" | "missed";

export type QuestionContext = {
  multiple: boolean;
  // By the question or its field.
  disabled: boolean;
  // The checkboxes' name in a form. The field's where it is undefined. The Radio Group has its own.
  name: string | undefined;
  // The checkboxes are `required` themselves: none is checked, and there is no field to ask for one.
  required: boolean;
  // The answer is shown or `readOnly` is set: the choices can be read and focused, and not changed.
  locked: boolean;
  // As many are chosen as may be.
  full: boolean;
  // Whether the right answers are known, so that each choice has a verdict.
  revealed: boolean;
  isChosen: (value: string) => boolean;
  isRight: (value: string) => boolean;
  isRuledOut: (value: string) => boolean;
  isExclusive: (value: string) => boolean;
  toggleRuledOut: (value: string) => void;
};

export const question = createContext<Accessor<QuestionContext>>();

// Which inputs the choices are, as their group is: `multiple` of the context can be a moment behind the group.
const isSeveral = createContext<Accessor<boolean>>();

function Kind(props: { multiple: boolean; children: JSX.Element }) {
  return (
    <IsSeveralProvider value={createMemo(() => props.multiple)}>{<>{props.children}</>}</IsSeveralProvider>
  );
}

export type QuestionRootProps = {
  // Several answers may be chosen: the choices are checkboxes, and not radios. Default: false.
  multiple?: boolean;
  // The chosen answers. Without `multiple` it holds one at most.
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  // With `multiple`, how many may be chosen. The others are disabled once that many are.
  max?: number;
  // With `multiple`, the answers that stand alone, such as "None of these": choosing one clears the others.
  exclusive?: string[];
  // The answers that were ruled out with QuestionRuleOut. Choosing one rules it in again.
  ruledOut?: string[];
  defaultRuledOut?: string[];
  onRuledOutChange?: (ruledOut: string[]) => void;
  // The right answers. Once they are given each choice has its verdict and nothing can be changed.
  answer?: string[];
  disabled?: boolean;
  // The choices can be focused and read, but not changed.
  readOnly?: boolean;
  required?: boolean;
  // The inputs' name in a form. A named FieldRoot gives its own.
  name?: string;
} & DivProps;

// The choices of one question. Inside a FieldRoot it is the field's control: the FieldLabel is the question.
export function QuestionRoot(props: QuestionRootProps) {
  // The owner's handlers are called in a change of their own (`onFlush`), as RadioGroup does and says why.
  const take = action(function* (next: {
    chosen: string[];
    ruledOut: string[];
  }): Generator<unknown, void, any> {
    const reportValue = props.onValueChange;
    const reportRuledOut = props.onRuledOutChange;
    if (next.chosen.join("\n") !== chosen().join("\n")) {
      setPicked(next.chosen);
      if (reportValue) {
        onFlush(() => {
          reportValue(next.chosen);
        });
      }
    }
    if (next.ruledOut.join("\n") !== ruledOut().join("\n")) {
      setStruck(next.ruledOut);
      if (reportRuledOut) {
        onFlush(() => {
          reportRuledOut(next.ruledOut);
        });
      }
    }
  });
  const changeAll = action(function* (next: string[]): Generator<unknown, void, any> {
    take(choose({ chosen: chosen(), ruledOut: ruledOut() }, next, { max: max(), exclusive: exclusive() }));
  });
  const changeOne = action(function* (next: string): Generator<unknown, void, any> {
    changeAll([next]);
  });
  const rule = action(function* (value: string): Generator<unknown, void, any> {
    if (!locked() && !isDisabled()) {
      take(toggleRuledOut({ chosen: chosen(), ruledOut: ruledOut() }, value));
    }
  });
  // The groups below put their inputs back to the value they are given, which is this one.
  const reset = action(function* (): Generator<unknown, void, any> {
    const next = safe.value ?? [...initial()];
    // The browser emptied the hidden input, and Solid writes it only when the answers change.
    setInputValue(element(), next.join(","));
    take({ chosen: next, ruledOut: props.ruledOut ?? [...initialRuledOut()] });
  });
  const setElement = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(input);
  });
  const setRequired = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(input);
    if (f()) {
      f()!.setInput(input);
    }
  });
  const f = useContext(field);
  // The answers and the right ones are often read from a request that can fail: a failure there is the app's to show.
  const safe: QuestionRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "answer", "disabled"],
    ["disabled"],
  );
  const initial = createMemo(() => untrack(() => [...(safe.value ?? props.defaultValue ?? [])]));
  const initialRuledOut = createMemo(() =>
    untrack(() => [...(props.ruledOut ?? props.defaultRuledOut ?? [])]),
  );
  const [picked, setPicked] = createSignal<string[] | undefined>(undefined);
  const [struck, setStruck] = createSignal<string[] | undefined>(undefined);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const chosen = createMemo(() => safe.value ?? picked() ?? initial());
  const ruledOut = createMemo(() => props.ruledOut ?? struck() ?? initialRuledOut());
  const answer = createMemo(() => safe.answer);
  // Not `latest`: it decides which inputs are built (language-notes.md).
  const isMultiple = createMemo(() => props.multiple ?? false);
  const max = createMemo(() => latest(() => props.max));
  const exclusive = createMemo(() => latest(() => props.exclusive) ?? []);
  const revealed = createMemo(() => answer() !== undefined);
  const locked = createMemo(() => revealed() || (latest(() => props.readOnly) ?? false));
  const full = createMemo(
    () => isMultiple() && !locked() && isFull(chosen(), { max: max(), exclusive: exclusive() }),
  );
  const verdict = createMemo(() =>
    answer() === undefined ? undefined : matchesAnswer(chosen(), answer()!) ? "correct" : "incorrect",
  );
  const isChosen = createKeyTest(chosen);
  const isRight = createKeyTest(createMemo(() => answer() ?? []));
  const isRuledOut = createKeyTest(ruledOut);
  const isExclusive = createKeyTest(exclusive);
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const isDisabled = createMemo(() => (latest(() => safe.disabled) ?? false) || (f()?.disabled ?? false));
  createFormReset(element, reset);
  const shared = createFields(
    createMemo(() => ({
      multiple: isMultiple(),
      disabled: isDisabled(),
      name: latest(() => props.name),
      required: isMultiple() && isRequired() && f() === undefined && chosen().length === 0,
      locked: locked(),
      full: full(),
      revealed: revealed(),
      isChosen: isChosen,
      isRight: isRight,
      isRuledOut: isRuledOut,
      isExclusive: isExclusive,
      toggleRuledOut: rule,
    })),
  );
  const own = createMemo(() => ({
    "data-verdict": verdict(),
    "data-readonly": locked() ? "" : undefined,
    disabled: safe.disabled,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "multiple",
        "value",
        "defaultValue",
        "onValueChange",
        "max",
        "exclusive",
        "ruledOut",
        "defaultRuledOut",
        "onRuledOutChange",
        "answer",
        "disabled",
        "readOnly",
        "required",
        "name",
      ]),
    ),
  );
  return (
    <QuestionProvider value={shared}>
      <Show
        when={isMultiple()}
        fallback={
          <>
            <RadioGroup
              {...merged()}
              value={chosen()[0] ?? ""}
              onValueChange={changeOne}
              readOnly={locked()}
              required={isRequired()}
              name={latest(() => props.name)}
            >
              <Kind multiple={false}>{props.children}</Kind>
            </RadioGroup>
            <input hidden aria-hidden="true" tabindex="-1" ref={setElement} />
          </>
        }
      >
        <CheckboxGroup
          {...merged()}
          value={chosen()}
          onValueChange={changeAll}
          aria-required={isRequired() ? "true" : undefined}
        >
          <Kind multiple>{props.children}</Kind>
        </CheckboxGroup>
        <input
          hidden
          aria-hidden="true"
          tabindex="-1"
          value={chosen().join(",")}
          required={isRequired() && f() !== undefined}
          disabled={isDisabled()}
          ref={setRequired}
        />
      </Show>
    </QuestionProvider>
  );
}

export type QuestionChoiceContext = {
  value: string;
  // The input's id, which the label is for.
  controlId: string;
  labelId: string;
  verdictId: string;
  // It can't be chosen: by its own `disabled` or the question's, or because as many are chosen as may be.
  disabled: boolean;
  canRuleOut: boolean;
  verdict: QuestionVerdictKind | undefined;
};

export const questionChoice = createContext<Accessor<QuestionChoiceContext>>();

export type QuestionChoiceProps = {
  value: string;
  disabled?: boolean;
} & Omit<DivProps, "value">;

// One answer: its QuestionControl, its QuestionLabel, and what else belongs to it.
export function QuestionChoice(props: QuestionChoiceProps) {
  const q = useContext(question);
  const id = createId("question-choice");
  const value = createMemo(() => latest(() => props.value));
  const isChosen = createMemo(() => q().isChosen(value()));
  const isRuledOut = createMemo(() => q().isRuledOut(value()));
  const isOff = createMemo(() => q().disabled || (latest(() => props.disabled) ?? false));
  const isDisabled = createMemo(() => isOff() || (q().full && !isChosen() && !q().isExclusive(value())));
  const verdict = createMemo(() => (q().revealed ? verdictOf(isChosen(), q().isRight(value())) : undefined));
  const own = createMemo(() => ({
    "data-checked": isChosen() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    "data-ruled-out": isRuledOut() ? "" : undefined,
    "data-verdict": verdict(),
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["value", "disabled"])));
  return (
    <QuestionChoiceProvider
      value={createMemo(() => ({
        value: value(),
        controlId: `${id}-control`,
        labelId: `${id}-label`,
        verdictId: `${id}-verdict`,
        disabled: isDisabled(),
        canRuleOut: !isOff(),
        verdict: verdict(),
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </QuestionChoiceProvider>
  );
}

export type QuestionControlProps = {
  // Rendered after the input, as its siblings: a RadioIndicator, a CheckboxIndicator or your own.
  children?: JSX.Element;
} & Omit<
  InputProps,
  | "id"
  | "value"
  | "name"
  | "disabled"
  | "checked"
  | "defaultChecked"
  | "readOnly"
  | "readonly"
  | "required"
  | "type"
  | "children"
>;

// The choice's native radio, or its checkbox in a question with `multiple`. The kind is read once: the root builds its
// choices anew when it changes, and an input inside an `{if}` that reads it keeps its field from updating
// (language-notes.md).
export function QuestionControl(props: QuestionControlProps) {
  const q = useContext(question);
  const c = useContext(questionChoice);
  const several = useContext(isSeveral);
  const own = createMemo(() => ({
    id: c().controlId,
    "aria-describedby": c().verdict === undefined ? undefined : c().verdictId,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Show
      when={untrack(() => several())}
      fallback={
        <RadioRoot {...merged()} value={c().value} disabled={c().disabled}>
          {props.children}
        </RadioRoot>
      }
    >
      <CheckboxRoot
        {...merged()}
        value={c().value}
        name={q().name}
        required={q().required}
        disabled={c().disabled}
        readOnly={q().locked}
      >
        {props.children}
      </CheckboxRoot>
    </Show>
  );
}

// The answer's text. A press on it chooses the answer.
export function QuestionLabel(props: Omit<LabelProps, "id" | "for">) {
  const c = useContext(questionChoice);
  const merged = createMemo(() => latest(() => mergeProps({ id: c().labelId, for: c().controlId }, props)));
  return <label {...merged()}>{props.children}</label>;
}

// Rules the answer out, or in again, for someone who works by elimination. Give it an `aria-label` such as "Rule out": the
// answer's text is added to it. It is gone once the answer is shown.
export function QuestionRuleOut(props: Omit<ButtonProps, "id">) {
  const press = action(function* (): Generator<unknown, void, any> {
    q().toggleRuledOut(c().value);
  });
  const q = useContext(question);
  const c = useContext(questionChoice);
  const id = createId("question-rule-out");
  const isPressed = createMemo(() => q().isRuledOut(c().value));
  const own = createMemo(() => ({
    type: "button",
    id: id,
    "aria-label": "Rule out",
    "aria-labelledby": `${id} ${c().labelId}`,
    "aria-pressed": isPressed() ? "true" : "false",
    disabled: !c().canRuleOut,
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Show when={!q().locked}>
      <button {...merged()}>{props.children}</button>
    </Show>
  );
}

export type QuestionVerdictProps = {
  // The words for each verdict. Default: "Your answer, correct", "Your answer, incorrect" and "Correct answer".
  getVerdictLabel?: (verdict: QuestionVerdictKind) => string;
} & Omit<SpanProps, "children" | "id">;

function defaultLabel(verdict: QuestionVerdictKind): string {
  return verdict === "correct"
    ? "Your answer, correct"
    : verdict === "incorrect"
      ? "Your answer, incorrect"
      : "Correct answer";
}

// Says how the choice was marked, once the answer is shown, and describes the choice's input. Nothing is rendered for a
// wrong answer that was not chosen.
export function QuestionVerdict(props: QuestionVerdictProps) {
  const c = useContext(questionChoice);
  const getLabel = createMemo(() => latest(() => props.getVerdictLabel) ?? defaultLabel);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ id: c().verdictId, "data-verdict": c().verdict }, props, ["getVerdictLabel"]),
    ),
  );
  return (
    <Show when={c().verdict !== undefined}>
      <span {...merged()}>{getLabel()(c().verdict!)}</span>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const IsSeveralProvider = isSeveral;
const QuestionProvider = question;
const QuestionChoiceProvider = questionChoice;
