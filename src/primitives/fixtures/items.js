// Every tenth row is disabled, the first one included.
export const makeItems = (count) =>
  Array.from({ length: count }, (_, index) => ({
    key: `r${index}`,
    label: `Row-${index}`,
    disabled: index % 10 === 0,
  }));
