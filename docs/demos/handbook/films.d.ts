// Generated from films.d.rx by scripts/gen-dts.mjs. Do not edit.
export type FilmPage = { films: string[]; total: number };
export declare function searchFilms(query: string, limit: number): Promise<FilmPage>;
