// Content that a `Loading` holds back: its effects run while its elements are still outside the page, where the
// browser refuses to open anything. What is open by then has to open once the content is attached.
import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { createNativeDialog, createNativePopover } from "./native.ts";
import { createToastLayer } from "./toast.ts";

/** An element as a template gives it: it belongs to the template's document until it is attached. */
function held(html: string): HTMLElement {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content.firstElementChild!.cloneNode(true) as HTMLElement;
}

const none = () => undefined;
let dispose = () => {};
const own = (make: () => void) =>
  createRoot((end) => {
    dispose = end;
    make();
  });

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("the toast layer is shown once it is in the page", async () => {
  const el = held(`<div popover="manual"></div>`);
  own(() => createToastLayer(() => el));
  flush();
  document.body.append(el);
  await expect.poll(() => el.matches(":popover-open")).toBe(true);
});

test("so it is in a shadow root", async () => {
  const el = held(`<div popover="manual"></div>`);
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  document.body.append(host);
  own(() => createToastLayer(() => el));
  flush();
  await new Promise(requestAnimationFrame);
  root.append(el);
  await expect.poll(() => el.matches(":popover-open")).toBe(true);
});

test("a dialog that starts open opens once it is in the page", async () => {
  const el = held(`<dialog></dialog>`) as HTMLDialogElement;
  own(() => {
    createNativeDialog(
      () => el,
      () => true,
      () => true,
      () => {},
    );
  });
  flush();
  await Promise.resolve();
  document.body.append(el);
  await expect.poll(() => el.matches(":modal")).toBe(true);
});

test("a popover opens once it is in the page, unless it closed before", async () => {
  const stays = held(`<div popover="auto"></div>`);
  const closes = held(`<div popover="manual"></div>`);
  const [open, setOpen] = createSignal(true);
  own(() => {
    createNativePopover(
      () => stays,
      () => true,
      none,
      () => {},
    );
    createNativePopover(
      () => closes,
      open,
      none,
      () => {},
    );
  });
  flush();
  setOpen(false);
  flush();
  document.body.append(closes, stays);
  await expect.poll(() => stays.matches(":popover-open")).toBe(true);
  expect(closes.matches(":popover-open")).toBe(false);
});

test("a tooltip opens when a menu that closes gives focus back to what it is for", async () => {
  document.body.innerHTML = `<button>Actions</button><div popover="auto"><button>One</button></div><div popover="manual"></div>`;
  const [trigger, menu, tip] = document.body.children as unknown as HTMLElement[];
  const [open, setOpen] = createSignal(false);
  own(() => {
    createNativePopover(
      () => tip,
      open,
      none,
      () => {},
    );
  });
  flush();
  trigger.addEventListener("focus", () => {
    setOpen(true);
    flush();
  });
  trigger.addEventListener("blur", () => {
    setOpen(false);
    flush();
  });
  trigger.focus();
  await expect.poll(() => tip.matches(":popover-open")).toBe(true);
  menu.showPopover();
  menu.querySelector("button")!.focus();
  await expect.poll(() => tip.matches(":popover-open")).toBe(false);
  // The browser gives focus back in the middle of hiding it.
  menu.hidePopover();
  await expect.poll(() => tip.matches(":popover-open")).toBe(true);
});
