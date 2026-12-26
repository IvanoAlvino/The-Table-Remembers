import assert from "node:assert/strict";
import test from "node:test";
import { divides, partsOf, variantOf } from "../src/domain/scores.ts";

const play = (extra) => ({ game: { name: "Spirit Island" }, ...extra });

test("the labels of a play leave out a variant that is only the game name", () => {
  const named = (name) => ({ variant: name, variantName: name });
  assert.deepEqual(
    partsOf(play({ board: "Habsburg Monarchy", ...named("Spirit island") })),
    ["Habsburg Monarchy"],
  );
  assert.deepEqual(partsOf(play({ board: "A／B", ...named("Solo") })), [
    "A",
    "B",
    "Solo",
  ]);
});

test("the labels of a play leave out a variant that has only an ID", () => {
  assert.deepEqual(partsOf(play({ variant: "x-17" })), []);
});

test("one variant is a choice only when other plays do not have it", () => {
  const solo = play({ variantName: "Solo" });
  const standard = play({ variantName: "Spirit Island" });
  const of = (p) => [variantOf(p)];
  assert.equal(divides([solo, standard], ["Solo"], of), true);
  assert.equal(divides([solo, solo], ["Solo"], of), false);
  assert.equal(divides([standard], [], of), false);
});
