# Opening Bell

A cartoon day trading game that teaches trading from zero. Days 1 to 6 are guided lessons inside the normal game; from day 7 the player trades alone. Live at https://eliotmjohnson.github.io/OpeningBell/.

## Commands

- `python3 -m http.server 8765 -d site`, then open http://127.0.0.1:8765/ to play locally
- `node tests/lesson-test.js`: every guided day still plays out as taught. `node tests/lesson-test.js find` searches for new seeds
- `node tests/balance-test.js`: must end with `PASS: Disciplined > Novice > Random > Gambler`

Run both tests before pushing. A push to `main` runs them again and deploys to GitHub Pages. The repo is public. `docs/day-trading-game-prompt.md` is the original brief, kept local and ignored by git on purpose: do not commit it.

## Layout

- `site/`: exactly what gets published, nothing else. Its paths are the live URLs, so keep `sw.js`, `favicon.ico` and `apple-touch-icon.png` at its top level.
- `tests/`: Node checks that load the engine out of `site/index.html`
- `docs/`: background reading, not published

## Product rules

- Tap or click only. No keyboard controls.
- Very little text: one short, plain sentence at a time. Explain a trading word before using it.
- Teaching is part of the game, never a separate school. Keep the gamified parts (XP, streak, goals, bosses, hats).
- Tickers are 3 or 4 characters.
- Leaving a day never finishes it. Lessons only count when played to the end.

## Code

The game is one file by design, `site/index.html`: inline CSS and JS, canvas art, no build step, no dependencies. It must also run when opened straight from disk. Numbered banner comments split the script into sections. The tests load the script up to the `7. SAVING` banner, so keep the market, session and scoring code above it and free of DOM access.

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
- `sw.js` is network first with an offline copy. If you add, rename or remove a site file, update `FILES` and bump `CACHE`.
