// Invented people and shifts. Some names are long enough to take two lines in a narrow cell.
const people = [
  "Mira Bell",
  "Otto Lindqvist-Okafor",
  "Ines Marin",
  "Aldo Reyes de la Fuente",
  "Bea Kim",
  "Pavel Oyelaran",
];
const pad = (n) => String(n).padStart(2, "0");
const seven = [0, 1, 2, 3, 4, 5, 6];
export const columns = () => seven;
/** Weeks of a month that starts on its first column. */
export const weeksOf = (month) =>
  Array.from({ length: 5 }, (_, week) => ({
    id: `${month}-w${week}`,
    days: seven.map((column) => `${month}-${pad(week * 7 + column + 1)}`),
  }));
export const cellId = (week, column) => week.days[column];
export const cellOf = (shift) => shift.day;
/** `per` shifts a day and up to three more, always the same for a month. */
export const shiftsOf = (month, per) =>
  weeksOf(month).flatMap(({ days }, week) =>
    days.flatMap((day, column) =>
      Array.from({ length: per === 0 ? 0 : per + ((week * 3 + column) % 4) }, (_, n) => ({
        id: `${day}#${n}`,
        day,
        name: people[(week + column * 5 + n * 7) % people.length],
        time: `${pad((n * 3) % 24)}:00`,
      })),
    ),
  );
/** Shifts added to the first of December, before the others. */
export const addedShifts = (count) =>
  Array.from({ length: count }, (_, n) => ({
    id: `added${n}`,
    day: "2026-12-01",
    name: "Added",
    time: "00:00",
  }));
