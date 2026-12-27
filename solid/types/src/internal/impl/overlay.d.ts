// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/** What these need of a popover's state (`PopoverState` in ../popover.rx). */
type PopoverElements = {
    open: boolean;
    trigger: MaybeElement;
    popup: MaybeElement;
};
export type HoverReason = "hover" | "focus" | "press" | "group";
/** A tooltip (or any hover popup) taking part in a delay group. */
type GroupMember = {
    close: () => void;
};
/**
 * Tooltips under one provider: while one is open, or for `timeout` ms after it closed, the next opens without
 * waiting, and opening one closes the other at once.
 */
export type HoverGroup = {
    enter: (member: GroupMember) => void;
    leave: (member: GroupMember) => void;
    isInstant: () => boolean;
};
export declare function createHoverGroup(timeout: Accessor<number>): HoverGroup;
export type HoverOptions = {
    /** Wait before opening when the pointer enters the trigger, in ms. */
    openDelay: number;
    /** Wait before closing when the pointer leaves, in ms. */
    closeDelay: number;
    /** Whether the pointer may move onto the popup (through the safe area) without closing it. */
    hoverablePopup: boolean;
    /** Whether keyboard focus on the trigger opens it, and blur closes it. */
    focus: boolean;
    /** Wait before opening on focus, in ms. */
    focusDelay: number;
    /** Whether pressing the trigger closes the popup. */
    closeOnPress: boolean;
    group: HoverGroup | undefined;
    /**
     * For a trigger that also opens the popup on a press (a `popovertarget` button). The pointer leaving closes only
     * a popup that hover opened, and pressing the trigger while hover has it open keeps it open (the press's own
     * toggle is cancelled) instead of closing it. `closeOnPress` is ignored.
     */
    stickOnPress?: boolean;
};
type Point = [number, number];
/**
 * Whether `point` is on the way from the trigger to the popup: in the triangle from where the pointer left the
 * trigger to the popup's near edge, or in the gap between the two. With no layout (every rect empty) nothing is.
 */
export declare function inSafeArea(point: Point, exit: Point, trigger: DOMRect, popup: DOMRect): boolean;
/**
 * Opens and closes a popup from the pointer and, optionally, keyboard focus on its trigger.
 *
 * While `enabled`: the pointer entering the trigger opens it after `openDelay` (at once in an instant group
 * phase); leaving closes it after `closeDelay`, unless the pointer goes onto the popup, directly or through the
 * safe area, when `hoverablePopup` is set. Touch pointers are ignored. A press on the trigger cancels a pending
 * open, and with `closeOnPress` closes it; only the pointer entering again reopens it.
 * With `focus`, keyboard focus on the trigger opens it after `focusDelay` and focus leaving both trigger and
 * popup closes it. Focus that follows a pointer press, or that doesn't match `:focus-visible`, doesn't open it.
 */
export declare function createHoverIntent(popover: Accessor<PopoverElements>, enabled: () => boolean, options: Accessor<HoverOptions>, onOpenChange: (open: boolean, reason: HoverReason) => void): void;
export type DismissReason = "escape-key" | "outside-press";
/**
 * Escape and a press outside, for a `popover="manual"` popup (tooltip, preview card): the browser closes only an
 * `auto` popover itself, and hover popups can't be `auto` or `hint` yet. While it is open, Escape anywhere and a
 * pointer press outside both trigger and popup call `onDismiss`. Escape is consumed (`preventDefault`), so a
 * popover or dialog the popup sits in stays open; an Escape something else already consumed is left alone.
 */
export declare function createManualDismiss(popover: Accessor<PopoverElements>, onDismiss: (reason: DismissReason) => void): void;
/** What a group needs of a popover's state (`PopoverState` in ../popover.rx). */
type GroupPopover = PopoverElements & {
    popupId: string;
    setOpen: (open: boolean) => void;
    setTrigger: (element: HTMLElement) => void;
};
/**
 * One popup for any number of triggers, which are plain elements in an area with their value in `attribute`: a page
 * with a popup of its own for each of hundreds of them pays for all of those, and one listener finds the trigger just
 * as well. The one a person is about to use becomes the popover's trigger, after which it is as if it were the only one:
 * for "press" before the browser acts on the press, so that its `popovertarget` opens the popup; for "hover" as the
 * pointer or the focus reaches it, which its hover intent, listening only from then on, is told once more.
 *
 * `onValueChange` is called with its value before the popup opens. Returns the `ref` of the area.
 */
export declare function createTriggerGroup(popover: Accessor<GroupPopover>, opens: "press" | "hover", attribute: string, onValueChange: (value: string) => void): (area: HTMLElement) => void;
export {};
