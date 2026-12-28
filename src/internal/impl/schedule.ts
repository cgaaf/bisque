// The engine of a schedule: rows of cells that each hold any number of items (the weeks of a month, a person's days),
// of which only what is in view is in the document. `.rx` reaches it through ../schedule.js; the arithmetic is in
// ./schedule-layout.ts.
//
// What it costs goes by what is in view, not by how much there is: items are looked up by cell, and a `ScheduleItem`
// exists only for one that is rendered. After every scroll and change `settle` runs, before the browser paints: it
// renders what is in view, measures what hadn't been, and puts the scroll where nothing that was seen has moved.
//
// When `layout` changes (compact to expanded, say) the rows and items move from where they were to where they are:
// `takeOff` notes the first in the computation that the change reaches before the document does.
import {
  createEffect,
  createMemo,
  createSignal,
  flush,
  latest,
  onCleanup,
  untrack,
  type Accessor,
} from "solid-js";
import { around, scrollerOf } from "./scroller.ts";
import { createOwned } from "./shared.ts";
import {
  Between,
  inGrid,
  Layout,
  Sizes,
  type CellWindow,
  type Grid,
  type RowWindow,
  type Spot,
} from "./schedule-layout.ts";

// oxlint-disable-next-line typescript/no-explicit-any -- the app's own data, which `.rx` can't pass a type for
type Any = any;

/** Whether a box is in view (0), above it or below it. */
const side = (box: Box, view: Box) =>
  box.top + box.height <= view.top ? -1 : box.top >= view.top + view.height ? 1 : 0;

export type ScheduleOptions = {
  /** What each row stands for: a week, a person. Its key is `rowId`, or else its `id` or `key`. */
  rows: readonly Any[];
  /** What each column stands for: a weekday, a date. */
  columns: readonly Any[];
  /** Everything there is to show, in the order it has within a cell. Its key is `itemId`, or else its `id` or `key`. */
  items: readonly Any[];
  /** The key of the cell where a row and a column meet, such as a date. No two cells may have the same. */
  cellId: (row: Any, column: Any) => string;
  /** The key of the cell an item is in, or of each, when it is in several. */
  cellOf: (item: Any) => string | readonly string[];
  rowId?: (row: Any) => string;
  itemId?: (item: Any) => string;
  /** A name for how items are drawn now, such as "compact". Items have other heights in another layout, and move to
   * their new places when it changes. */
  layout?: string;
};

type Room = { "padding-block": string };

export type Schedule = {
  /** The rows to render: those in view and a few around them. */
  readonly rows: ScheduleRow[];
  /** The columns, as given. */
  readonly columns: readonly Any[];
  /** How many rows there are, rendered or not. */
  readonly rowCount: number;
  /** The style that keeps the room of the rows left out before and after them. */
  readonly room: Room & { "transition-property": string };
  /** For the element the rows are in. */
  ref: (body: HTMLElement) => void;
  /** Scrolls just far enough to show an item, or the top of a row. */
  scrollTo: (to: { row: string; item?: string }) => void;
};

export type ScheduleRow = {
  readonly id: string;
  /** Its place among all rows, from 0. */
  readonly index: number;
  /** The app's own row. */
  readonly data: Any;
  readonly cells: ScheduleCell[];
};

export type ScheduleCell = {
  readonly id: string;
  /** Its column's place, from 0, and the app's own column. */
  readonly index: number;
  readonly column: Any;
  readonly row: ScheduleRow;
  /** How many items it holds, and those to render. */
  readonly count: number;
  readonly items: ScheduleItem[];
  /** The style that keeps the room of the items left out before and after them. */
  readonly room: Room;
};

export type ScheduleItem = {
  readonly id: string;
  /** The app's own item. */
  readonly data: Any;
  readonly cell: ScheduleCell;
};

/** Pixels rendered beyond each edge of the view: what a scroll shows before the next frame. */
const OVERSCAN = 300;
/** What an item is reckoned to be high until the first ones have been measured. */
const FIRST_GUESS = 64;
/** More rounds than it takes to measure what comes into view, in case heights never settle. */
const ROUNDS = 20;

type Data = Grid & {
  rowData: readonly Any[];
  columns: readonly Any[];
  rowAt: Map<string, number>;
  byId: Map<string, Any>;
};
/** An item or a row that is seen, and how far down the view. */
type Seen = { row: string; cell?: string; item?: string; y: number };
type Box = { top: number; height: number };
/** What an animation goes from: where everything was, against the top of the rows, and what of it was in view. */
type Start = { layout: Layout; top: number; view: Box; anchor?: Seen };
type Flight = Start & { gone: Set<string>; scrolled: number; clock: Animation; easing: string };

const keyOf = (value: Any, at: number) => String(value?.id ?? value?.key ?? at);
const itemsOf = (cell: Element) => cell.querySelectorAll<HTMLElement>(":scope > [data-item]");
const seconds = (text: string) => Number.parseFloat(text) * (text.trim().endsWith("ms") ? 1 : 1000) || 0;
/** The first of a list such as `ease, cubic-bezier(0, 0, 1, 1)`. */
const firstOf = (list: string) => /^(?:[^,(]|\([^)]*\))+/.exec(list)?.[0] ?? "ease";
const sameList = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((each, at) => each === b[at]);
const sameCell = (a: CellWindow, b: CellWindow) =>
  a.start === b.start && a.end === b.end && a.kept === b.kept && a.before === b.before && a.after === b.after;
const sameRow = (a: RowWindow, b: RowWindow) =>
  a.row === b.row &&
  a.cells.length === b.cells.length &&
  a.cells.every((cell, at) => sameCell(cell, b.cells[at]));
/** Whether two are of the same things in the same places. */
const sameData = (a: Data, b: Data) =>
  sameList(a.rows, b.rows) &&
  sameList(a.rowData, b.rowData) &&
  sameList(a.columns, b.columns) &&
  a.byId.size === b.byId.size &&
  [...a.byId].every(([id, item]) => b.byId.get(id) === item) &&
  a.rows.every((_, row) => {
    const cells = a.cells(row);
    return sameList(cells, b.cells(row)) && cells.every((cell) => sameList(a.items(cell), b.items(cell)));
  });

/** The same object for the same room, so that nothing is written again. */
const makeRoom = () => {
  let last: Room = { "padding-block": "0px 0px" };
  return ({ before, after }: { before: number; after: number }): Room => {
    const text = `${before}px ${after}px`;
    return last["padding-block"] === text ? last : (last = { "padding-block": text });
  };
};

export function createSchedule(input: Accessor<ScheduleOptions>): Schedule {
  const owned = createOwned();
  // As a table's: under this owner, idle until read, and not held up by what the app is still saving.
  const memo = <T>(compute: () => T, equals?: (a: T, b: T) => boolean): Accessor<T> =>
    owned(() => createMemo(() => latest(compute), equals ? { lazy: true, equals } : { lazy: true }));
  const option = <K extends keyof ScheduleOptions>(name: K) => memo(() => input()[name]);
  const options = {
    rows: option("rows"),
    columns: option("columns"),
    items: option("items"),
    cellId: option("cellId"),
    cellOf: option("cellOf"),
    rowId: option("rowId"),
    itemId: option("itemId"),
    layout: option("layout"),
  };
  const [body, setBody] = createSignal<HTMLElement | undefined>(undefined);
  // Before there is a page to look at, the first screen of it.
  const [view, setView] = createSignal(
    { top: 0, height: globalThis.innerHeight ?? 0 },
    { equals: (a, b) => a.top === b.top && a.height === b.height },
  );
  const [measured, setMeasured] = createSignal(0);
  // The item the arrow keys go from. It stays in the document, or the keyboard would lose its place, and a popup that
  // it opened would lose what it is anchored to.
  const [active, setActive] = createSignal<{ row: string; cell: string; item: string } | undefined>(
    undefined,
  );

  // ---- What there is, and where ------------------------------------------------------------------------------
  const layouts = new Map<string, Sizes>();
  let known: Data | undefined;
  // Functions written where the options are are new ones each time those are read. What they give is mostly the same.
  const data = memo((): Data => {
    const rowData = options.rows() ?? [];
    const columns = options.columns() ?? [];
    const cellId = options.cellId();
    const cellOf = options.cellOf();
    const itemId = options.itemId() ?? keyOf;
    const rows = rowData.map(options.rowId() ?? keyOf);
    const inCells = new Map<string, string[]>();
    const byId = new Map<string, Any>();
    (options.items() ?? []).forEach((item, at) => {
      const id = itemId(item, at);
      const cells = cellOf(item);
      // What is another item now may have another height.
      const changed = known !== undefined && known.byId.get(id) !== item;
      byId.set(id, item);
      for (const cell of typeof cells === "string" ? [cells] : cells) {
        const list = inCells.get(cell);
        if (list) list.push(id);
        else inCells.set(cell, [id]);
        if (changed) for (const sizes of layouts.values()) sizes.heights.delete(Sizes.key(cell, id));
      }
    });
    const rowCells: string[][] = [];
    const none: string[] = [];
    return (known = {
      rows,
      rowData,
      columns,
      byId,
      rowAt: new Map(rows.map((id, at) => [id, at])),
      cells: (row) => (rowCells[row] ??= columns.map((column) => cellId(rowData[row], column))),
      items: (cell) => inCells.get(cell) ?? none,
    });
  }, sameData);
  let last: string | undefined;
  let start: Start | undefined;
  let flight: Flight | undefined;
  const sizes = memo(() => {
    const name = options.layout() ?? "";
    if (last !== undefined && last !== name) start = untrack(takeOff);
    let found = layouts.get(name);
    if (!found) layouts.set(name, (found = new Sizes(layouts.get(last ?? "")?.estimate ?? FIRST_GUESS)));
    last = name;
    return found;
  });
  const layout = memo(() => new Layout(data(), sizes()));

  const spotOf = (of: { row: string; cell?: string; item?: string } | undefined): Spot | undefined => {
    const { rowAt, items } = data();
    const row = of && rowAt.get(of.row);
    if (row === undefined || of?.cell === undefined || of.item === undefined) return undefined;
    const index = data().cells(row).includes(of.cell) ? items(of.cell).indexOf(of.item) : -1;
    return index < 0 ? undefined : { row, cell: of.cell, index };
  };
  const shown = memo(
    () => {
      measured();
      const now = layout();
      const from = start ?? flight;
      // What is on its way out of view, that is still there.
      const held = from && inGrid(from.layout.window(from.view, 0), from.layout.grid, now.grid);
      return { layout: now, ...now.window(view(), OVERSCAN, { kept: spotOf(active()), held }) };
    },
    (a, b) =>
      a.layout === b.layout &&
      a.before === b.before &&
      a.after === b.after &&
      a.rows.length === b.rows.length &&
      a.rows.every((row, at) => sameRow(row, b.rows[at])),
  );

  // ---- The objects an app renders ----------------------------------------------------------------------------
  const makeCell = (row: ScheduleRow, id: string, index: number, own: Accessor<RowWindow>): ScheduleCell => {
    const room = makeRoom();
    let list: ScheduleItem[] = [];
    const makeItem = (item: string): ScheduleItem => {
      let value: Any;
      return {
        id: item,
        cell,
        get data() {
          // An item that has just been taken away is read once more, as it was.
          return (value = data().byId.get(item) ?? value);
        },
      };
    };
    const window = () => own().cells[index];
    const cell: ScheduleCell = {
      id,
      index,
      row,
      get column() {
        return data().columns[index];
      },
      get count() {
        return data().items(id).length;
      },
      get items() {
        const { start: from, end, kept } = window();
        const all = data().items(id);
        const ids = all.slice(from, end);
        if (kept >= 0) ids.splice(kept < from ? 0 : ids.length, 0, all[kept]);
        const before = new Map(list.map((item) => [item.id, item]));
        const next = ids.map((each) => before.get(each) ?? makeItem(each));
        return sameList(next, list) ? list : (list = next);
      },
      get room() {
        return room(window());
      },
    };
    return cell;
  };
  const makeRow = (id: string): ScheduleRow => {
    let index = 0;
    let value: Any;
    const place = () => (index = data().rowAt.get(id) ?? index);
    const own = memo<RowWindow>((): RowWindow => {
      const at = place();
      // A row that has just been left out is read once more, as it was.
      return shown().rows.find(({ row: each }) => each === at) ?? latestOwn!;
    }, sameRow);
    let latestOwn: RowWindow | undefined;
    const window = () => (latestOwn = own());
    let cells: ScheduleCell[] = [];
    const list = memo(
      () => {
        const before = new Map(cells.map((cell) => [cell.id, cell]));
        return (cells = data()
          .cells(place())
          .map((cell, at) => {
            const now = before.get(cell);
            return now?.index === at ? now : makeCell(row, cell, at, window);
          }));
      },
      sameList as (a: ScheduleCell[], b: ScheduleCell[]) => boolean,
    );
    const row: ScheduleRow = {
      id,
      get index() {
        return place();
      },
      get data() {
        return (value = data().rowData[place()] ?? value);
      },
      get cells() {
        return list();
      },
    };
    return row;
  };
  let made = new Map<string, ScheduleRow>();
  const rows = memo(
    () => {
      const ids = shown().rows.map(({ row }) => data().rows[row]);
      made = new Map(ids.map((id) => [id, made.get(id) ?? makeRow(id)]));
      return [...made.values()];
    },
    sameList as (a: ScheduleRow[], b: ScheduleRow[]) => boolean,
  );

  // ---- The page ----------------------------------------------------------------------------------------------
  let element: HTMLElement | undefined;
  /** What `shown` was when the document was last written, and when it was last measured. */
  let drawn: ReturnType<typeof shown> | undefined;
  let settled: unknown;
  let settledLayout: Layout | undefined;
  let seen: Seen | undefined;
  let scrolledTo = 0;
  let stop: HTMLElement | undefined;
  const moving = new Set<Animation>();

  /** How large it is drawn just now: smaller than it is laid out in a dialog that is still growing, say. */
  const scaleNow = () => {
    const { offsetHeight } = element!;
    const { height } = element!.getBoundingClientRect();
    return Math.abs(height - offsetHeight) < 1 ? 1 : height / offsetHeight;
  };
  /** What scrolls the rows, the height of the view, and where the rows start from its top edge: as laid out. */
  const sight = () => {
    const scroller = scrollerOf(element!);
    const scale = scaleNow();
    const edge = scroller ? scroller.getBoundingClientRect().top / scale + scroller.clientTop : 0;
    return {
      scroller,
      height: scroller?.clientHeight ?? innerHeight / (scale || 1),
      at: scale ? element!.getBoundingClientRect().top / scale - edge : -(scroller?.scrollTop ?? 0),
    };
  };
  /** How far the person or the app has scrolled since the last look, which the browser may not have told of yet. */
  const scrolled = () => {
    const { scrollTop, scrollHeight, clientHeight } = sight().scroller ?? document.documentElement;
    const by = scrollTop - scrolledTo;
    // At the end, and less far than it was: the rows became shorter.
    return by < 0 && scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 1 ? 0 : by;
  };
  const find = ({ row, cell, item }: { row: string; cell?: string; item?: string }): HTMLElement | null => {
    const line = element!.querySelector<HTMLElement>(`:scope > [data-row="${CSS.escape(row)}"]`);
    if (!line || cell === undefined || item === undefined) return line;
    return line.querySelector(`[data-items="${CSS.escape(cell)}"] > [data-item="${CSS.escape(item)}"]`);
  };
  /** Every item that is rendered where it belongs, and not only kept. */
  const rendered = function* (): Generator<{ item: HTMLElement; spot: Spot; of: Omit<Seen, "y"> }> {
    if (!drawn) return;
    const { rows: ids, cells, items } = drawn.layout.grid;
    const own = new Map(drawn.rows.map((each) => [ids[each.row], each]));
    for (const line of element!.children) {
      const row = line.getAttribute("data-row");
      const at = row === null ? undefined : own.get(row);
      if (row === null || !at) continue;
      for (const stack of line.querySelectorAll("[data-items]")) {
        const cell = stack.getAttribute("data-items")!;
        const { start: from, end, kept } = at.cells[cells(at.row).indexOf(cell)];
        let index = kept >= 0 && kept < from ? from - 1 : from;
        for (const item of itemsOf(stack)) {
          const spot = { row: at.row, cell, index: index++ };
          if (spot.index >= from && spot.index < end)
            yield { item, spot, of: { row, cell, item: items(cell)[spot.index] } };
        }
      }
    }
  };
  /** Where an item or a row is on the page: by the arithmetic, which a movement under way doesn't disturb. */
  const placeOf = (of: Omit<Seen, "y">, on: Layout): Box | undefined => {
    const { rows: ids, cells, items } = on.grid;
    const row = ids.indexOf(of.row);
    if (row < 0) return undefined;
    const { at } = sight();
    if (of.cell === undefined) return { top: at + on.tops[row], height: 0 };
    const index = cells(row).includes(of.cell) ? items(of.cell).indexOf(of.item!) : -1;
    if (index < 0) return undefined;
    const { top, height } = on.place({ row, cell: of.cell, index });
    return { top: at + top, height };
  };
  /** The first thing in view, which is to stay where it is: none while the top of the rows is, which should. */
  const look = (): Seen | undefined => {
    if (!element || !drawn) return undefined;
    const { at, height } = sight();
    if (at >= 0) return undefined;
    const on = drawn.layout;
    for (const { row, cells } of drawn.rows) {
      const [from, to] = [at + on.tops[row], at + on.tops[row + 1]];
      if (to <= 0 || from >= height) continue;
      if (from >= 0) return { row: on.grid.rows[row], y: from };
      for (const [column, { start: first, end }] of cells.entries()) {
        const cell = on.grid.cells(row)[column];
        for (let index = first; index < end; index++) {
          const place = on.place({ row, cell, index });
          const y = at + place.top;
          if (y + place.height > 0 && y < height)
            return { row: on.grid.rows[row], cell, item: on.grid.items(cell)[index], y };
        }
      }
    }
    return undefined;
  };
  /** Not in a panel that is closed, where nothing has a height. */
  const isLaidOut = (now = element): now is HTMLElement => now !== undefined && now.clientWidth > 0;
  /** Takes the heights of what is rendered. True when one wasn't known. */
  const measure = (): boolean => {
    const now = untrack(layout);
    const { sizes: into, grid } = now;
    const { rowAt } = untrack(data);
    const scale = scaleNow();
    // Not drawn at all yet, it has only its whole pixels.
    const boxOf = (each: HTMLElement): Box => {
      if (scale === 0) return { top: 0, height: each.offsetHeight };
      const { top, height } = each.getBoundingClientRect();
      return { top: top / scale, height: height / scale };
    };
    let changed = false;
    const set = (map: Map<string, number>, key: string, value: number) => {
      if (Math.abs((map.get(key) ?? -9) - value) < 0.05) return;
      map.set(key, value);
      changed = true;
    };
    const lines = ([...element!.children] as HTMLElement[]).flatMap((line) => {
      const id = line.getAttribute("data-row");
      const row = id === null ? undefined : rowAt.get(id);
      return row === undefined ? [] : { id: id!, row, box: boxOf(line), line };
    });
    into.rowGap = Number.parseFloat(getComputedStyle(element!).rowGap) || 0;
    let [sum, count] = [0, 0];
    for (const { line, box } of lines)
      for (const stack of line.querySelectorAll<HTMLElement>("[data-items]")) {
        const cell = stack.getAttribute("data-items")!;
        if (grid.items(cell).length === 0) continue;
        if (count === 0) into.gap = Number.parseFloat(getComputedStyle(stack).rowGap) || 0;
        into.head = boxOf(stack).top - box.top;
        set(into.heads, cell, into.head);
        for (const item of itemsOf(stack)) {
          const { height } = boxOf(item);
          set(into.heights, Sizes.key(cell, item.getAttribute("data-item")!), height);
          sum += height;
          count++;
        }
      }
    // From the first ones on, one estimate: with another each time, the scrollbar would never rest.
    if (into.feet.size === 0 && count > 0) into.estimate = sum / count;
    now.forget();
    for (const { id, row, box } of lines) {
      const foot = Math.max(0, box.height - now.content(row));
      set(into.feet, id, foot);
      into.foot = Math.min(into.foot, foot);
      into.lowest = into.lowest === 0 ? box.height : Math.min(into.lowest, box.height);
    }
    now.forget();
    return changed;
  };
  /** Renders and measures until all that is in view is there, with `anchor` where it was. */
  const settle = (anchor: Seen | undefined) => {
    if (!isLaidOut(element)) return;
    if (flight) {
      // Where everything was goes along with the scroll.
      const by = scrolled();
      flight.top -= by;
      flight.view = { ...flight.view, top: flight.view.top + by };
      flight.scrolled += by;
      // Far from there, what goes past was in view neither before nor after, and isn't rendered.
      if (Math.abs(flight.scrolled) > flight.view.height / 2) stopMoving();
    }
    for (let round = 0; round < ROUNDS; round++) {
      const { scroller, height, at } = sight();
      setView({ top: -at, height });
      flush();
      const now = untrack(shown);
      if (now === settled) break;
      if (measure()) {
        setMeasured((count) => count + 1);
        flush();
      }
      settled = now;
      const place = anchor && placeOf(anchor, now.layout);
      const moved = place ? place.top - anchor.y : 0;
      if (Math.abs(moved) >= 0.5) (scroller ?? window).scrollBy({ top: moved, behavior: "instant" });
    }
    if (flight) join(flight);
    settledLayout = untrack(layout);
    seen = look();
    scrolledTo = (sight().scroller ?? document.documentElement).scrollTop;
    // One stop for the Tab key: the active item, or the first one in view.
    const now = untrack(active);
    const next =
      (now && find(now)) ??
      (seen?.item === undefined ? undefined : find(seen)) ??
      element.querySelector("[data-item]");
    if (next === stop && stop?.tabIndex === 0) return;
    if (stop) stop.tabIndex = -1;
    stop = next ?? undefined;
    if (stop) stop.tabIndex = 0;
  };

  const resettle = () => settle(look());

  // ---- Moving from one layout to another ---------------------------------------------------------------------
  // All move at one pace and in straight lines, so what is out of view on the same side before and after is so on the way
  // too, and it is enough to render what is in view at either end.
  /** Where everything is as the layout changes, which may be on the way. */
  function takeOff(): Start | undefined {
    // Changed twice before it could move: still from where it was.
    if (!element || !settledLayout || start || !isLaidOut(element)) return start;
    const { scroller, height, at } = sight();
    // What the person is at stays where it is, or else the first thing in view.
    const now = untrack(active);
    const box = now && placeOf(now, settledLayout);
    const anchor = box && box.top + box.height > 0 && box.top < height ? { ...now, y: box.top } : look();
    // It has just been scrolled to where nothing has been drawn yet: that comes from nowhere.
    if (!anchor && at < 0) return undefined;
    scrolledTo = (scroller ?? document.documentElement).scrollTop;
    let from = { layout: settledLayout, top: at };
    if (flight) {
      const done = flight.clock.effect?.getComputedTiming().progress ?? 1;
      from = {
        layout: new Between(flight.layout, settledLayout, done),
        top: flight.top + (at - flight.top) * done,
      };
    }
    return { ...from, view: { top: -from.top, height }, anchor };
  }
  const stopMoving = () => {
    for (const animation of moving) animation.cancel();
    moving.clear();
    flight = undefined;
  };
  const land = (which: Flight) => {
    if (flight !== which) return;
    stopMoving();
    setMeasured((count) => count + 1);
    resettle();
  };
  const depart = (from: Start, jumped: boolean) => {
    const { transitionDuration, transitionTimingFunction } = getComputedStyle(element!);
    const easing = firstOf(transitionTimingFunction);
    stopMoving();
    const duration = seconds(transitionDuration);
    if (duration === 0 || jumped) {
      setMeasured((count) => count + 1);
      return resettle();
    }
    // Only for its time, by which all the others go.
    const clock = element!.animate([], { duration, easing });
    const next: Flight = { ...from, gone: new Set(), scrolled: 0, clock, easing };
    flight = next;
    clock.onfinish = () => land(next);
    // It starts with a frame that is still to come. What joins before that would start with a later one.
    void clock.ready.then(() => {
      if (flight === next) for (const animation of moving) animation.startTime = clock.startTime;
    });
    join(next);
  };
  /** Sets off each row and item that has come to be rendered, from where it was. */
  const join = ({ layout: from, top, view: seenThen, gone, clock, easing }: Flight) => {
    const to = untrack(layout);
    const { rows: ids } = to.grid;
    // What the app changed besides may have given them other places in the lists.
    const same = from.grid === to.grid;
    const oldRow = (row: number) => (same ? row : from.grid.rows.indexOf(ids[row]));
    const oldSpot = ({ row, cell, index }: Spot, item: string): Spot => ({
      row: oldRow(row),
      cell,
      index: same ? index : from.grid.items(cell).indexOf(item),
    });
    const { height, at } = sight();
    const shift = top - at;
    const then = { top: shift + seenThen.top, height: seenThen.height };
    const now = { top: -at, height };
    const timing = { duration: Number(clock.effect!.getTiming().duration), easing };
    const move = (target: HTMLElement, frames: Keyframe[], pseudoElement?: string) => {
      const animation = target.animate(frames, { ...timing, pseudoElement });
      if (clock.startTime !== null) animation.startTime = clock.startTime;
      moving.add(animation);
    };
    /** From its old box to its new one; for an item, less what its row moves it. */
    const go = (target: HTMLElement, key: string, old: Box, is: Box, less: number) => {
      if (gone.has(key)) return;
      const was = { top: old.top + shift, height: old.height };
      // One that is on the same side of the view all along can stay where its row takes it, if that is there too. A
      // scroll may change that.
      const [before, after, carried] = [
        side(was, then),
        side(is, now),
        side({ ...is, top: is.top + less }, now),
      ];
      if (before !== 0 && before === after && carried === after) return;
      gone.add(key);
      const by = was.top - is.top - less;
      if (Math.abs(by) >= 0.1)
        // Nothing here has a `flood-opacity` to show. But for its sake Chrome draws the move with the page, in step with
        // the heights below: alone, the move goes on while the page is busy, and leaves gaps.
        move(target, [
          { translate: `0 ${by}px`, floodOpacity: 0 },
          { translate: "0 0", floodOpacity: 1 },
        ]);
      return is.height - was.height;
    };
    for (const line of element!.children) {
      const row = untrack(data).rowAt.get(line.getAttribute("data-row") ?? "");
      if (row === undefined) continue;
      const old = oldRow(row);
      if (old < 0) continue;
      const taller = go(line as HTMLElement, `row ${ids[row]}`, from.row(old), to.row(row), 0);
      if (taller)
        for (const cell of line.querySelectorAll<HTMLElement>("[data-cell]"))
          move(cell, [{ bottom: `${taller}px`, composite: "add", offset: 0 }], "::before");
    }
    for (const { item, spot, of } of rendered()) {
      const key = Sizes.key(spot.cell, of.item!);
      const old = oldSpot(spot, of.item!);
      if (old.row < 0 || old.index < 0) continue;
      // Its row moves it too, if that has set off.
      const less = gone.has(`row ${of.row}`) ? from.tops[old.row] + shift - to.tops[spot.row] : 0;
      const taller = go(item, key, from.place(old), to.place(spot), less);
      if (!taller) continue;
      // What it is drawn on grows or shrinks with it, where that is its `::before`; what it holds isn't seen before
      // there is room for it.
      if (taller < 0) move(item, [{ bottom: `${taller}px`, composite: "add", offset: 0 }], "::before");
      else {
        const round = `round ${getComputedStyle(item).borderRadius}`;
        move(item, [
          { clipPath: `inset(0 0 ${taller}px 0 ${round})` },
          { clipPath: `inset(0 0 0px 0 ${round})` },
        ]);
      }
    }
  };

  // ---- The keyboard ------------------------------------------------------------------------------------------
  /** The item of a cell that is nearest to a height in the rows. */
  const nearest = (row: number, cell: string, y: number): Spot => {
    const now = untrack(layout);
    const count = now.grid.items(cell).length;
    let index = 0;
    while (index + 1 < count && now.place({ row, cell, index: index + 1 }).top <= y) index++;
    return { row, cell, index };
  };
  /** The first cell with items on the way from one, `down` and `across` at a time. */
  const filled = (
    row: number,
    column: number,
    down: number,
    across: number,
  ): [number, string] | undefined => {
    const { rows: all, cells, items, columns } = untrack(data);
    for (
      ;
      row >= 0 && row < all.length && column >= 0 && column < columns.length;
      row += down, column += across
    ) {
      const cell = cells(row)[column];
      if (items(cell).length > 0) return [row, cell];
    }
    return undefined;
  };
  const destination = (from: Spot, event: KeyboardEvent, forwards: 1 | -1): Spot | undefined => {
    const now = untrack(layout);
    const { rows: all, cells, items, columns } = untrack(data);
    const column = cells(from.row).indexOf(from.cell);
    const end = columns.length - 1;
    const { top } = now.place(from);
    const inCell = (found: [number, string] | undefined, at?: "last") =>
      found && { row: found[0], cell: found[1], index: at ? items(found[1]).length - 1 : 0 };
    const beside = (across: number) => {
      const found = filled(from.row, column + across, 0, across);
      return found && nearest(...found, top);
    };
    /** The end of the column that a page's height leads to. */
    const page = (down: 1 | -1) => {
      const y = top + down * untrack(view).height;
      let at = from;
      for (;;) {
        const next: Spot | undefined =
          down > 0
            ? at.index + 1 < items(at.cell).length
              ? { ...at, index: at.index + 1 }
              : inCell(filled(at.row + 1, column, 1, 0))
            : at.index > 0
              ? { ...at, index: at.index - 1 }
              : inCell(filled(at.row - 1, column, -1, 0), "last");
        if (!next) return at;
        const past = (now.place(next).top - y) * down > 0;
        if (past && at !== from) return at;
        at = next;
        if (past) return at;
      }
    };
    const whole = event.ctrlKey || event.metaKey;
    switch (event.key) {
      case "ArrowDown":
        return from.index + 1 < items(from.cell).length
          ? { ...from, index: from.index + 1 }
          : inCell(filled(from.row + 1, column, 1, 0));
      case "ArrowUp":
        return from.index > 0
          ? { ...from, index: from.index - 1 }
          : inCell(filled(from.row - 1, column, -1, 0), "last");
      case "ArrowRight":
        return beside(forwards);
      case "ArrowLeft":
        return beside(-forwards);
      case "PageDown":
        return page(1);
      case "PageUp":
        return page(-1);
      case "Home":
        for (let row = whole ? 0 : from.row; row <= from.row; row++) {
          const found = inCell(filled(row, 0, 0, 1));
          if (found) return found;
        }
        return undefined;
      case "End":
        for (let row = whole ? all.length - 1 : from.row; row >= from.row; row--) {
          const found = filled(row, end, 0, -1);
          if (found) return inCell(found, whole ? "last" : undefined);
        }
        return undefined;
      default:
        return undefined;
    }
  };
  /** Scrolls to what may never have been rendered: near by the arithmetic, then, once measured, to the pixel. */
  const reveal = (row: number, spot: Spot | undefined): HTMLElement | null => {
    const { rows: ids, items } = untrack(data);
    const of = { row: ids[row], cell: spot?.cell, item: spot && items(spot.cell)[spot.index] };
    for (let round = 0; round < 4; round++) {
      const { scroller, height, at } = sight();
      const now = untrack(layout);
      const place = spot ? now.place(spot) : { top: now.tops[row], height: 1 };
      const y = at + place.top;
      if (y >= 0 && y + place.height <= height) break;
      const by = y < 0 ? y : Math.min(y, y + place.height - height);
      (scroller ?? window).scrollBy({ top: by, behavior: "instant" });
      settle(undefined);
    }
    const target = find(of);
    target?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    resettle();
    return target;
  };
  /** Where the app wants to go, until there is something to scroll. */
  let wanted: { row: string; item?: string } | undefined;
  const goThere = () => {
    if (!wanted || !isLaidOut()) return;
    const { row, item } = wanted;
    wanted = undefined;
    // What the app has just added is there too.
    flush();
    // What moves would come from where the person was, which is somewhere else.
    if (start || flight) {
      start = undefined;
      stopMoving();
      setMeasured((count) => count + 1);
    }
    const now = untrack(data);
    const at = now.rowAt.get(row);
    if (at === undefined) return;
    const cell =
      item === undefined ? undefined : now.cells(at).find((each) => now.items(each).includes(item));
    const index = cell === undefined ? -1 : now.items(cell).indexOf(item!);
    reveal(at, cell === undefined ? undefined : { row: at, cell, index });
  };
  const activate = (target: EventTarget | null): Spot | undefined => {
    const item = (target as Element | null)?.closest("[data-item]");
    const cell = item?.closest("[data-items]")?.getAttribute("data-items");
    const row = item?.closest("[data-row]")?.getAttribute("data-row");
    if (!item || cell == null || row == null) return undefined;
    const next = { row, cell, item: item.getAttribute("data-item")! };
    setActive((now) => (now && now.row === row && now.cell === cell && now.item === next.item ? now : next));
    return untrack(() => spotOf(next));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as Element;
    // A control in an item has its own keys.
    if (event.defaultPrevented || !target.matches("[data-item]")) return;
    // The browser's own, such as Alt and Left to go back.
    if (event.altKey || ((event.ctrlKey || event.metaKey) && event.key !== "Home" && event.key !== "End"))
      return;
    const from = activate(target);
    const to = from && destination(from, event, target.matches(":dir(rtl)") ? -1 : 1);
    if (!to) return;
    event.preventDefault();
    const { rows: ids, items } = untrack(data);
    setActive({ row: ids[to.row], cell: to.cell, item: items(to.cell)[to.index] });
    flush();
    reveal(to.row, to)?.focus({ preventScroll: true });
  };

  // ---- Listening ---------------------------------------------------------------------------------------------
  const follow = (now: HTMLElement) => {
    element = now;
    const done = new AbortController();
    const { signal } = done;
    const above = around(now);
    for (const each of [document, ...above])
      each.addEventListener("scroll", resettle, { passive: true, signal });
    // An item that gets another height changes its cell's. With another width all of them may.
    let width = now.clientWidth;
    const heights = new WeakMap<Element, number>();
    const resized = new ResizeObserver((entries) => {
      // It tells of what it has just been given too, which has been measured.
      if (!isLaidOut()) {
        // Measured again when it is shown.
        width = 0;
        return stopMoving();
      }
      let any = false;
      for (const { target } of entries) any = heights.get(target) !== target.clientHeight || any;
      for (const { target } of entries) heights.set(target, target.clientHeight);
      if (now.clientWidth !== width) {
        width = now.clientWidth;
        stopMoving();
        layouts.clear();
        // The same names, with nothing known of them.
        const kept = untrack(sizes);
        for (const map of [kept.heights, kept.heads, kept.feet]) map.clear();
        [kept.foot, kept.lowest] = [Infinity, 0];
        layouts.set(untrack(options.layout) ?? "", kept);
        untrack(layout).forget();
        setMeasured((count) => count + 1);
      } else if (!any) return;
      settled = undefined;
      settle(seen && { ...seen, y: seen.y - scrolled() });
      goThere();
    });
    const observe = (each: Element) => {
      heights.set(each, each.clientHeight);
      resized.observe(each);
    };
    for (const each of [now, ...above]) observe(each);
    const stacks = new Set<Element>();
    const watchStacks = () => {
      const rest = new Set(stacks);
      for (const stack of now.querySelectorAll("[data-items]"))
        if (!rest.delete(stack)) {
          stacks.add(stack);
          observe(stack);
        }
      for (const stack of rest) {
        stacks.delete(stack);
        resized.unobserve(stack);
      }
    };
    const changed = new MutationObserver(watchStacks);
    changed.observe(now, { childList: true });
    watchStacks();
    now.addEventListener("focusin", (event) => void activate(event.target), { signal });
    // Safari doesn't focus a button that is pressed.
    now.addEventListener("pointerdown", (event) => void activate(event.target), { signal });
    now.addEventListener("keydown", onKeyDown, { signal });
    return () => {
      done.abort();
      resized.disconnect();
      changed.disconnect();
      element = undefined;
    };
  };
  createEffect(body, (now) => (now ? follow(now) : undefined));
  // What the app changed is rendered now; before it is painted, it is measured.
  createEffect(
    () => [body(), shown()] as const,
    ([now, next]) => {
      drawn = next;
      if (!now) return;
      queueMicrotask(() => {
        if (!element || (next === settled && !start)) return;
        const from = start;
        // Where the app has scrolled to at once, nothing was seen before.
        const jumped = scrolled() !== 0;
        settle(jumped ? undefined : from ? from.anchor : seen);
        start = undefined;
        if (from) depart(from, jumped);
        goThere();
      });
    },
  );
  onCleanup(stopMoving);

  const rowRoom = makeRoom();
  // The body's `transition` says how rows and items move. Its own room is there at once.
  const room = memo(
    () => ({ ...rowRoom(shown()), "transition-property": "none" }),
    (a, b) => a["padding-block"] === b["padding-block"],
  );
  return {
    get rows() {
      return rows();
    },
    get columns() {
      return data().columns;
    },
    get rowCount() {
      return data().rows.length;
    },
    get room() {
      return room();
    },
    ref: (now) => void setBody(now),
    scrollTo: (to) => {
      wanted = to;
      // Before the browser paints, but after what the app does now: nothing can be rendered in an action or an effect.
      queueMicrotask(goThere);
    },
  };
}
