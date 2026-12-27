// Stands in for src/test/browser.ts and src/test/mount.ts when the tests run on the SolidJS version.
import { flush } from "solid-js";
import { createComponent, render } from "@solidjs/web";
import { getQueriesForElement } from "@testing-library/dom";
const mounted = new Set<() => void>();
export function mountWith(user: () => unknown) {
  return (fixture: any) => {
    const container = document.createElement("div");
    document.body.append(container);
    const dispose = render(() => createComponent(fixture, {}), container) as () => void;
    flush();
    const unmount = () => {
      mounted.delete(unmount);
      dispose();
      container.remove();
    };
    mounted.add(unmount);
    return { ...getQueriesForElement(document.body), container, user: user(), unmount };
  };
}
export function cleanup() {
  for (const unmount of mounted) unmount();
}
