# Opening Bell

A cartoon day trading game. The first six days teach trading from zero, one tap at a time. From day 7 the training wheels come off.

**Play:** https://eliotmjohnson.github.io/OpeningBell/

## What is where

| Folder | What it holds |
| --- | --- |
| `site/` | The published game: `index.html`, styles in `css/`, code in `js/`, plus the files that make it installable and playable offline |
| `tests/` | Checks for the lessons and the market |
| `.github/` | Tests and deploys every push to `main` |

## Run it

Open `site/index.html` in a browser. There is nothing to build or install.

## Test it

- `node tests/lesson-test.js` checks that each guided day plays out the way it is taught (`find` searches for new seeds)
- `node tests/balance-test.js` checks that good trading beats bad trading over thousands of simulated days
- `node tests/site-test.js` checks that every file is loaded and available offline

This is a game with simulated markets. It is not financial advice, and real day trading is much harder.
