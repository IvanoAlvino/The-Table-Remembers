import test from "node:test";
import assert from "node:assert/strict";
import {
  gameRows,
  totalWithCoop,
  yearRows,
  directoryRows,
  players,
} from "../src/domain/profile.ts";

const red = { id: 1, name: "Red" },
  blue = { id: 2, name: "Blue" },
  home = { id: 7, name: "Home" };
function play(uuid, date, ranks, patch = {}) {
  const people = [red, blue].slice(0, ranks.length);
  const results = ranks.map((rank, i) => ({
    rank,
    winner: rank === 1,
    player: people[i],
    position: i,
    npc: false,
  }));
  return {
    uuid,
    date,
    game: { id: 1, name: "Glass" },
    players: people,
    winners: results.filter((r) => r.winner).map((r) => r.player),
    results,
    minutes: 30,
    place: home,
    ...patch,
  };
}
const plays = [
  play("a", "2025-03-01", [1, 2]),
  play("b", "2025-06-01", [2, 1], { game: { id: 2, name: "Stone" } }),
  play("c", "2024-01-05", [1, 2], { minutes: 0 }),
  play("d", "2024-02-05", [1], { coop: true }),
];

test("year rows count plays, games and time, newest year first", () => {
  const rows = yearRows(plays);
  assert.deepEqual(
    rows.map((r) => [r.year, r.plays.length, r.games, r.minutes]),
    [
      ["2025", 2, 2, 60],
      ["2024", 2, 1, 30],
    ],
  );
  assert.equal(rows[0].result, undefined);
});
test("year rows of a player have the individual win rate of each year", () => {
  const rows = yearRows(plays, red);
  assert.deepEqual(
    rows.map((r) => [r.year, r.result.wins, r.result.resolved, r.result.rate]),
    [
      ["2025", 1, 2, 0.5],
      // The cooperative play does not count.
      ["2024", 1, 1, 1],
    ],
  );
});
test("directory rows give each player the plays, games, last play and win rate", () => {
  const rows = directoryRows(plays, [red, blue], players);
  const row = rows.find((r) => r.item.id === 2);
  assert.equal(row.plays.length, 3);
  assert.equal(row.games, 2);
  assert.equal(row.last, "2025-06-01");
  assert.equal(row.result.wins, 1);
  assert.equal(row.result.resolved, 3);
  const none = directoryRows([], [red], players)[0];
  assert.equal(none.plays.length, 0);
  assert.equal(none.last, undefined);
});
test("directory rows of locations have no win rate", () => {
  const [row] = directoryRows(plays, [home], (p) => (p.place ? [p.place] : []));
  assert.equal(row.plays.length, 4);
  assert.equal(row.people, 2);
  assert.equal(row.result, undefined);
});

test("a cooperative game shows the wins of the party in the row of the game", () => {
  const me = { id: 1, name: "Me" };
  const friend = { id: 2, name: "Friend" };
  const make = (id, coop, flags, players = [me, friend]) => ({
    game: { id, name: "Game " + id, cooperative: coop },
    coop,
    date: "2026-12-20",
    minutes: 60,
    players,
    winners: [],
    results: players.map((player, i) => ({ player, winner: flags[i] })),
  });
  const rows = gameRows(
    [
      make(1, true, [true, true]),
      make(1, true, [true], [me]),
      make(1, true, [false, false]),
      make(1, true, [undefined, undefined]),
      make(2, false, [true, false]),
      make(2, false, [false, true]),
      make(3, true, [undefined, undefined]),
    ],
    me,
  );
  assert.deepEqual(
    rows.map((r) => [
      r.game.id,
      r.plays.length,
      r.result?.wins,
      r.result?.rate,
    ]),
    [
      [1, 4, 2, 2 / 3],
      [2, 2, 1, 1 / 2],
      [3, 1, undefined, undefined],
    ],
  );
  assert.equal(rows[0].result.adjusted, undefined);
  const party = make(1, true, [true, true]);
  assert.deepEqual(totalWithCoop([party], { wins: 1, resolved: 2 }), {
    wins: 2,
    rate: 2 / 3,
  });
  assert.equal(totalWithCoop([], { wins: 1, resolved: 2 }), undefined);
});
