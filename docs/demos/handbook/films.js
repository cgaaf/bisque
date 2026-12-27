// Stands in for a server with 240 films that answers with the first `limit` of those that match.
const FIRST = [
  "The Silent",
  "A Distant",
  "The Last",
  "Beneath the",
  "Return to the",
  "The Glass",
  "Northern",
  "The Paper",
  "A Quiet",
  "The Hidden",
  "Midnight",
  "The Second",
];
const SECOND = [
  "Harbour",
  "Orchard",
  "Station",
  "Garden",
  "River",
  "Letter",
  "Winter",
  "Island",
  "Signal",
  "Lantern",
  "Road",
  "House",
  "Mountain",
  "Tide",
  "Window",
  "Archive",
  "Bridge",
  "Meadow",
  "Forest",
  "Atlas",
];
const FILMS = SECOND.flatMap((second) => FIRST.map((first) => `${first} ${second}`));

export function searchFilms(query, limit) {
  const found = FILMS.filter((film) => film.toLowerCase().includes(query.toLowerCase()));
  return new Promise((resolve) => {
    setTimeout(() => resolve({ films: found.slice(0, limit), total: found.length }), 600);
  });
}
