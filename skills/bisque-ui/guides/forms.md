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
