# Changes
- Usernames: chosen after Google sign-in, unique (case-insensitive), saved per Google UID. 3–20 letters/numbers/_. Guests must sign in to claim one.
- Crazy Limit and its invites removed. Crazy Bird admin menu, shortcuts and AI Studio script removed.
- TG-Bot: one-time, event-based notices (personal best, streak milestones, rank changes, friends' records). Memory is per device.
- Fixed the undefined GameThumb component; removed stale downloadable zips.

# Deploy
1. Firebase Console → Realtime Database → Rules: back up the current rules, merge/paste database.rules.json, Publish.
2. Authentication: enable Google and add your Vercel domain under Authorized domains.
3. `git add -A && git commit -m "Accounts, bot, cleanup" && git push`. Vercel builds with `npm run build`, output `dist`.
Publish rules and code together: each needs the other.

## Crazy Slide upgrade
- Flight: speed-based jumps, smoothed air steering, jump buffer and coyote time, landing marker, dive/flare.
- Tracks: kicker ramps, pink boost routes, yellow shortcut, scenery per level.
- Five rival styles: safe, daring, shortcut, aggressive, clumsy.
- Modes: Practice, Race, Time Trial, Vs AI: Hard. Achievements and a 4th character.
- Saves sync by Google UID (needs the slideSaves rule in database.rules.json).

## Crazy Chess, Task 1
- Full-rules chess engine (public/games/chess-engine.js) and board: two players on one device, SAN history, undo, draws, resign, rematch, flip, sound.
- Added to the catalogue. Rule tests: node chess.test.cjs
- Not built yet: AI, online play, puzzles, mini-games, ratings and account saving.

## Crazy Chess, Task 2
- Play vs AI as White or Black, five levels, five personalities, thinking status, undo, resign, rematch.
- AI: public/games/chess-ai.js (runs in a Web Worker). Tests: node ai.test.cjs

## Crazy Chess, Task 3
- Home screen, statistics, match history, settings, local play with names.
- Online: quick match, private rooms, invite by code, reconnect, draw, resign, rematch (chess-home.js). Needs the new database.rules.json.
- Rule test: npm i --no-save targaryen && node firebase-rules.test.cjs

## Crazy Chess, Task 4
- Hidden Queen, Puzzle Rush, Checkmate in 1/2/3 (12/8/5 positions).
- Career, XP, coins, daily challenge, achievements, unlockable avatars, boards and piece colours.
- Leaderboards: global XP, weekly XP, Puzzle Rush, online rating, friends. Needs the new database.rules.json.
- Scores are sent by the player's browser; the rules limit ranges but cannot prove them.

## Hidden Queen redesign
- Full 8x8 board; one pawn secretly moves as a queen and looks identical. Ask about squares, then accuse a pawn. Three difficulties, paid hints.

## Hidden Queen (real game)
- Replaces the investigation puzzle: public/games/hidden-queen.html, local and online. Publish database.rules.json.
