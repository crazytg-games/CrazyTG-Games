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
