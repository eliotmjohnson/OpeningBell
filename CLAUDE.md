# Opening Bell

A cartoon day trading game that teaches trading from zero. Days 1 to 6 are guided lessons inside the normal game; from day 7 the player trades alone. Live at https://eliotmjohnson.github.io/OpeningBell/.

## Commands

- `python3 -m http.server 8765 -d site`, then open http://127.0.0.1:8765/ to play locally
- `node tests/lesson-test.js`: every guided day still plays out as taught. `node tests/lesson-test.js find` searches for new seeds
- `node tests/balance-test.js`: must end with `PASS: Disciplined > Novice > Random > Gambler`
- `node tests/site-test.js`: `index.html`, the offline list in `sw.js` and the files on disk agree

Run all three before pushing. A push to `main` runs them again and deploys to GitHub Pages. The repo is public. `docs/day-trading-game-prompt.md` is the original brief, kept local and ignored by git on purpose: do not commit it.

## Layout

- `site/`: exactly what gets published, nothing else. Its paths are the live URLs, so keep `sw.js`, `favicon.ico` and `apple-touch-icon.png` at its top level.
- `tests/`: Node checks that load the engine from `site/js/engine/`
- `docs/`: background reading, not published

## Product rules

- Tap or click only. No keyboard controls.
- Very little text: one short, plain sentence at a time. Explain a trading word before using it.
- Teaching is part of the game, never a separate school. Keep the gamified parts (XP, streak, goals, bosses, hats).
- Tickers are 3 or 4 characters.
- Leaving a day never finishes it. Lessons only count when played to the end.

## Code

Plain HTML, CSS and JS with canvas art: no build step, no dependencies, no network requests. It must also run when `site/index.html` is opened straight from disk, so use ordinary `<script src>` tags, not JS modules.

All scripts share one global scope and load in the order listed in `index.html`. Code that runs while loading may only use files above it; inside functions, anything goes.

- `css/style.css`: all styles
- `js/engine/`: config, seeded randomness, market, session rules, scoring, chart-reading bots. No DOM access: the Node tests load these files
- `js/app/`: saving and sound
- `js/art/`: everything drawn on canvas (helpers, characters, teaching art, the chart)
- `js/game/`: state and goals, starting days, resuming, practice, the live loop, the coach, input, recap, menus, HUD. `main.js` starts it all and loads last

To add or rename a script: update the tags in `index.html` and `CODE` in `sw.js`. `tests/site-test.js` fails if they disagree.

- **Market:** `generateDay(stock, opts)` is seeded and must stay deterministic. Changing the generator, tickers or company list changes every day: re-run both tests, and find new lesson seeds if needed.
- **Session:** the rules of one day (`enter`, `sellHalf`, `moveStop`, `exit`, `step`). Player actions are recorded in `inputs`.
- **Scoring** judges decisions using only what was knowable at the time, not profit.
- **Coach:** `COACH[1..6]` are generators that yield steps `{ say, btns, freeze, until, spot, call, trade, pass }`. Setups and seeds are in `LESSONS`.

### Saving

`Save` writes `openingBell.v1` to localStorage. Give new fields a default in `Save.fresh()` so old saves still load.

A day in progress is kept in `S.live.career` or `S.live.daily`. `keepRun` stores it on every `Save.write()`, and `resumeDay` restores it. Practice is not saved.

- A lesson resumes by replaying its generator from `run.log`. Coach code may read only the session, the day and whether `aim` is set. Guard side effects (XP, sound, messages) with `!replaying`.
- New `run` fields that must survive leaving go in `KEEP`. Session fields must be plain JSON data.

### Screens and PWA

- Lay out with `--sat`, `--sar`, `--sab`, `--sal` (safe-area insets, which can differ per side, as on iPhone Duo). Nothing tappable may sit under an inset.
- `sw.js` is network first with an offline copy. If you add, rename or remove a site file, update `CODE` or `FILES` there.
- The deploy runs `.github/scripts/stamp.sh`, which adds `?v=<commit>` to every script and style and names the offline cache after the commit. That keeps an update from mixing old and new files. Never write version numbers by hand.
