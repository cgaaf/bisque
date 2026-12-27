/** Rows whose shelf changes every five. */
export const items = (count) =>
  Array.from({ length: count }, (_, at) => ({
    id: `item-${at}`,
    name: `Item ${at}`,
    shelf: `Shelf ${Math.floor(at / 5)}`,
    count: (at * 7919) % 1000,
  }));
