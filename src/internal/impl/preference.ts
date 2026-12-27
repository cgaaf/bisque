// Values kept in localStorage and shared by every component and tab that reads them. `../preference.d.rx` declares
// how `.rx` may call it.
import { createRoot, createSignal, type Accessor } from "solid-js";

type Stored = readonly [Accessor<string | undefined>, (value: string | undefined) => void];

const signals = new Map<string, Stored>();

/** Reading or writing throws where the browser blocks a site's storage: the value then lasts as long as the page. */
function attempt<T>(work: () => T): T | undefined {
  try {
    return work();
  } catch {
    return undefined;
  }
}

function signalFor(key: string): Stored {
  let stored = signals.get(key);
  if (!stored) {
    if (signals.size === 0) {
      // Fired for a change in another tab. A null key is `clear()`.
      window.addEventListener("storage", (event) => {
        if (event.storageArea !== attempt(() => localStorage)) return;
        for (const [name, [, write]] of signals)
          if (event.key === name || event.key === null) write(event.newValue ?? undefined);
      });
    }
    const initial = attempt(() => localStorage.getItem(key)) ?? undefined;
    // Its own root: it outlives the component that asked first.
    stored = createRoot(() => {
      const [value, setValue] = createSignal<string | undefined>(initial);
      return [value, (next: string | undefined) => void setValue(next)] as const;
    });
    signals.set(key, stored);
  }
  return stored;
}

export const storedValue =
  (key: Accessor<string>): Accessor<string | undefined> =>
  () =>
    signalFor(key())[0]();

export function storeValue(key: string, value: string): void {
  signalFor(key)[1](value);
  attempt(() => localStorage.setItem(key, value));
}

/** Puts the value on `<html>`, where every style can read it. */
export function setPageAttribute(attribute: string | undefined, value: string): void {
  if (attribute) document.documentElement.setAttribute(attribute, value);
}
