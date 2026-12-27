// Generated from token-input.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function createTokenInput(element: HTMLElement | undefined, value: string, onChange: (value: string) => void): void;
export declare function insertToken(element: HTMLElement, token: import("./impl/token-text.ts").Token): void;
export declare function formatToken(token: import("./impl/token-text.ts").Token): string;
export declare function formatTokens(content: (string | import("./impl/token-text.ts").Token)[]): string;
export declare function parseTokens(text: string): (string | import("./impl/token-text.ts").Token)[];
