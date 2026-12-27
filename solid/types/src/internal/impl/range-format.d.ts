// Generated from src: change that.

export type RangeValue = {
    /** The value clamped to [min, max]; null when there is no finite value (an indeterminate progress bar). */
    clamped: number | null;
    /** Where the value sits in the range, 0 to 100; null when there is no finite value. */
    percent: number | null;
    /** The clamped value formatted with `format`, else as a percentage of the range; "" when there is none. */
    formatted: string;
};
export declare function rangeValue(value: number | null | undefined, min: number, max: number, locale: string | string[] | undefined, format: Intl.NumberFormatOptions | undefined): RangeValue;
