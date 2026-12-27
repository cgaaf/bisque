// Generated from src/avatar/avatar.rx: change that.

import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  omit,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps } from "../../src/internal/impl/props.ts";
import { createPresence } from "../internal/dom.ts";
import {
  createImageSlot,
  createImageLoadingStatus,
  createDelayPassed,
} from "../../src/internal/impl/image-loading.ts";
import { type SpanProps, type ImageProps, type PartProps } from "../types.tsx";

export type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";

// Where AvatarImage reports how it is loading (../internal/impl/image-loading.ts).
export type AvatarImageSlot = {
  add: (status: any) => void;
  remove: (status: any) => void;
  root: () => HTMLElement | undefined;
  setRoot: (element: HTMLElement) => void;
};

export type AvatarContext = {
  // How the image is doing: the fallback shows until it is "loaded". "idle" while there is no AvatarImage.
  imageLoadingStatus: ImageLoadingStatus;
  // Where AvatarImage reports its status.
  slot: AvatarImageSlot;
};

export const avatar = createContext<Accessor<AvatarContext>>();

export function AvatarRoot(props: SpanProps) {
  // The image's status is kept in TypeScript: an avatar in a `for` row that a new answer removes can't call an
  // action from its cleanup to say its image has gone.
  const [status, slot] = createImageSlot();
  const merged = createMemo(() => latest(() => mergeProps({ ref: slot.setRoot }, props)));
  return (
    <AvatarProvider value={createMemo(() => ({ imageLoadingStatus: status(), slot: slot }))}>
      <span {...merged()}>{props.children}</span>
    </AvatarProvider>
  );
}

export type AvatarImageProps = {
  src?: string;
  srcset?: string;
  crossorigin?: "anonymous" | "use-credentials" | "";
  referrerpolicy?: Exclude<ReferrerPolicy, "">;
  onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
} & Omit<ImageProps, "src" | "srcset" | "crossorigin" | "referrerpolicy">;

// Loads the source off-screen and mounts the <img> only once it has loaded, so a broken image never shows.
// It animates in and out with `data-starting-style` and `data-ending-style`.
export function AvatarImage(props: AvatarImageProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const src = createMemo(() => props.src);
  const srcset = createMemo(() => props.srcset);
  const crossorigin = createMemo(() => props.crossorigin);
  const referrerpolicy = createMemo(() => props.referrerpolicy);
  const onLoadingStatusChange = createMemo(() => props.onLoadingStatusChange);
  const rest = omit(props, "src", "srcset", "crossorigin", "referrerpolicy", "onLoadingStatusChange");
  const c = useContext(avatar);
  const loadMode = createMemo(() => (rest.loading === "lazy" ? "lazy" : "eager"));
  const priority = createMemo(() =>
    rest.fetchpriority === "high" ? "high" : rest.fetchpriority === "low" ? "low" : "auto",
  );
  const sizes = createMemo(() => (rest.sizes ? `${rest.sizes}` : undefined));
  // Not through `latest`: with a missing `src`, Solid 2.0.4 then loses the later changes of what is beside the avatar.
  const status = createImageLoadingStatus(
    src,
    srcset,
    crossorigin,
    referrerpolicy,
    untrack(() => c().slot),
    loadMode,
    priority,
    sizes,
  );
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const [mounted, transition] = createPresence(
    createMemo(() => status() === "loaded"),
    element,
  );
  const own = createMemo(() => ({
    ref: setElement,
    "data-starting-style": transition() === "starting" ? "" : undefined,
    "data-ending-style": transition() === "ending" ? "" : undefined,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  watch(
    () => [status()] as const,
    ([$0]) => {
      if ($0 !== "idle" && onLoadingStatusChange()) {
        onLoadingStatusChange()!($0);
      }
    },
  );
  return (
    <Show when={mounted()}>
      <img
        {...merged()}
        crossorigin={crossorigin()}
        referrerpolicy={referrerpolicy()}
        srcset={srcset()}
        src={src()}
      />
    </Show>
  );
}

export type AvatarFallbackProps = {
  // Milliseconds to wait before showing, so a fast-loading image doesn't flash the fallback first. Default: 0.
  delay?: number;
} & SpanProps;

// Shown while the image hasn't loaded: before it does, when it fails, and when there is no image at all.
export function AvatarFallback(props: AvatarFallbackProps) {
  const rest = omit(props, "delay", "children");
  const c = useContext(avatar);
  const passed = createDelayPassed(
    createMemo(() => latest(() => (props.delay === undefined ? 0 : props.delay))),
  );
  return (
    <Show when={c().imageLoadingStatus !== "loaded" && passed()}>
      <span {...rest}>{props.children}</span>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const AvatarProvider = avatar;
