const stations = ["Harbor", "Old Mill", "Ridge", "Airfield", "Lakeside", "Quarry"];
const start = Date.UTC(1999, 0, 1);

/** A hundred thousand made-up readings, the same on every visit. */
export const makeReadings = () =>
  Array.from({ length: 100_000 }, (_, at) => {
    const day = Math.floor(at / stations.length);
    const season = -Math.cos((day / 365.25) * 2 * Math.PI) * 11;
    const noise = Math.sin(at * 12.9898) * 4;
    const low = 6 + season + noise;
    return {
      id: at + 1,
      station: stations[at % stations.length],
      day: new Date(start + day * 86_400_000).toISOString().slice(0, 10),
      low,
      high: low + 5 + Math.abs(noise),
      rain: Math.max(0, Math.sin(at * 78.233) * 14 - 6),
    };
  });
