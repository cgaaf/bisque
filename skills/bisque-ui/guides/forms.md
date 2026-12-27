# Forms

- Checkbox, Switch, Radio, Rating, Input, Textarea, Password Input and Native Select render real
  controls: give one a `name` and it submits with its form, the browser enforces `required`, `pattern`, `min`, and
  `:user-invalid` styles it. Select, Slider, Number Field, Token Input, Color Picker and other custom controls also
  submit through `name`.
- `FieldRoot name="…"` connects a control to its `FieldLabel`, `FieldDescription` and `FieldError`, and runs the
  native constraints, then your `validate` (return a message or `null`).
- A dialog's, menu's or popover's content is rendered when it first opens (a combobox's options when its input is first
  focused), and stays after that. A field the form needs before then belongs outside the popup.
  An option whose value is the empty string ("Any") needs its label in the combobox's `items` to be named before then.
  `onOpenChange` can reach into it; an effect on an `open` you write yourself runs a moment before it is there.
- `Form` validates on submit, focuses the first invalid field, then calls `onFormSubmit(values)` and waits for
  it: the form is `data-submitting` and ignores a second submit until it settles. Resolve to the server's errors
  keyed by field name (or nothing); each shows on its field until that field changes. Uncaught failures go to
  `onFormError`. `validationMode` is `"onSubmit"` (default), `"onBlur"` or `"onChange"`.

## Surveys and quizzes

- Each question is a `FieldRoot` in one `Form`, and its `FieldLabel` is the question. Render a question that depends on
  another only when it applies: it is then neither required nor sent.
- `QuestionRoot` holds choices, one or `multiple`, and its `value` is always a list. The field's value in `onFormSubmit` is a
  string for one answer and a list for several. `exclusive={["None of these"]}` names answers that stand alone, `max` limits
  how many are chosen.
- In a quiz, give `answer` once the right ones may be seen: the choices lock and get `data-verdict`. Until then keep them on the
  server, if it matters. `matchesAnswer(chosen, answer)` from `functions.js` counts what was right.
- A scale is a `RadioGroup` with a radio for each step, and several things on one scale are a `RadioGroup` for each. Say
  what the ends mean in the `FieldDescription`.
- Results over time are a `Chart`. The answers to one question are a list with a bar of a `width` in percent in each row, and
  need no part.
