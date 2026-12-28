import { render } from "@solidjs/web";
import { createMemo, createSignal, flush, Show } from "solid-js";
import { expect, test } from "vitest";
import { Button } from "../../../solid/button/button.tsx";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// Solid 2.0.6 threw "Attempting to access a stale value from <Show>" here, and updated nothing after it.
test("a part leaves with the value its props were read from, once the answer without it arrives", async () => {
  const [asked, setAsked] = createSignal(false);
  const list = createMemo(async () => {
    const again = asked();
    await wait(20);
    return again ? [] : [{ name: "draft" }];
  });
  const [busy, setBusy] = createSignal(false);
  const root = document.createElement("div");
  const end = render(
    () => (
      <Show when={list()[0]} fallback="Nothing">
        {(item) => (
          <Button disabled={busy()} title={item().name}>
            Publish
          </Button>
        )}
      </Show>
    ),
    root,
  );
  await wait(40);
  const button = root.querySelector("button")!;
  expect(button.title).toBe("draft");

  setBusy(true);
  setAsked(true);
  flush();
  setBusy(false);
  flush();
  // Until then the screen stays as it was.
  expect(root.contains(button)).toBe(true);
  expect(button.title).toBe("draft");
  expect(button.type).toBe("button");

  await wait(40);
  flush();
  expect(root.textContent).toBe("Nothing");
  end();
});
