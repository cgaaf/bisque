import * as fc from "fast-check";
import { expect, test } from "vitest";
import { choose, isFull, matchesAnswer, toggleRuledOut, verdictOf, type QuestionState } from "./question.ts";

const VALUES = ["a", "b", "c", "d", "none", "unsure"];
const EXCLUSIVE = ["none", "unsure"];

// What a person can do: press a choice's input (a checkbox adds or removes, a radio replaces), or rule it out.
const presses = fc.array(
  fc.record({ press: fc.constantFrom("choose", "ruleOut"), value: fc.constantFrom(...VALUES) }),
  { maxLength: 30 },
);

test("whatever is pressed: exclusive choices stand alone, max holds, and nothing chosen is ruled out", async () => {
  await fc.assert(
    fc.property(
      presses,
      fc.boolean(),
      fc.option(fc.integer({ min: 1, max: 4 }), { nil: undefined }),
      (steps, multiple, max) => {
        const rules = { max, exclusive: EXCLUSIVE };
        let state: QuestionState = { chosen: [], ruledOut: [] };
        for (const { press, value } of steps) {
          const before = state;
          const was = before.chosen.includes(value);
          let expected: boolean;
          if (press === "ruleOut") {
            state = toggleRuledOut(state, value);
            // Ruling out a chosen answer takes it back, and ruling one in chooses nothing.
            expected = false;
          } else if (multiple) {
            const next = was ? before.chosen.filter((other) => other !== value) : [...before.chosen, value];
            state = choose(state, next, rules);
            const refused = !was && !EXCLUSIVE.includes(value) && isFull(before.chosen, rules);
            expected = !refused && !was;
          } else {
            state = choose(state, [value], { max: undefined, exclusive: [] });
            expected = true;
          }
          expect(state.chosen.includes(value)).toBe(expected);
          const struck = state.ruledOut.includes(value);
          expect(struck).toBe(press === "ruleOut" ? !before.ruledOut.includes(value) : struck && !expected);
          const alone = !multiple || state.chosen.some((each) => EXCLUSIVE.includes(each));
          expect(state.chosen.length).toBeLessThanOrEqual(alone ? 1 : (max ?? VALUES.length));
          expect(state.chosen.filter((each) => state.ruledOut.includes(each))).toEqual([]);
          expect(new Set(state.chosen).size).toBe(state.chosen.length);
          expect(new Set(state.ruledOut).size).toBe(state.ruledOut.length);
        }
      },
    ),
    { numRuns: 2000 },
  );
});

test("an answer is right exactly when no choice is marked incorrect or missed", async () => {
  const some = fc.uniqueArray(fc.constantFrom(...VALUES));
  await fc.assert(
    fc.property(some, some, (chosen, answer) => {
      const verdicts = VALUES.map((value) => verdictOf(chosen.includes(value), answer.includes(value)));
      expect(matchesAnswer(chosen, answer)).toBe(
        verdicts.every((verdict) => verdict === undefined || verdict === "correct"),
      );
    }),
    { numRuns: 1000 },
  );
});
