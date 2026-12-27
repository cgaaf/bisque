# Question

A multiple-choice question with one answer or several, for a survey or a quiz.

Source after `bisque copy`: `<copy>/question/question.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { FieldRoot, FieldLabel, FieldError } from "./bisque/field/field.rx"
import { QuestionRoot, QuestionChoice, QuestionControl, QuestionLabel, QuestionRuleOut, QuestionVerdict } from "./bisque/question/question.rx"

<FieldRoot name="metal">
  <FieldLabel>Which metal is liquid at room temperature?</FieldLabel>
  <QuestionRoot answer={shown ? ["mercury"] : undefined}>
    <QuestionChoice value="mercury">
      <QuestionControl />
      <QuestionLabel>Mercury</QuestionLabel>
      <QuestionRuleOut>×</QuestionRuleOut>   // optional
      <QuestionVerdict />                    // optional
    </QuestionChoice>
  </QuestionRoot>
  <FieldError />
</FieldRoot>
```

## QuestionRoot

Renders `<div>`. Holds the choices of one question and which are chosen. A `<div role="radiogroup">`, or a group of checkboxes with `multiple`. Inside a FieldRoot it is the field's control: the FieldLabel is the question, and the field's value is a string, or a list with `multiple`.

Props type: `QuestionRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `multiple` | `boolean` | `false` | Several answers may be chosen: the choices are checkboxes, not radios. |
| `value` | `string[]` |  | The chosen answers, always a list. Without `multiple` it holds one at most. Pass it with `onValueChange` to control the question. |
| `defaultValue` | `string[]` |  | The answers chosen at first, when the question isn't controlled. A form reset goes back to them. |
| `onValueChange` | `(value: string[]) => void` |  | Called with the chosen answers when they change. |
| `max` | `number` |  | With `multiple`, how many may be chosen. The other choices are disabled once that many are. |
| `exclusive` | `string[]` |  | With `multiple`, the answers that stand alone, such as "None of these". Choosing one clears the others, and choosing another clears it. |
| `ruledOut` | `string[]` |  | The answers that were ruled out. Pass it with `onRuledOutChange` to control them. |
| `defaultRuledOut` | `string[]` |  | The answers ruled out at first. |
| `onRuledOutChange` | `(ruledOut: string[]) => void` |  | Called with the ruled-out answers when they change, also when choosing one rules it in again. |
| `answer` | `string[]` |  | The right answers. Once they are given, each choice has its verdict and nothing can be changed. |
| `disabled` | `boolean` | `false` | Disables every choice. |
| `readOnly` | `boolean` | `false` | The choices can be focused and read, but not changed. |
| `required` | `boolean` | `false` | An answer must be chosen for the form, or the Field, to be valid. |
| `name` | `string` |  | The inputs' name in a form. A named FieldRoot gives its own. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-readonly` | Present when the answers can't be changed: with `readOnly`, or once `answer` is given. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |
| `data-verdict` | Once `answer` is given: `correct` if exactly the right answers are chosen, else `incorrect`. |

## QuestionChoice

Renders `<div>`. One answer: its control, its label and what else belongs to it. For a choice that is pressed anywhere, stretch the label's `::after` over it.

Props type: `QuestionChoiceProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The answer's value. |
| `disabled` | `boolean` | `false` | This answer can't be chosen. |

| Data attribute | Meaning |
| --- | --- |
| `data-checked` | Present when the answer is chosen. |
| `data-disabled` | Present when it can't be chosen: it or the question is disabled, or `max` others are chosen. |
| `data-ruled-out` | Present when it was ruled out. |
| `data-verdict` | Once the question's `answer` is given: `correct` or `incorrect` for a chosen answer, `missed` for a right one that wasn't chosen. Absent for the others. |

## QuestionControl

Renders `<input>`. The choice's native radio, or its checkbox with `multiple`. It takes the attributes of an input. Its children are rendered after it, for a RadioIndicator or a CheckboxIndicator.

Props type: `QuestionControlProps`

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-readonly` | Present when the field is read-only. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## QuestionLabel

Renders `<label>`. The answer's text. A press on it chooses the answer.

## QuestionRuleOut

Renders `<button>`. A button that rules the answer out, or in again. Its name is its `aria-label`, "Rule out" by default, followed by the answer's text. It is disabled with the answer or the question, and gone once the question can't be changed.

## QuestionVerdict

Renders `<span>`. Says how the choice was marked, and describes its input. Nothing is rendered before `answer` is given, or for a wrong answer that wasn't chosen.

Props type: `QuestionVerdictProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `getVerdictLabel` | `(verdict: QuestionVerdictKind) => string` | `"Your answer, correct", "Your answer, incorrect" and "Correct answer"` | The words for `correct`, `incorrect` and `missed`. |

| Data attribute | Meaning |
| --- | --- |
| `data-verdict` | `correct`, `incorrect` or `missed`. |

## Functions

From `<copy>/functions.js`:

```ts
// Whether the chosen answers are the right ones, in any order: for the score of a quiz.
matchesAnswer(chosen: string[], answer: string[]): boolean
```
