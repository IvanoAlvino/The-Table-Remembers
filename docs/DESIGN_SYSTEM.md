# Design system

Glass over ambient light. The covers give the color, the numbers have the attention, and the rest is quiet. It is a workspace on the desktop and an app for one thumb on the phone. Both must work with a keyboard and a screen reader.

The tokens are in `src/app/styles/tokens.css`. `tests/design.test.mjs` checks the scales, the fixed colors, the glass rule and the contrast of each theme.

## Layers

| Layer | What | Token |
| --- | --- | --- |
| 0 Ambient | Three soft lights in the colors of the theme, fixed behind the page | `--light-1..3` |
| 1 Stage | The light of a cover, over the full width, on Home and on a game | `--stage-power`, `--stage-dim` |
| 2 Card | `article`, tiles, covers | `--glass-card` |
| 3 Floating | Sidebar, top bar, phone bars | `--glass-float` |
| 4 Overlay | Dialogs, menus, select lists | `--glass-overlay` |

- **A card has no `backdrop-filter`.** The filter makes a stacking context, and then the next card covers an open list. The light behind a card is already soft, so a tint is sufficient.
- `--surface` is opaque. Use it only for parts that cover content that scrolls below them, such as a sticky table head.
- On a card, use `--glass-control` for a control and `--well` for a part that is lower, such as a track or a field in a dialog.
- Text directly on the stage is `--text` or `--stage-muted`. `--muted` and `--accent` are too weak there.
- `Stage` and `CoverLight` are in `src/app/stage.tsx`. The header of a play has its own `CoverLight`.
- Users who ask for less transparency get opaque layers.

## Scales

- **Space:** steps of 8 px. 4 px is only for gaps inside a control.
- **Type:** `--text-xs` to `--text-4xl` (12, 14, 16, 20, 24, 32, 48, 64), each with its `--line-*`. Always set both.
- **Radius:** `--radius-sm` for a control, `--radius-md` for a card, `--radius-lg` for a floating panel or a dialog, `--radius-full` for a pill.

## Hierarchy

- Each page has one largest item: the last play on Home, the name on the page of a game, player or location, and the page title on the other pages.
- Then the figures (32 px, with a label of 12 px), then the details.
- Only one `.primary` button shows on a page. "Open backup" is primary only with the sample data.
- The last play on Home obeys the period and the filters. It is not a dashboard card, so it is not in the saved layouts.
- The `h1` of a game, player or location is for screen readers. The same name shows in the content as `.hero-title`.

## Colors and type

- Five themes: Dark, Light, Ember, Lagoon and Sand. Never write a fixed color in a component, and check each change in all themes.
- `--accent` is for text and focus, `--brand` for filled controls and chart marks, `--brand-ink` for text on `--brand`. `--period-then` is only for the compared period.
- `--tone-1..6` are for players, teams, roles and chart slices. `--gain`, `--decline` and `--gold` are for results.
- Text contrast is at least 4.5:1. Do not show meaning with color only.
- The font is Geist Sans. Icons are from Lucide.
- The logo is an island on a hexagon tile: a game piece that is also a small world, as each game is. Its colors are the same in all themes. `node scripts/icons.mjs` makes `icon.svg`, `favicon.ico`, `apple-icon.png` and the three files in `public/icons/`, and puts a hash of each in the manifest, because an installed app gets a new icon only from a new URL. `logo.tsx` shows `icon.svg`, so change the shape only in the script.

## Where things go

- **Do not add a main page for a new feature.** Add a tab to the page that owns the data. The tabs are in `src/app/use-navigation.ts`.
- The page of a game, player or location answers questions about that one thing. **Insights** compares things.
- A number opens the plays behind it.
- Back restores the filters, sort, page and scroll position. Never put names or notes in the URL.
- **Insights › Overview** and **Reports** have their own period controls. The period and filters of the header do not show there.

## Phone

- The content changes at 760 px. The bottom bar and the sticky bar also show on touch screens up to 1000 px. The queries are in `src/app/ui/use-phone.ts` and in the CSS files. If you change one, change all.
- CSS makes the phone layout. Use `usePhone()` only when the phone needs different markup.
- `mobile.css` has the bars and the panels. The phone rules of a page are at the end of the CSS file of that page.
- **Bottom bar:** Home, Plays, Search, Games and More. A new page goes in More (`src/app/pages.ts`).
- **Context pill:** it shows the period and the number of filters. It replaces the Period and Filters controls of the header.
- **Panels:** each dialog and each `TableSelect` opens from the bottom. Use `Modal`. Do not make a menu that floats over the page.
- **Tables:** `DataTable` becomes a list that shows one value at a time. For a `Table`, set `stacked` and give each cell a `data-label`. Only the score sheet and the opponent matrix scroll sideways.
- No action can depend on hover. Each swipe has a button that does the same.
- A control is at least 48 px high, or 40 px in a group. The text of a field is 16 px, because iOS zooms in on smaller text.

## Use these components

| For | Use | Note |
| --- | --- | --- |
| Dialog | `Modal` in `ui/modal.tsx` | A panel at the bottom on a phone. |
| Tabs, figures, empty states, breadcrumbs | `src/app/ui/index.tsx` | |
| Table of statistics | `DataTable` in `ui/table.tsx` | Sorts by column. Rows without a value are always last. The first column is the name. |
| Select | `TableSelect` in `ui/select.tsx` | Forms, dialogs, the header period and the Home bar use native selects. |
| Data below a chart | `ChartTable` in `ui/chart-table.tsx` | Every line or bar chart needs it, for keyboard and screen reader users. |
| Player name or picture | `PlayerName` and `Face` in `avatar.tsx` | Show the picture everywhere that the name shows. Without a picture, `PlayerName` shows the first letter. |

## Details

- The boards and the variant of a play show as labels below the game name. The notes show directly below the header.
- A long name wraps. It never goes over a value.
- Show whole covers, without cropping. Only the light of a cover is cropped. Without a cover, show the generated art.
- A block without data does not show on a game page.
- An empty state says why it is empty and gives the next action, such as "clear filters".
- Show 0 only when the value is known to be 0.
- Offline, the app is read-only. Disable a control that saves to the server with `useOffline()`. Filters and reports must continue to work.
- Before an action that replaces or deletes data, say what is lost and what stays.
- After a dialog closes, focus goes back to the button that opened it.
