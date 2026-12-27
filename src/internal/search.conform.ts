// Generated from search.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
type Implementation = typeof import("./impl/search.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type SearchFilter = import("./impl/text-match.ts").TextFilter;
export type MatchPart = import("./impl/search.ts").MatchPart;
export type Checked = [
  Conforms<Implementation["searchItems"], (items: any[], query: string, filter: SearchFilter) => any[]>,
  Conforms<Implementation["matchParts"], (text: string, query: string, filter: SearchFilter) => MatchPart[]>,
];
