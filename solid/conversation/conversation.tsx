// Generated from src/conversation/conversation.rx: change that.

// A conversation that a person reads while it is written. The browser scrolls it and holds the reader's place
// (`overflow-anchor`). This family adds where it is scrolled to: it opens at its end, and what the person asks next goes to
// the top, with room below it for the reply. The reply then grows down the page, and nothing moves under the reader.
import { action, createContext, createMemo, createSignal, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept, createId, createRef } from "../../src/internal/impl/props.ts";
import { focusElement } from "../internal/dom.ts";
import { createConversation } from "../../src/internal/impl/conversation.ts";
import { createKeyTest } from "../../src/internal/impl/shared.ts";
import { type ButtonProps, type DivProps, type PartProps } from "../types.tsx";

export type ConversationContext = {
  // Whether the end of what is said is in view.
  atEnd: boolean;
  // Whether the turn with this id was added last.
  isCurrent: (id: string) => boolean;
  scrollToEnd: () => void;
  focusViewport: () => void;
  setViewport: (element: HTMLElement) => void;
};

export const conversation = createContext<Accessor<ConversationContext>>();

// Holds the viewport and what lies over it.
export function ConversationRoot(props: DivProps) {
  const setViewport = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeViewport(element);
  });
  const focusViewport = action(function* (): Generator<unknown, void, any> {
    focusElement(viewport());
  });
  const [viewport, writeViewport] = createSignal<HTMLElement | undefined>(undefined);
  const [current, atEnd, scrollToEnd] = createConversation(viewport);
  const isCurrent = createKeyTest(createMemo(() => (current() === undefined ? [] : [current()!])));
  const merged = createMemo(() =>
    latest(() => mergeProps({ "data-at-end": atEnd() ? "" : undefined }, props)),
  );
  return (
    <ConversationProvider
      value={createMemo(() => ({
        atEnd: atEnd(),
        isCurrent: isCurrent,
        scrollToEnd: scrollToEnd,
        focusViewport: focusViewport,
        setViewport: setViewport,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </ConversationProvider>
  );
}

export type ConversationViewportProps = {
  // A reply is being written: screen readers wait and read it when it is done. Default: false.
  busy?: boolean;
} & DivProps;

// What scrolls: a log, which screen readers follow. Give it a height, an `overflow` and an `aria-label`. The turns are its
// children.
export function ConversationViewport(props: ConversationViewportProps) {
  const writeElement = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    c().setViewport(element);
  });
  const c = useContext(conversation);
  const setElement = createRef(writeElement);
  const isBusy = createMemo(() => latest(() => props.busy) ?? false);
  const own = createMemo(() => ({
    role: "log",
    tabindex: "0",
    "aria-busy": isBusy() ? "true" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["busy"])));
  return <div {...merged()}>{props.children}</div>;
}

// Spread on the element that holds what a person asked and all that answers it.
export function conversationTurn(c: Accessor<ConversationContext>): Accessor<PartProps> {
  const id = createId("turn");
  const isCurrent = createMemo(() => c().isCurrent(id));
  return createMemo<PartProps>(() => ({
    "data-bisque-turn": id,
    "data-current": isCurrent() ? "" : undefined,
    style: isCurrent() ? { "min-height": "100%" } : undefined,
  }));
}

// What a person asked and all that answers it.
export function ConversationTurn(props: DivProps) {
  const c = useContext(conversation);
  const own = conversationTurn(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

export function conversationScrollButton(c: Accessor<ConversationContext>): Accessor<PartProps> {
  // The button goes away, and what it scrolled takes its focus.
  const press = action(function* (): Generator<unknown, void, any> {
    c().focusViewport();
    c().scrollToEnd();
  });
  const hidden = createMemo(() => c().atEnd);
  return createMemo<PartProps>(() => ({
    type: "button",
    hidden: hidden() ? true : undefined,
    onClick: press,
  }));
}

// Goes to the end. It is hidden while the end is in view.
export function ConversationScrollButton(props: ButtonProps) {
  const c = useContext(conversation);
  const own = conversationScrollButton(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const ConversationProvider = conversation;
