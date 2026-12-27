// Generated from src: change that.

import { type Accessor } from "solid-js";
export type ToggleGroupContext = {
    present: boolean;
    disabled: boolean;
    value: string[];
    isPressed: (value: string) => boolean;
    setPressed: (value: string, pressed: boolean) => void;
};
export declare const toggleGroup: import("solid-js").Context<Accessor<ToggleGroupContext>>;
