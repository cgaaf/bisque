// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PartProps } from "../types.tsx";
export type LoadMoreHandler = () => void;
export declare function createDebounced(text: Accessor<string>, delay: Accessor<number>): Accessor<string>;
export declare function createLoadMore(enabled: Accessor<boolean>, load: LoadMoreHandler): Accessor<PartProps>;
