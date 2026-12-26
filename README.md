# Opening Bell

A cartoon day trading game. The first six days teach trading from zero, one tap at a time. From day 7 the training wheels come off.

**Play:** https://eliotmjohnson.github.io/OpeningBell/

The whole game is `index.html`: no build step, no dependencies. `manifest.webmanifest`, `sw.js` and `icons/` make it installable, full screen and playable offline. Open it in a browser to play locally.

- `node lesson-test.js` checks that each guided day plays out the way it is taught (`find` searches for new seeds)
- `node balance-test.js` checks that good trading beats bad trading over thousands of simulated days

Pushing to `main` runs both checks and deploys to GitHub Pages.

This is a game with simulated markets. It is not financial advice, and real day trading is much harder.
