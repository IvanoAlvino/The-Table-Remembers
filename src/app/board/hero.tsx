import { CalendarDays, Clock3, MapPin } from "lucide-react";
import type { Play } from "@/domain/preview";
import { ago, dateText, type Preferences } from "@/domain/workspace";
import { Art } from "../art";
import { duration, PlayerStack, PlayOutcome } from "../explorer/shared";
import type { Target } from "../use-navigation";

/** The top of Home: the last play in the period and the filters. */
export function LastPlay({
  play,
  narrowed,
  quiet,
  today,
  prefs,
  open,
}: {
  play: Play;
  /** The period or a filter hides some plays. */
  narrowed: boolean;
  /** Another button on the page is the primary button. */
  quiet: boolean;
  today: string;
  prefs: Preferences;
  open: (target: Target) => void;
}) {
  const { game } = play;
  return (
    <section className="last-play" aria-labelledby="last-play-name">
      <Art key={game.uuid ?? game.id} game={game} large />
      <div className="last-play-body">
        <p className="eyebrow">
          {narrowed ? "Last play in this selection" : "Last play"} ·{" "}
          {ago(play.date, today)}
        </p>
        <h2
          id="last-play-name"
          className={game.name.length > 24 ? "long" : undefined}
        >
          {game.name}
        </h2>
        <PlayOutcome play={play} score />
        <div className="last-play-facts">
          {!!play.players.length && <PlayerStack play={play} max={6} />}
          <span>
            <CalendarDays aria-hidden /> {dateText(play.date, prefs)}
          </span>
          {!!play.minutes && (
            <span>
              <Clock3 aria-hidden /> {duration(play.minutes)}
            </span>
          )}
          {play.place && (
            <span>
              <MapPin aria-hidden /> {play.place.name}
            </span>
          )}
        </div>
        <div className="last-play-actions">
          <button
            className={quiet ? "filter-button" : "primary"}
            onClick={() => open({ kind: "play", play })}
          >
            Play details
          </button>
          <button
            className="filter-button"
            onClick={() => open({ kind: "games", item: game })}
          >
            Open game
          </button>
        </div>
      </div>
    </section>
  );
}
