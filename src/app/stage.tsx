import type { Game } from "@/domain/preview";
import { Art } from "./art";

/**
 * The light behind the page. The soft lights of the theme are always there.
 * With a game, the light of its cover shows at the top, over the full width.
 */
export function Stage({ game }: { game?: Game }) {
  return (
    <>
      <div className="ambient" aria-hidden="true" />
      {game && <CoverLight game={game} />}
    </>
  );
}

/** The light of a cover. It fills the box around it. */
export function CoverLight({ game }: { game: Game }) {
  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-light">
        {/* The key loads the image again for each game. */}
        <Art key={game.uuid ?? game.id} game={game} large />
      </div>
    </div>
  );
}
