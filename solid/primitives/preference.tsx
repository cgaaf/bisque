// Generated from src/primitives/preference.rx: change that.

// A choice the browser remembers, such as a list or a grid, or a colour scheme: kept in localStorage, the same in
// every component that asks for it and in the site's other tabs, and put on the page for CSS to follow.
import { action, createMemo, type Accessor } from "solid-js";
import { watch } from "../watch.ts";
import { storedValue, storeValue, setPageAttribute } from "../../src/internal/impl/preference.ts";

export type PreferenceOptions = {
  // Its name in localStorage.
  key: string;
  // The values it can have. Anything else found in storage counts as `defaultValue`.
  values: string[];
  defaultValue: string;
  // An attribute to keep on <html>, such as `data-theme`. Without one, put the value where you need it.
  attribute?: string;
};

export type Preference = {
  value: string;
  set: (value: string) => void;
};

export function createPreference(options: Accessor<PreferenceOptions>): Accessor<Preference> {
  const set = action(function* (next: string): Generator<unknown, void, any> {
    storeValue(key(), next);
  });
  const key = createMemo(() => options().key);
  const stored = storedValue(key);
  const value = createMemo(() =>
    stored() !== undefined && options().values.includes(stored()!) ? stored()! : options().defaultValue,
  );
  const attribute = createMemo(() => options().attribute);
  watch(
    () => [attribute(), value()] as const,
    ([$0, $1]) => {
      return setPageAttribute($0, $1);
    },
  );
  return createMemo<Preference>(() => ({ value: value(), set: set }));
}
