import { expect, test } from "vitest";
import { mount } from "./mount.ts";
import bareSource from "../internal/fixtures/date-bare-source.rx";

// ReactiveScript 0.3.1 puts an object seed in a store, whose proxy breaks Temporal's methods. When this test
// fails, the runtime has changed: simplify the holding rule in ../internal/date.d.rx.
test("a source seeded with a Temporal value throws", () => {
  expect(mount(bareSource).container.textContent).toMatch(/^failed: .*incompatible receiver/u);
});
