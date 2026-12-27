// State that many parts read, so that a change runs only the parts it is for. `../shared.d.rx` declares how `.rx` may
// call it.
import { createMemo, getObserver, createRoot, getOwner, runWithOwner, type Accessor } from "solid-js";

/**
 * Runs what makes a computation under an owner made here, whichever computation asks for it first. From no owner, as the
 * one asking may have been made this way too, and Solid warns of a computation that adds to its own ancestor.
 */
export function createOwned(): <T>(make: () => T) => T {
  const owner = createRoot(() => getOwner());
  return (make) => runWithOwner(null, () => runWithOwner(owner, make));
}

/**
 * `whole`, an object rebuilt on every change of any of its fields, as one object that stays the same and whose fields
 * are each read on their own. Provided as a context, a change of one field then runs only the parts that read that
 * field; given the rebuilt object, every part would run on every change.
 */
export function createFields<T extends object>(whole: Accessor<T>): Accessor<T> {
  const owned = createOwned();
  const memos = new Map<PropertyKey, Accessor<unknown>>();
  const read = (key: PropertyKey) => {
    const now = () => whole()[key as keyof T];
    // An event handler's read has nothing to subscribe.
    if (!getObserver()) return now();
    let memo = memos.get(key);
    if (!memo) memos.set(key, (memo = owned(() => createMemo(now))));
    return memo();
  };
  // A proxy, so that `whole` isn't read here: it may be waiting for an answer.
  const fields = new Proxy({} as T, {
    get: (_, key) => read(key),
    has: (_, key) => key in whole(),
    ownKeys: () => Reflect.ownKeys(whole()),
    getOwnPropertyDescriptor: (_, key) =>
      key in whole() ? { configurable: true, enumerable: true, value: read(key) } : undefined,
  });
  return () => fields;
}

/** How many groups createKeyTest sorts the keys into: enough for a change to reach few rows, few enough to be cheap. */
const GROUPS = 64;

/** The group of a key: any spread will do, as long as neighbours in a list part. */
function groupOf(key: string): number {
  let sum = 0;
  for (let at = 0; at < key.length; at += 1) sum = (sum * 31 + key.charCodeAt(at)) % 65536;
  return sum % GROUPS;
}

const isSameSet = (a: Set<string> | undefined, b: Set<string> | undefined) =>
  a === b || (a !== undefined && a.size === b?.size && [...a].every((key) => b.has(key)));

/**
 * Whether a key is one of `keys`, for a list whose every row asks. The keys are sorted into groups, and a row listens
 * to its key's group: selecting one of 2,000 rows runs the 30 or so in its group, and not 2,000.
 *
 * Solid's own answer is a store with a field per key (`createProjection`), which runs the one row. But a store holds a
 * value back until a request that depends on it lands also for a reader that passed it on through `latest`
 * (select.async.browser.test.ts), and memos don't.
 */
export function createKeyTest(keys: Accessor<readonly string[]>): (key: string) => boolean {
  const owned = createOwned();
  const groups = createMemo(() => {
    const all: (Set<string> | undefined)[] = [];
    for (const key of keys()) (all[groupOf(key)] ??= new Set()).add(key);
    return all;
  });
  const memos: Accessor<Set<string> | undefined>[] = [];
  return (key) => {
    const at = groupOf(key);
    const group = () => groups()[at];
    // An event handler's read has nothing to subscribe.
    const read = getObserver()
      ? (memos[at] ??= owned(() => createMemo(group, { equals: isSameSet })))
      : group;
    return read()?.has(key) ?? false;
  };
}
