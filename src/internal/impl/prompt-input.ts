// What a prompt input needs besides its form and its textarea (src/prompt-input/prompt-input.rx).
import { createSignal, onCleanup, type Accessor } from "solid-js";

/**
 * Whether a text is on its way, and what sends one. A failure comes with whether the prompt input is still there. The handler starts in a microtask and is waited for here, outside the
 * actions of `.rx`, for the reason `createSubmission` gives (./field.ts): the text field stays live meanwhile.
 */
export function createSending(): [
  Accessor<boolean>,
  (send: (text: string) => unknown, text: string, onError: (error: unknown, here: boolean) => void) => void,
] {
  const [sending, setSending] = createSignal(false);
  let here = true;
  onCleanup(() => {
    here = false;
  });
  const start = (
    send: (text: string) => unknown,
    text: string,
    onError: (error: unknown, here: boolean) => void,
  ) => {
    setSending(true);
    void Promise.resolve()
      .then(() => send(text))
      .then(
        () => void setSending(false),
        (error: unknown) => {
          setSending(false);
          onError(error, here);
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
