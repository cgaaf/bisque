// Generated from src: change that.

import { type Accessor } from "solid-js";
export type PreferenceOptions = {
    key: string;
    values: string[];
    defaultValue: string;
    attribute?: string;
};
export type Preference = {
    value: string;
    set: (value: string) => void;
};
export declare function createPreference(options: Accessor<PreferenceOptions>): Accessor<Preference>;
