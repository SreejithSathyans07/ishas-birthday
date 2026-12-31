# Isha’s Birthday Game Hub

## Run it

Open `index.html` in a modern browser. The hub uses plain HTML, CSS, and JavaScript, has no build step or network dependency, and can also be hosted as a static site. For the party, use the browser’s fullscreen control in the host drawer.

The hub and game screens reflow for phone and tablet widths; narrow screens can scroll vertically through longer game screens.

Public site: https://sreejithsathyans07.github.io/ishas-birthday/

Press **H** to open or close host controls; **Esc** closes them. Use **Game Hub** to leave a round (the hub asks for confirmation during active play). Progress and remaining prize stock are saved in the browser; **Reset all games** in the top-right corner clears them after confirmation.

## Deploy

This is a plain static site—there is no build or workflow configuration. In the repository settings, open **Pages**, select **Deploy from a branch**, choose **main** and **/(root)**, then click **Save**. GitHub will publish `index.html` and the site files at the public URL above.

## Update the games

- Movie clues and prize names: `games/movie-mania/game.js`
- Lucky Cards starts with a no-prize mock shuffle. It has six total prizes (three artificial plants, one water bottle, one mug, and one notebook), with up to three prize cards active per round. Claimed prizes are removed and replaced from the remaining queue; the shuffle begins two seconds after the button is clicked. Card count, swap count, and speed are constants at the top of `games/lucky-cards/game.js`. Card shuffles and the movie prize wheel have generated sound effects.
- Tune list: `games/name-that-tune/game.js`; add short clips named `song-1.mp3` through `song-6.mp3` and matching full tracks named `song-1-full.mp3` through `song-6-full.mp3` to `games/name-that-tune/songs/`, then update each song’s title and details in the tune list. The challenge plays the 20-second clip; revealing the answer plays the matching full track for up to one minute.
- Enable, disable, or order games: each module’s registry metadata

To add a game, copy a game module folder and add its module path and export key to `games/registry.js`. A module load failure is reported without preventing the other registered games from loading.

Only use audio you have permission to play. Audio added to the songs folder will be included if the site is publicly hosted; keep private clips in a local party copy.
