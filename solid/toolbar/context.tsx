// Generated from src/toolbar/context.rx: change that.

// Apart from toolbar.rx: a toggle reads it without loading the toolbar's parts.
import { createContext, type Accessor } from "solid-js";

export type ToolbarOrientation = "horizontal" | "vertical";

// `present` is false outside a toolbar: the default lets parts that may sit in one (a toggle group) ask.
export type ToolbarContext = {
  present: boolean;
  disabled: boolean;
  orientation: ToolbarOrientation;
};

export const toolbar = createContext<Accessor<ToolbarContext>>(() => ({
  present: false,
  disabled: false,
  orientation: "horizontal",
}));

export type ToolbarGroupContext = {
  disabled: boolean;
};

export const toolbarGroup = createContext<Accessor<ToolbarGroupContext>>(() => ({ disabled: false }));
