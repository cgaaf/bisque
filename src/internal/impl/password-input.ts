// A password field that can be shown and hides itself again. `../password-input.d.rx` declares how `.rx` may call it.
import { createEffect, createSignal, untrack, type Accessor } from "solid-js";

type MaybeInput = HTMLInputElement | undefined;

/** Turns the input between `password` and `text`. The caret stays: some browsers move it when the type changes. */
function show(input: HTMLInputElement, visible: boolean): void {
  const type = visible ? "text" : "password";
  if (input.type === type) return;
  const { selectionStart, selectionEnd, selectionDirection } = input;
  input.type = type;
  if (document.activeElement === input)
    input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
}

/**
 * Shows the text of `input` while `visible`, and calls `onHide` when it should be hidden again: its form is
 * submitted or reset, or the page is left (and may come back from the browser's cache on a shared computer).
 *
 * On a submit the input is a password field at once, before the browser reads the form: that is what makes it offer
 * to save the password, and keeps the text out of its autofill history. The document listens while the event is on
 * its way down, so a form's own handler finds the field that way too.
 *
 * Returns whether Caps Lock is on while the input has focus.
 */
export function createPasswordInput(
  input: Accessor<MaybeInput>,
  visible: Accessor<boolean>,
  onHide: () => void,
): Accessor<boolean> {
  const [capsLock, setCapsLock] = createSignal(false);
  const readCapsLock = (event: KeyboardEvent | MouseEvent) => {
    // Autofill sends key events that are plain Events.
    if (event instanceof UIEvent) setCapsLock(event.getModifierState("CapsLock"));
  };
  createEffect(
    () => [input(), visible()] as const,
    ([el, isVisible]) => {
      if (el) show(el, isVisible);
    },
  );
  createEffect(
    () => input(),
    (el) => {
      if (!el) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      const hide = () => {
        if (el.type === "password") return;
        show(el, false);
        onHide();
        // An owner that keeps it visible gets it back once the browser is done with the form.
        setTimeout(() => show(el, untrack(visible)), 0);
      };
      const formEvent = (event: Event) => {
        if (event.target === el.form) hide();
      };
      document.addEventListener("submit", formEvent, { capture: true, signal });
      document.addEventListener("reset", formEvent, { capture: true, signal });
      window.addEventListener("pagehide", hide, { signal });
      el.addEventListener("keydown", readCapsLock, { signal });
      el.addEventListener("keyup", readCapsLock, { signal });
      el.addEventListener("mousedown", readCapsLock, { signal });
      el.addEventListener("blur", () => setCapsLock(false), { signal });
      return () => listeners.abort();
    },
  );
  return capsLock;
}
