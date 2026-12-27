// Generated from src: change that.

import { type Accessor } from "solid-js";
export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarContext = {
    present: boolean;
    disabled: boolean;
    orientation: ToolbarOrientation;
};
export declare const toolbar: import("solid-js").Context<Accessor<ToolbarContext>>;
export type ToolbarGroupContext = {
    disabled: boolean;
};
export declare const toolbarGroup: import("solid-js").Context<Accessor<ToolbarGroupContext>>;
