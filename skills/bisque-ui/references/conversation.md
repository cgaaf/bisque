# Conversation

Messages that can be read while the last one is still being written.

Source after `bisque copy`: `<copy>/conversation/conversation.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { ConversationRoot, ConversationViewport, ConversationTurn, ConversationScrollButton } from "./bisque/conversation/conversation.rx"

<ConversationRoot>
  <ConversationViewport aria-label="Conversation" busy={replying}>
    <ConversationTurn>
      <p>A question</p>
      <p>All that answers it</p>
    </ConversationTurn>
  </ConversationViewport>
  <ConversationScrollButton>Go to the end</ConversationScrollButton>
</ConversationRoot>
```

## ConversationRoot

Renders `<div>`. Holds the viewport, and what lies over it. Render it once the conversation is loaded: a first turn that comes into an empty one counts as asked.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-at-end` | Present while the end is in view. |

## ConversationViewport

Renders `<div>`. What scrolls: a `log`, which a keyboard reaches. Give it a height, an `overflow` and an `aria-label`. The turns are its direct children.

Props type: `ConversationViewportProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `busy` | `boolean` | `false` | A reply is being written: a screen reader waits, and reads it when it is done. |

## ConversationTurn

Renders `<div>`. What a person asked and all that answers it. One that is added goes to the top of the view, with room below it for the reply.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-current` | Present on the turn that was added last. It is at least as high as the view. |

## ConversationScrollButton

Renders `<button>`. Goes to the end. It is hidden while the end is in view.

Props type: `ButtonProps`

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `ConversationContext` is `use conversation`.
- `conversationTurn(c: ConversationContext)`: Spread on the element that holds what a person asked and all that answers it.
- `conversationScrollButton(c: ConversationContext)`
