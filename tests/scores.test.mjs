import assert from "node:assert/strict";
import test from "node:test";
import { boardLabels } from "../src/domain/scores.ts";

const play = (extra) => ({ game: { name: "Spirit Island" }, ...extra });

test("the labels of a play leave out a variant that is only the game name", () => {
  const named = (name) => ({ variant: name, variantName: name });
  assert.deepEqual(
    boardLabels(play({ board: "Habsburg Monarchy", ...named("Spirit island") })),
    ["Habsburg Monarchy"],
  );
  assert.deepEqual(boardLabels(play({ board: "A／B", ...named("Solo") })), [
    "A",
    "B",
    "Solo",
  ]);
});

test("the labels of a play leave out a variant that has only an ID", () => {
  assert.deepEqual(boardLabels(play({ variant: "x-17" })), []);
});
