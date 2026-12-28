// What a server would answer each time it is asked: all new objects, for turns written as "a:12 b:4".
export const said = (turns) =>
  turns
    .split(" ")
    .filter(Boolean)
    .map((turn) => {
      const [id, lines] = turn.split(":");
      return { id, replies: [{ lines: Number(lines) }] };
    });

/** The last reply is four lines longer. */
export const grown = (turns) => turns.replace(/\d+$/, (lines) => String(Number(lines) + 4));

/** The last turn has another id, as when the server has given it its own. */
export const renamed = (turns) => turns.replace(/\w+(:\d+)$/, "id$1");
