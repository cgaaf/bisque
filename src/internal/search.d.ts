// Generated from search.d.rx by scripts/gen-dts.mjs. Do not edit.
export type SearchFilter = import("./impl/text-match.ts").TextFilter;
export type MatchPart = import("./impl/search.ts").MatchPart;
export declare function searchItems(items: any[], query: string, filter: SearchFilter): any[];
export declare function matchParts(text: string, query: string, filter: SearchFilter): MatchPart[];
