// Puts a fixture on the page. The one place in the tests that knows how: the SolidJS version has its own
// (scripts/solid/test/render.ts), and runs every other line of the tests as they are.
import { createApp, flush } from "@reactivescript/runtime";

export type Fixture = (app: unknown) => () => unknown;

/** Renders `fixture` into `root`, and returns what removes it. */
export function render(fixture: Fixture, root: HTMLElement): () => void {
  const app = createApp({ root });
  const dispose = app.mount(fixture(app)) as () => void;
  flush();
  return dispose;
}

export { flush };
