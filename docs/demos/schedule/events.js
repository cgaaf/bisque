const titles = [
  "Late jazz",
  "Farmers' market",
  "Kite morning",
  "Choir practice, all voices welcome",
  "Puppet show",
  "Star stories",
  "Long table supper by the river",
  "Bird walk",
  "Open mic",
  "Shadow theatre for the very young",
  "Book swap",
  "Improv",
];
const places = ["Pier", "Old mill", "Library", "Boathouse"];
const kinds = [
  { kind: "outdoors", time: "9 AM" },
  { kind: "food", time: "1 PM" },
  { kind: "music", time: "8 PM" },
];
/** Made-up events for every day of some weeks, a dozen or two a day, always the same. */
export const makeEvents = (weeks) =>
  weeks.flatMap(({ days }) =>
    days
      .filter((day) => !day.outsideMonth)
      .flatMap(({ key, date }) =>
        Array.from({ length: 14 + ((date.day * 7) % 11) }, (_, at) => ({
          id: `${key}/${at}`,
          day: key,
          title: titles[(date.day * 5 + at * 7) % titles.length],
          place: places[(date.day + at) % places.length],
          ...kinds[at % kinds.length],
        })),
      ),
  );
export const dayOf = (event) => event.day;
export const dayKey = (week, weekday) => week.days.find((day) => day.dayOfWeek === weekday.dayOfWeek).key;

/** Bookings of 200 rooms. */
export const makeRooms = () =>
  Array.from({ length: 200 }, (_, at) => ({ id: `r${at}`, name: `Room ${101 + at}` }));
export const makeDates = () => Array.from({ length: 14 }, (_, at) => ({ id: `d${at}`, day: at + 1 }));
export const makeBookings = () =>
  makeRooms().flatMap((room, row) =>
    makeDates().flatMap((date, column) =>
      Array.from({ length: [1, 0, 1, 0, 0, 2, 0][(row * 3 + column) % 7] }, (_, at) => ({
        id: `${room.id}/${date.id}/${at}`,
        cell: `${room.id}/${date.id}`,
        ...kinds[(row + column + at) % kinds.length],
      })),
    ),
  );
export const cellOf = (booking) => booking.cell;
export const cellId = (room, date) => `${room.id}/${date.id}`;
