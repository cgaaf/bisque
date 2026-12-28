// What a prompt input needs besides its form and its textarea (src/prompt-input/prompt-input.rx).
import { createSignal, onCleanup, type Accessor } from "solid-js";

/**
 * Whether a text is on its way, and what sends one. The handler starts in a microtask and is waited for here, outside the
 * actions of `.rx`, for the reason `createSubmission` gives (./field.ts): the text field stays live meanwhile.
 */
export function createSending(): [
  Accessor<boolean>,
  (send: (text: string) => unknown, text: string, onError: (error: unknown) => void) => void,
] {
  const [sending, setSending] = createSignal(false);
  let live = true;
  onCleanup(() => {
    live = false;
  });
  const start = (send: (text: string) => unknown, text: string, onError: (error: unknown) => void) => {
    setSending(true);
    void Promise.resolve()
      .then(() => send(text))
      .then(
        () => {
          if (live) setSending(false);
        },
        (error: unknown) => {
          if (!live) return reportError(error);
          setSending(false);
          onError(error);
        },
      );
  };
  return [sending, start];
}

/** Whether people use the page by touch first: their keyboard is on the screen, and has no Shift+Enter. */
export function createTouchScreen(): Accessor<boolean> {
  const query = matchMedia("(pointer: coarse)");
  const [touch, setTouch] = createSignal(query.matches);
  const read = () => void setTouch(query.matches);
  query.addEventListener("change", read);
  onCleanup(() => query.removeEventListener("change", read));
  return touch;
}
