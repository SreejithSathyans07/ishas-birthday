# Isha’s Birthday Game Hub

## Run it

Open `index.html` in a modern browser. The hub uses plain HTML, CSS, and JavaScript, has no build step or network dependency, and can also be hosted as a static site. For the party, use the browser’s fullscreen control in the host drawer.

Public site: https://sreejithsathyans07.github.io/ishas-birthday/

Press **H** to open or close host controls; **Esc** closes them. Use **Game Hub** to leave a round (the hub asks for confirmation during active play). Progress and remaining prize stock are saved in the browser; **Reset all games** in the top-right corner clears them after confirmation.

## Deploy

The `Deploy to GitHub Pages` workflow publishes the static site whenever changes are pushed to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. After the first successful workflow run, the site is available at the public URL above.

## Update the games

- Movie clues and prize names: `games/movie-mania/game.js`
- Lucky Cards starts with a no-prize mock shuffle; gift count, card count, swap count, and speed are constants at the top of `games/lucky-cards/game.js`
- Tune list: `games/name-that-tune/game.js` (the included melodies are generated locally; a song can instead use a local `file` path)
- Enable, disable, or order games: each module’s registry metadata

To add a game, copy a game module folder and add its module path and export key to `games/registry.js`. A module load failure is reported without preventing the other registered games from loading.

Keep any licensed or private audio clips out of public hosting; use local clips only in the local party copy.
