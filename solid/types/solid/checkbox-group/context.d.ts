// Generated from src: change that.

import { type Accessor } from "solid-js";
export type CheckboxGroupContext = {
    value: string[];
    isChecked: (value: string) => boolean;
    allValues: string[];
    disabled: boolean;
    revision: number;
    setChecked: (value: string, checked: boolean) => void;
    pressParent: () => void;
};
export declare const checkboxGroup: import("solid-js").Context<Accessor<CheckboxGroupContext | undefined>>;
