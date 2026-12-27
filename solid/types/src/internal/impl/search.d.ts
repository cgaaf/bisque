// Generated from src: change that.

import type { ListItem } from "./list-data.ts";
import { type TextFilter } from "./text-match.ts";
/** A piece of a text, and whether it is what was searched for. */
export type MatchPart = {
    text: string;
    matched: boolean;
};
/**
 * The items that match `query`, best first, and in the list's order where two match as well. The items are the same
 * objects, and an empty query gives all of them.
 */
export declare function searchItems<T extends ListItem & {
    keywords?: string[];
}>(items: T[], query: string, filter: TextFilter): T[];
/** `text` in pieces, to put what matches `query` in a `<mark>`. */
export declare function matchParts(text: string, query: string, filter: TextFilter): MatchPart[];
