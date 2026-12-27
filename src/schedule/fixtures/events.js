// Invented people and what each is at. Some names are long enough to take two lines in a narrow cell.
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
export const cellOf = (event) => event.day;
/** `per` events a day and up to three more, always the same for a month. */
export const eventsOf = (month, per) =>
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
/** Events added to the first of December, before the others. */
export const addedEvents = (count) =>
  Array.from({ length: count }, (_, n) => ({
    id: `added${n}`,
    day: "2026-12-01",
    name: "Added",
    time: "00:00",
  }));
/** A last event on the 8th, when there is one. */
export const newEvents = (count) =>
  count > 0 ? [{ id: "new", day: "2026-12-08", name: "New", time: "09:00" }] : [];
/** By one field of a event: `other` is a week later. Each function it makes reads the same. */
export const keyBy = (field) => {
  const by = field === "day" ? 0 : 7;
  return ({ day }) => day.slice(0, 8) + pad(Number(day.slice(8)) + by);
};
/** The first three of each day, and all of one. */
export const firstOf = (events, open) =>
  events.filter(({ id, day }) => day === open || Number(id.split("#")[1]) < 3);
