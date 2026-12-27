import {
  contest,
  cooperative,
  groupBy,
  individual,
  tally,
  type Tally,
} from "./contests.ts";
import type { Game, Play, Player } from "./preview";

const sum = (plays: Play[]) => ({
  games: new Set(plays.map((p) => p.game.id)).size,
  minutes: plays.reduce((n, p) => n + p.minutes, 0),
});
// The individual competitive record of one player in the plays. The same
// population as the win rate on the player page.
function record(plays: Play[], player: Player): Tally {
  return tally(
    individual(plays.map(contest)).filter(
      (r) => r.member.player.id === player.id,
    ),
  );
}

export type GameRow = {
  game: Game;
  plays: Play[];
  /** Nothing when no play has a counted result. */
  result?: { wins: number; rate?: number; adjusted?: number };
};
/**
 * One row for each game of the player, most plays first. A cooperative game
 * has the result of the party, as on the game page. It has no adjusted wins,
 * because there is no opponent to share the win with.
 */
export function gameRows(plays: Play[], player: Player): GameRow[] {
  return [...groupBy(plays, (p) => p.game.id).values()]
    .sort((a, b) => b.length - a.length)
    .map((group) => {
      const party = group.filter((p) => p.coop && !p.ignored);
      if (party.length) {
        const { wins, losses } = cooperative(party);
        const decided = wins + losses;
        return {
          game: group[0].game,
          plays: group,
          result: decided ? { wins, rate: wins / decided } : undefined,
        };
      }
      const result = record(group, player);
      return {
        game: group[0].game,
        plays: group,
        result: result.resolved ? result : undefined,
      };
    });
}

/** The total with the cooperative plays. Nothing without a known result. */
export function totalWithCoop(plays: Play[], total: Tally): GameRow["result"] {
  const { wins, losses } = cooperative(plays.filter((p) => p.coop));
  if (!wins && !losses) return;
  const all = total.wins + wins;
  return { wins: all, rate: all / (total.resolved + wins + losses) };
}

export type YearRow = {
  year: string;
  plays: Play[];
  games: number;
  minutes: number;
  /** Only with a player. */
  result?: Tally;
};
/** One row for each year with plays, newest first. */
export function yearRows(plays: Play[], player?: Player): YearRow[] {
  return [...groupBy(plays, (p) => p.date.slice(0, 4))]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, group]) => ({
      year,
      plays: group,
      ...sum(group),
      result: player && record(group, player),
    }));
}

export type DirectoryRow = {
  item: Player;
  plays: Play[];
  games: number;
  minutes: number;
  /** The number of different named players in the plays. */
  people: number;
  /** The day of the last play. */
  last?: string;
  /** Only when `rated` is on: the items are players. */
  result?: Tally;
};
/**
 * One row for each item of a directory (players or locations), in the
 * order of the items. `pick` gives the items of a play.
 */
export function directoryRows(
  plays: Play[],
  items: Player[],
  pick: (p: Play) => Player[],
  rated = pick === players,
): DirectoryRow[] {
  const groups = new Map<number, Play[]>();
  for (const play of plays)
    for (const id of new Set(pick(play).map((v) => v.id))) {
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push(play);
    }
  return items.map((item) => {
    const rows = groups.get(item.id) ?? [];
    return {
      item,
      plays: rows,
      ...sum(rows),
      people: new Set(
        rows.flatMap((p) =>
          p.players.filter((v) => !v.anonymous).map((v) => v.id),
        ),
      ).size,
      last: rows.reduce<string | undefined>(
        (day, p) => (!day || p.date > day ? p.date : day),
        undefined,
      ),
      result: rated ? record(rows, item) : undefined,
    };
  });
}
/** The pick function for a directory of players. */
export const players = (p: Play) => p.players;
