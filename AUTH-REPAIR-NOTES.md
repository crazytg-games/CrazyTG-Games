# CrazyTG Games — Firebase Auth Repair

This package contains a targeted client-side authentication reliability patch for the rebuild files.

## Files included
- `public/games/chess-home.js`: validates the parent sign-in bridge, detects account mismatch, retries one HTTP 401 with a forced token refresh, URL-encodes the ID token, and surfaces Firebase's response message without exposing the token.
- `src/lib/players.ts`: adds the optional `forceRefresh` argument to `idToken()` and exposes the current Firebase UID to same-origin game iframes.
- `src/components/CrazyTgAIHQ.tsx`: retries the AI endpoint once with a refreshed Firebase token after HTTP 401.

## Apply
Extract this ZIP into the project root and overwrite the matching files. Do not replace Firebase database rules just for this patch; the patch does not weaken or change security rules.

## Test status in this environment
- `node --check public/games/chess-home.js`: passed.
- `node chess.test.cjs`: passed.
- `node ai.test.cjs`: passed.
- Full TypeScript/lint/production build: not verified; dependency installation did not complete (`npm ci` timed out), and TypeScript reports missing `@types/node` and `vite/client` definitions.
- Firebase live account / two-device multiplayer: not testable from this local ZIP; must be verified against the deployed Firebase project after review.
- Hidden Queen: not claimed as fixed by this patch. The uploaded rebuild ZIP did not include an updated `hidden-queen.html` implementation.

This is a local repair package only. Nothing was pushed to GitHub or deployed to Vercel.
