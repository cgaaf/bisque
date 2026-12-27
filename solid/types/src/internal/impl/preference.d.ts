// Generated from src: change that.

import { type Accessor } from "solid-js";
export declare const storedValue: (key: Accessor<string>) => Accessor<string | undefined>;
export declare function storeValue(key: string, value: string): void;
/** Puts the value on `<html>`, where every style can read it. */
export declare function setPageAttribute(attribute: string | undefined, value: string): void;
