# PRD: Isha’s Birthday Game Hub

Sreejith · 27 December 2026 · Draft

## In short

A static, projector-first website that lets one host run party games for about 100–110 guests of all ages. It launches with three games and lets more be added without reworking the hub or the other games.

## Goals and scope

**Goals**

- [ ] One person can run every game from a laptop with no technical steps during the party
- [ ] Guests can read and follow each screen from a distance
- [ ] A new game can be added by creating its folder and one registry entry

**Not in this version:** backend, database, logins, guest phones as buzzers, score tracking, and an on-screen game editor.

## Users

| User | Needs |
| --- | --- |
| Host | Obvious controls, no dead ends, recovery from a wrong click |
| Participant | Clear instructions and a fair, visible result |
| Audience (children to grandparents) | Large text, simple rules, something to laugh at |

## Navigation and host controls

Flow: Hub → Intro → Rules → Play → Reveal → Prize or Next → Completion → Hub.

- [ ] The hub shows one tile per enabled game, and the whole tile is clickable
- [ ] Every game screen offers a way back to the hub, with a confirmation during a round
- [ ] Pressing H opens or closes the host drawer and Escape closes it
- [ ] Drawer actions: start, pause, resume, stop, reveal answer, spin, next, hub
- [ ] Only actions valid on the current screen are enabled

The projector mirrors the laptop, so guests can see the drawer when it is open. It must never show an answer before the reveal.

## Game 01: Movie Mania

Guess a movie from emojis. Screens: intro, rules, puzzle, reveal, prize wheel, prize announcement, completion.

- [ ] The puzzle shows the question number, a large emoji set and a 60-second timer with a progress indicator
- [ ] The host can start, pause, resume, stop and reveal at any time
- [ ] The reveal-answer control stays at the bottom center; both the prize-wheel and no-winner choices ask for confirmation
- [ ] Reaching zero stops the timer and waits for the host; it does not reveal by itself
- [ ] A correct guess leads to the prize wheel; otherwise the host skips to the next question
- [ ] The wheel spins once per winner, and the announced prize matches where it stops
- [ ] Prizes: water bottle, soap, chocolate, notebook, keychain, mystery gift, editable in one data file
- [ ] A prize that runs out can be switched off

## Game 02: Lucky Cards

A shuffle-and-guess memory game with 6 cards and 6 rounds. Up to 3 cards hide prizes and the rest are empty. The prize pool is 3 artificial plants, 1 water bottle, 1 mug, and 1 notebook; a claimed prize is removed and replaced from the remaining queue in the next round.

1. All cards are shown face up.
2. The host presses Shuffle. The cards turn face down, wait 2 seconds, then swap in pairs for 12 swaps at about 0.7 seconds each.
3. Numbers 1–6 appear after the shuffle stops.
4. The participant calls a number and the host clicks that card.
5. A prize card means the participant claims the displayed prize. An empty card means no gift.
6. New round resets and re-mixes the cards.

- [ ] Each swap is visible enough to follow from the audience
- [ ] Clicks are ignored while shuffling, and only one card can be picked per round
- [ ] Prize stock, active prize count, swap count and swap speed are configurable

A blind guess has a 50% chance while three prizes are active; the chance decreases as the prize pool is claimed.

## Game 03: Name That Tune

Name a song from a 20-second clip. Play six short MP3 clips and six matching full tracks from `games/name-that-tune/songs/`. Screens: intro, rules, challenge, reveal, completion.

- [ ] The challenge shows the song number, a 60-second timer and an audio-wave animation that moves only while audio plays
- [ ] The first 20 seconds can be played from the challenge; replay does not reset the timer
- [ ] The answer screen plays the matching full track from the beginning for up to one minute and includes the song name and optional details
- [ ] A missing audio file shows a host message and allows skipping

## Adding more games

Every game is a self-contained module that the hub discovers from a registry, so the hub holds no game-specific code.

```
/index.html
/core/        router, timer, host drawer, sound, confetti, theme
/games/registry.js
/games/movie-mania/   game.js, data.js, style.css, assets/
/games/lucky-cards/
/games/name-that-tune/
```

| Registry field | Purpose |
| --- | --- |
| id | Unique name, also used in the page address |
| title, description, art | Shown on the hub tile |
| accent | Tile and button colour |
| order, enabled | Position on the hub and on/off switch |
| entry | The game’s script |

- [ ] Each game provides start, stop (clears timers and audio) and the list of host actions for the current screen
- [ ] Games reuse the shared intro, rules, timer, reveal and completion screens
- [ ] A game that fails to load does not break the hub or other games
- [ ] The hub lays out up to 6 tiles without scrolling and pages beyond that

To add a game: copy a game folder, change its data and play logic, add one registry entry, then test from hub to completion.

Ideas for later, not committed: dialogue guessing, picture puzzle, spot the difference, family quiz.

## Design and content

- Under-the-sea mermaid theme in pastel pink, lavender, turquoise and aqua, with dark plum text
- English text, playful tone, Baloo Chettan 2 font
- 1920 × 1080, 16:9, fullscreen, no scrolling during games, important content away from the edges
- Gentle bubbles, smooth transitions and confetti for wins; reduced-motion settings respected

## Technical requirements

- [ ] HTML, CSS and vanilla JavaScript, hosted on GitHub Pages
- [ ] Runs without internet: fonts, images and audio stored in the project, with a local copy on the laptop
- [ ] Game data in JavaScript files, so it also loads when opened straight from disk
- [ ] Used questions and remaining prizes survive a page refresh, with a reset option for the host
- [ ] Audio starts only from a host click, as browsers require

## Acceptance and rehearsal

- [ ] Each game completes from hub to hub without a reload
- [ ] A full run works with Wi-Fi off
- [ ] Text is readable on the actual projector from the farthest seat, in the party’s lighting
- [ ] Audio is loud enough through the venue speakers
- [ ] A sample fourth game can be added and removed without editing core code

## Risks

| Risk | Response |
| --- | --- |
| Weak outdoor projection washes out pastels | Test early and keep text dark |
| Venue internet fails | Run the local copy |
| Song clips are publicly reachable on GitHub Pages | Keep clips out of the public repository and use the local copy |
| Prizes run short for 100+ guests | Plan stock and switch off empty prizes |

## Open questions

- [ ] Party date and build deadline?
- [ ] How many movie puzzles and songs, and which ones?
- [ ] How are participants chosen?
- [ ] Stock for each prize?
