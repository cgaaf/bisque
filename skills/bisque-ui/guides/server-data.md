# Server data

ReactiveScript handles races, held frames and rollback; the parts are built to keep working through them. Design
every part that touches the network against a slow, failing server.

- Their own state (open, highlighted, typed) never waits for your request; your callbacks run after it.
- Show a save at once with `guess`, end the action with `refresh` so crossed answers settle on what the server
  holds, and show `pending?` progress. Prefer `readOnly` to `disabled` while a save is out, where the control has
  it: a disabled input loses focus.

```rx
alerts = await loadSetting("alerts", false) -> false
source failure := ""

<SwitchRoot checked={alerts} onCheckedChange={(next) => {
  guess alerts := next
  onFlush(() => { failure := "" })
  affects alerts
  try {
    await saveSetting("alerts", next)
    refresh alerts
  } catch (error) {
    failure := error.message
  }
}}>
  <SwitchThumb />
</SwitchRoot>
<span aria-live="polite">{pending? alerts ? "Saving…" : failure}</span>
```

- Options from a server: pass Combobox, Autocomplete or Select the answer that is on its way and say so with
  `loading`. Typing and the highlight stay live, and the empty state stays quiet until an answer lands.

```rx
source query := ""
results = await searchCountries(query) -> null
searching = results == null || pending? results

<ComboboxRoot loading={searching} onInputValueChange={(text) => { query := text }}>
  <ComboboxInput aria-label="Country" />
  <ComboboxPopup>
    {errored fallback(e) {
      <div role="alert">{e.message} <button type="button" onClick={() => { refresh results }}>Retry</button></div>
    } {
      <ComboboxEmpty>No country found.</ComboboxEmpty>
      <ComboboxList>
        {for country in results ?? [] {
          <ComboboxItem value={country.code} label={country.name}>{country.name}</ComboboxItem>
        }}
      </ComboboxList>
    }}
  </ComboboxPopup>
</ComboboxRoot>
```

- Content that loads inside a dialog, popover, menu or tab panel: the popup opens at once on your `loading`
  fallback and focus moves in when content arrives. Put `errored` inside the popup, not around it, so a failure
  is read and retried where it happened.
- A source written before an `await` in an action is held until the action ends, and so is a prop computed from
  it; a few parts then wait for your request. Write with `guess`, or clear messages in `onFlush`, so the change
  shows at once.
- A list that is asked for again and again (a reply being written, a job's progress) keeps its rows, and the lists in
  them, with a key: `turns key id = await loadTurns(asked) -> []`. A video goes on playing and a selection stays. Compute
  it straight from the answer: through a `source`, every row is new each time.
