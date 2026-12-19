# Google sign-in fix – deploy notes

Changed file: src/lib/players.ts (App.tsx and vercel.json unchanged).

1. Replace your repo contents with this project (or just src/lib/players.ts), commit and push.
2. Wait for the Vercel deploy, hard-reload the site, click "Sign in with Google" (a popup should open).
3. No Firebase or Google Cloud changes are needed.

If it still fails, open the browser console and send the "[CrazyTG auth]" line and any auth/... error code shown in the banner.

Realtime Database 401 is a separate issue (database rules reject unauthenticated requests) and is not changed here.
