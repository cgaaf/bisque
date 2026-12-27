const people = [
  "Mira Bell",
  "Otto Lindqvist",
  "Ines Marin",
  "Aldo Reyes",
  "Bea Kim",
  "Pavel Oyelaran",
  "Hannah Ostrowska-Vance",
  "Idris Cole",
  "Rosa Delgado-Whitfield",
  "Theo Anand",
  "Leila Haddad",
  "Jonas Weir",
  "Samir Nasser",
  "Greta Holm",
];
const sites = ["Harbor", "Old Mill", "Ridge clinic", "Airfield"];
const times = ["7 AM to 3 PM", "3 PM to 11 PM", "11 PM to 7 AM"];
/** Made-up shifts for every day of some weeks, a dozen or two a day, always the same. */
export const makeShifts = (weeks) =>
  weeks.flatMap(({ days }) =>
    days
      .filter((day) => !day.outsideMonth)
      .flatMap(({ key, date }) =>
        Array.from({ length: 14 + ((date.day * 7) % 11) }, (_, at) => ({
          id: `${key}/${at}`,
          day: key,
          person: people[(date.day * 5 + at * 3) % people.length],
          site: sites[(date.day + at) % sites.length],
          time: times[at % times.length],
          kind: ["day", "evening", "night"][at % times.length],
        })),
      ),
  );
export const dayOf = (shift) => shift.day;
export const dayKey = (week, weekday) => week.days.find((day) => day.dayOfWeek === weekday.dayOfWeek).key;

/** The same, by person. */
export const makePeople = () =>
  Array.from({ length: 200 }, (_, at) => ({
    id: `p${at}`,
    name: `${people[at % people.length].split(" ")[0]} ${String.fromCharCode(65 + (at % 26))}. ${at + 1}`,
  }));
export const makeDates = () => Array.from({ length: 14 }, (_, at) => ({ id: `d${at}`, day: at + 1 }));
export const makeRoster = () =>
  makePeople().flatMap((person, row) =>
    makeDates().flatMap((date, column) =>
      Array.from({ length: [1, 0, 1, 0, 0, 2, 0][(row * 3 + column) % 7] }, (_, at) => ({
        id: `${person.id}/${date.id}/${at}`,
        cell: `${person.id}/${date.id}`,
        kind: ["day", "evening", "night"][(row + column + at) % 3],
        time: ["7–3", "3–11", "11–7"][(row + column + at) % 3],
      })),
    ),
  );
export const cellOf = (shift) => shift.cell;
export const cellId = (person, date) => `${person.id}/${date.id}`;
