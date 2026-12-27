// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type FieldOptions, type SegmentKind, type KeyedSegment, type PartProps } from "../types.tsx";
export type SegmentedFieldState = {
    text: string;
    segments: KeyedSegment[];
    options: FieldOptions;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    invalid: boolean;
    focused: boolean;
    incomplete: boolean;
    labelledBy: string | undefined;
    describedBy: string | undefined;
    emptyText: string;
    field: FieldContext | undefined;
    input: HTMLElement | undefined;
    setInput: (element: HTMLElement) => void;
    step: (kind: SegmentKind, delta: number) => void;
    jump: (kind: SegmentKind, to: number) => void;
    erase: (kind: SegmentKind) => void;
    type: (kind: SegmentKind, key: string, element: HTMLElement) => void;
    setText: (text: string) => void;
    segmentFocus: (kind: SegmentKind) => void;
    leave: () => void;
    focus: () => void;
};
export declare function segmentedFieldState(value: Accessor<string | undefined>, defaultText: Accessor<string>, options: Accessor<FieldOptions>, disabled: Accessor<boolean>, readOnly: Accessor<boolean>, required: Accessor<boolean>, minText: Accessor<string | undefined>, maxText: Accessor<string | undefined>, labelledBy: Accessor<string | undefined>, emptyText: Accessor<string>, incompleteMessage: Accessor<string>, f: Accessor<FieldContext | undefined>, hidden: Accessor<HTMLInputElement | undefined>, givenInvalid: Accessor<boolean | undefined>, givenDescribedBy: Accessor<string | undefined>, onChange: Accessor<((text: string) => void)>): Accessor<SegmentedFieldState>;
export declare function segmentedFieldRoot(c: Accessor<SegmentedFieldState>): Accessor<PartProps>;
export declare function segmentedFieldInput(c: Accessor<SegmentedFieldState>): Accessor<PartProps>;
export declare function segmentedFieldSegment(c: Accessor<SegmentedFieldState>, segment: Accessor<KeyedSegment>): Accessor<PartProps>;
