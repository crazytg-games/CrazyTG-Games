import type { CrazyBirdStats } from '../data/games';

/** Firebase project config (public by design — access is controlled by Firebase security rules). */
export const firebaseConfig = {
  apiKey: 'AIzaSyB_Kn-NT0qJ8Iijk8KOitWWSgD-oAinD9g',
  authDomain: 'crazytg-games.firebaseapp.com', // overridden at runtime when the /__/auth proxy is live (see chooseAuthDomain)
  databaseURL: 'https://crazytg-games-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'crazytg-games',
  storageBucket: 'crazytg-games.firebasestorage.app',
  messagingSenderId: '145909024758',
  appId: '1:145909024758:web:3c0ad0beab1ec78fd6a9d7',
};

/** Your existing Firebase Realtime Database (REST API, no SDK needed). */
export const DB_URL = 'https://crazytg-games-default-rtdb.asia-southeast1.firebasedatabase.app';
export const PLAYERS_URL = `${DB_URL}/players.json`;

const ACCOUNT_KEY = 'crazytgAccountV1';
const FRIENDS_KEY = 'crazytgFriendsV1';

/** A friend counts as Online when their lastSeen is within this window. */
export const ONLINE_WINDOW_MS = 5 * 60 * 1000;

export const AVATARS = ['🐦', '🦊', '🐼', '🐯', '🦁', '🐸', '🐙', '🦄', '🐲', '🤖', '👾', '🚀'];

export interface PlayerAccount {
  username: string;
  avatar: string;
  /** Display form, e.g. "#TG-AB12". */
  friendCode: string;
  /** Set when the account is linked to a Google sign-in. */
  googleUid?: string;
  /** Full Google display name (used to auto-fill feedback). */
  googleName?: string;
  /** Google profile photo URL. */
  photoURL?: string;
}

export interface PublicPlayer {
  username: string;
  friendCode: string;
  avatar: string;
  photoURL?: string;
  bestScore: number;
  coins: number;
  lastSeen: number;
}

export interface Friend extends PublicPlayer {
  addedAt: number;
}

export interface GameInvite {
  id: string;
  fromName: string;
  fromCode: string;
  fromAvatar: string;
  game: string;
  room: string;
  createdAt: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/* ───────────── Friend codes ─────────────
 * Firebase keys cannot contain "#", and "#" would also be treated as a URL
 * fragment, so the database key is "TG-AB12" while players see "#TG-AB12".
 */

/** Turns "#tg-ab12", "TG-AB12", "tgab12" or "ab12" into the key "TG-AB12" (or null). */
export function normalizeCode(input: string): string | null {
  const s = input.trim().toUpperCase().replace(/^#/, '').replace(/\s+/g, '');
  if (/^TG-[A-Z0-9]{4}$/.test(s)) return s;
  if (/^TG[A-Z0-9]{4}$/.test(s)) return `TG-${s.slice(2)}`;
  if (/^[A-Z0-9]{4}$/.test(s)) return `TG-${s}`;
  return null;
}

export function toDisplayCode(key: string): string {
  return `#${key}`;
}

export function codeKey(displayCode: string): string {
  return normalizeCode(displayCode) ?? '';
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return out;
}

const playerUrl = (key: string) => `${DB_URL}/players/${encodeURIComponent(key)}.json`;

/** Creates a unique `#TG-XXXX` code, checking Firebase so two players never share one. */
export async function createFriendCode(): Promise<string> {
  let key = `TG-${randomChars(4)}`;
  for (let attempt = 0; attempt < 6; attempt++) {
    key = `TG-${randomChars(4)}`;
    try {
      const res = await fetch(playerUrl(key), { cache: 'no-store' });
      if (!res.ok) break; // can't verify right now — use this code
      const existing: unknown = await res.json();
      if (existing === null) return toDisplayCode(key);
    } catch {
      break; // offline — use this code, it syncs later
    }
  }
  return toDisplayCode(key);
}

/* ───────────── Local account ───────────── */

export function readAccount(): PlayerAccount | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (!isRecord(v)) return null;
    const key = typeof v.friendCode === 'string' ? normalizeCode(v.friendCode) : null;
    if (!key || typeof v.username !== 'string' || !v.username.trim()) return null;
    const account: PlayerAccount = {
      username: v.username.trim().slice(0, 20),
      avatar: typeof v.avatar === 'string' && v.avatar ? v.avatar : AVATARS[0],
      friendCode: toDisplayCode(key),
    };
    if (typeof v.googleUid === 'string' && v.googleUid) account.googleUid = v.googleUid;
    if (typeof v.googleName === 'string' && v.googleName) account.googleName = v.googleName.slice(0, 40);
    if (typeof v.photoURL === 'string' && v.photoURL) account.photoURL = v.photoURL;
    return account;
  } catch {
    return null;
  }
}

export function clearAccount(): void {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    /* storage unavailable — ignore */
  }
}

export function writeAccount(account: PlayerAccount): void {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    /* storage unavailable — ignore */
  }
}

/* ───────────── Google sign-in (Firebase Auth loaded from the official ESM CDN) ─────────────
 * Why sign-in used to "succeed" at Google but never create a Firebase user:
 * with `authDomain` on a different origin than the site (firebaseapp.com vs vercel.app),
 * modern browsers partition that cross-site iframe's storage, so the page returning from
 * Google can never read the sign-in result. `signInWithIdp` is then never called, no user
 * is created, and `getRedirectResult()` quietly resolves to null.
 * Fix (Firebase "redirect best practices"):
 *   1. Popup sign-in is the primary flow (it does not depend on cross-site storage).
 *   2. When `/__/auth/*` is proxied through this site (see vercel.json), `authDomain` is
 *      the site's own host, which makes redirect sign-in same-origin and reliable too.
 *      The proxy is probed at startup; if it is not serving Firebase's helper files we
 *      fall back to the Firebase domain instead of pointing at a broken proxy.
 *   3. A redirect that returns without a user is reported as an error, never silently.
 */

const FIREBASE_VERSION = '11.0.2';
const FIREBASE_APP_URL = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`;
const FIREBASE_AUTH_URL = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`;

/** Hosts that proxy `/__/auth/*` to Firebase (vercel.json) and are authorised in Firebase + Google Cloud. */
const PROXIED_AUTH_HOSTS = ['crazytg-games.vercel.app'];
/** Where Firebase hosts its auth helper pages; always valid and authorised. */
const DEFAULT_AUTH_DOMAIN = 'crazytg-games.firebaseapp.com';
/** sessionStorage flag set just before a redirect sign-in starts. */
const REDIRECT_PENDING_KEY = 'crazytgAuthRedirectPendingV1';
const REDIRECT_PENDING_MAX_AGE_MS = 10 * 60 * 1000;

interface FirebaseUserLike {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  email: string | null;
}

interface FirebaseCredentialLike {
  user: FirebaseUserLike;
}

interface FirebaseAppModule {
  initializeApp(config: Record<string, string>): unknown;
  getApps(): unknown[];
  getApp(): unknown;
}

interface FirebaseAuthModule {
  getAuth(app: unknown): unknown;
  GoogleAuthProvider: new () => { setCustomParameters(params: Record<string, string>): void };
  signInWithPopup(auth: unknown, provider: unknown): Promise<FirebaseCredentialLike>;
  signInWithRedirect(auth: unknown, provider: unknown): Promise<void>;
  getRedirectResult(auth: unknown): Promise<FirebaseCredentialLike | null>;
  onAuthStateChanged(
    auth: unknown,
    next: (user: FirebaseUserLike | null) => void,
    error?: (e: unknown) => void,
  ): () => void;
  signOut(auth: unknown): Promise<void>;
}

interface FirebaseHandles {
  auth: unknown;
  authMod: FirebaseAuthModule;
  authDomain: string;
}

export interface GoogleUser {
  uid: string;
  displayName: string;
  photoURL: string;
  email: string;
}

async function importFromCdn<T>(url: string): Promise<T> {
  // The variable URL keeps Vite from trying to bundle the remote Firebase ESM module.
  const mod: unknown = await import(/* @vite-ignore */ url);
  return mod as T;
}

/**
 * True when this site really serves Firebase's auth helper files at `/__/auth/*`
 * (i.e. the reverse proxy in vercel.json is live). A missing proxy answers 404 or
 * the SPA's HTML, so we require a 200 with a JavaScript content type.
 */
async function isAuthProxyWorking(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch('/__/auth/iframe.js', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    const type = res.headers.get('content-type') ?? '';
    return res.ok && /javascript|ecmascript/i.test(type);
  } catch {
    return false;
  }
}

async function chooseAuthDomain(): Promise<string> {
  if (typeof location !== 'undefined' && PROXIED_AUTH_HOSTS.includes(location.hostname)) {
    if (await isAuthProxyWorking()) return location.host;
    console.warn(
      '[CrazyTG auth] /__/auth/* is not being proxied to Firebase on this site; using',
      DEFAULT_AUTH_DOMAIN,
      'instead. Popup sign-in still works; check vercel.json is deployed.',
    );
  }
  return DEFAULT_AUTH_DOMAIN;
}

async function initializeFirebase(): Promise<FirebaseHandles> {
  const [appMod, authMod, authDomain] = await Promise.all([
    importFromCdn<FirebaseAppModule>(FIREBASE_APP_URL),
    importFromCdn<FirebaseAuthModule>(FIREBASE_AUTH_URL),
    chooseAuthDomain(),
  ]);
  const app =
    appMod.getApps().length > 0 ? appMod.getApp() : appMod.initializeApp({ ...firebaseConfig, authDomain });
  // getAuth() uses Firebase's default persistence (IndexedDB, then localStorage) and
  // registers the popup/redirect resolver, which also completes any pending redirect.
  const auth = authMod.getAuth(app);
  return { auth, authMod, authDomain };
}

// Memoised, started as soon as this module loads so the SDK is ready long before a click.
// It never throws at import time: failures surface when auth is used.
let firebasePromise: Promise<FirebaseHandles> | null = null;
let firebaseHandles: FirebaseHandles | null = null;

function ensureFirebase(): Promise<FirebaseHandles> {
  if (!firebasePromise) {
    firebasePromise = initializeFirebase().then(
      (h) => {
        firebaseHandles = h;
        return h;
      },
      (error: unknown) => {
        firebasePromise = null; // allow a retry on the next call
        throw error;
      },
    );
  }
  return firebasePromise;
}
void ensureFirebase().catch(() => undefined);

let redirectResultPromise: Promise<FirebaseCredentialLike | null> | null = null;

function getPendingRedirectResult(handles: FirebaseHandles): Promise<FirebaseCredentialLike | null> {
  if (!redirectResultPromise) redirectResultPromise = handles.authMod.getRedirectResult(handles.auth);
  return redirectResultPromise;
}

function toGoogleUser(u: FirebaseUserLike): GoogleUser {
  const email = u.email ?? '';
  return {
    uid: u.uid,
    displayName: (u.displayName ?? '').trim() || email.split('@')[0] || 'Player',
    photoURL: u.photoURL ?? '',
    email,
  };
}

function markRedirectPending(): void {
  try {
    sessionStorage.setItem(REDIRECT_PENDING_KEY, String(Date.now()));
  } catch {
    /* storage unavailable — ignore */
  }
}

/** Returns true (and clears the flag) if a redirect sign-in was started recently in this tab. */
function takeRedirectPending(): boolean {
  try {
    const raw = sessionStorage.getItem(REDIRECT_PENDING_KEY);
    if (!raw) return false;
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    return Date.now() - Number(raw) < REDIRECT_PENDING_MAX_AGE_MS;
  } catch {
    return false;
  }
}

function clearRedirectPending(): void {
  try {
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
  } catch {
    /* ignore */
  }
}

function errorCode(error: unknown): string {
  return isRecord(error) && typeof error.code === 'string' ? error.code : '';
}

/**
 * Opens Google sign-in in a popup. Only if the browser cannot open a popup (blocked, or an
 * in-app browser) does it fall back to a full-page redirect. The popup call happens
 * synchronously inside the click whenever Firebase is already loaded (it normally is).
 */
export async function signInWithGoogle(): Promise<GoogleUser> {
  const { auth, authMod } = firebaseHandles ?? (await ensureFirebase());
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await authMod.signInWithPopup(auth, provider);
    return toGoogleUser(cred.user);
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      markRedirectPending();
      try {
        await authMod.signInWithRedirect(auth, provider);
      } catch (redirectError: unknown) {
        clearRedirectPending();
        throw redirectError;
      }
      // The page navigates away; never resolve so no false "failed" state is shown.
      return await new Promise<GoogleUser>(() => undefined);
    }
    throw error;
  }
}

export async function signOutGoogle(): Promise<void> {
  const { auth, authMod } = firebaseHandles ?? (await ensureFirebase());
  await authMod.signOut(auth);
}

/**
 * Persistent auth listener. Popup, redirect and returning-session sign-ins all reach
 * the same callback through Firebase's auth-state observer; the explicit redirect-result
 * read only exists to surface redirect errors. Duplicate notifications for the same UID
 * are coalesced, and a sign-out resets the guard for the next login.
 */
export function subscribeGoogleAuth(
  callback: (user: GoogleUser | null) => void,
  onError?: (error: unknown) => void,
): () => void {
  let cancelled = false;
  let unsubscribe: (() => void) | null = null;
  let lastDeliveredUid: string | null | undefined;

  const deliver = (user: FirebaseUserLike | null): void => {
    if (cancelled) return;
    const googleUser = user ? toGoogleUser(user) : null;
    const uid = googleUser?.uid ?? null;
    if (lastDeliveredUid === uid) return;
    lastDeliveredUid = uid;
    callback(googleUser);
  };

  const reportError = (error: unknown): void => {
    if (!cancelled) onError?.(error);
  };

  void ensureFirebase()
    .then(async (handles) => {
      if (cancelled) return;
      // Firebase finishes any pending redirect sign-in before the first observer call,
      // so the first emission already includes a user returning from Google.
      unsubscribe = handles.authMod.onAuthStateChanged(
        handles.auth,
        (user) => deliver(user),
        (error) => reportError(error),
      );

      const redirectWasStarted = takeRedirectPending();
      let credential: FirebaseCredentialLike | null = null;
      try {
        credential = await getPendingRedirectResult(handles);
      } catch (error: unknown) {
        reportError(error);
        return;
      }
      if (credential?.user) {
        deliver(credential.user);
      } else if (redirectWasStarted) {
        // We left for Google and came back, but Firebase has no sign-in to show for it.
        const auth = handles.auth as { currentUser?: FirebaseUserLike | null };
        if (!auth.currentUser) reportError({ code: 'crazytg/redirect-lost', authDomain: handles.authDomain });
      }
    })
    .catch(reportError);

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}

/** Turns a Firebase Auth error into a short, readable message. */
export function describeAuthError(err: unknown): string {
  const code = isRecord(err) && typeof err.code === 'string' ? err.code : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'The sign-in window was closed before finishing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window was already open. Finish it, or close it and try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in pop-up. Allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This website is not an authorised domain in Firebase Authentication yet.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled in the Firebase console yet.';
    case 'auth/network-request-failed':
      return 'Network error — check your connection and try again.';
    case 'auth/web-storage-unsupported':
      return 'This browser is blocking the storage needed to finish Google sign-in.';
    case 'auth/redirect-cancelled-by-user':
      return 'Google sign-in was cancelled before it finished.';
    case 'auth/redirect-operation-pending':
      return 'A Google sign-in redirect is already in progress. Reload the page and try again.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser cannot run Google sign-in here. Open the site in Chrome or Safari and try again.';
    case 'crazytg/redirect-lost':
      return 'Google sign-in did not finish: your browser blocked the storage needed to complete it. Allow pop-ups for this site and tap Sign in with Google again, or open the site in Chrome or Safari.';
    default:
      // Include Firebase's error code in the in-app banner. This makes redirect
      // configuration failures diagnosable without exposing tokens or credentials.
      return code
        ? `Google sign-in failed (${code}). Check the Firebase and Google OAuth redirect settings.`
        : 'Google sign-in failed. Please try again.';
  }
}

const googleLinkUrl = (uid: string) => `${DB_URL}/googleLinks/${encodeURIComponent(uid)}.json`;

/**
 * Builds the player account for a Google user. The friend code is stable:
 * same device → kept; another device → looked up in `googleLinks/{uid}`; an existing guest
 * account is upgraded in place so friends are not lost; otherwise a new code is created.
 */
export async function resolveGoogleAccount(user: GoogleUser, existing: PlayerAccount | null): Promise<PlayerAccount> {
  let friendCode: string | null = null;

  if (existing && existing.googleUid === user.uid) {
    friendCode = existing.friendCode;
  } else {
    try {
      const res = await fetch(googleLinkUrl(user.uid), { cache: 'no-store' });
      if (res.ok) {
        const linked: unknown = await res.json();
        const key = typeof linked === 'string' ? normalizeCode(linked) : null;
        if (key) friendCode = toDisplayCode(key);
      }
    } catch {
      /* offline — fall through */
    }
    if (!friendCode && existing && !existing.googleUid) friendCode = existing.friendCode;
    if (!friendCode) friendCode = await createFriendCode();
  }

  const keep = existing && existing.googleUid === user.uid ? existing : null;
  const account: PlayerAccount = {
    username: user.displayName.slice(0, 20),
    avatar: keep?.avatar ?? existing?.avatar ?? AVATARS[0],
    friendCode,
    googleUid: user.uid,
    googleName: user.displayName.slice(0, 40),
    ...(user.photoURL ? { photoURL: user.photoURL } : {}),
  };
  // Keep a username the player customised on this account.
  if (keep && keep.username && keep.username !== keep.googleName?.slice(0, 20)) account.username = keep.username;

  try {
    await fetch(googleLinkUrl(user.uid), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(codeKey(friendCode)),
    });
  } catch {
    /* link will be written on the next sign-in */
  }
  return account;
}

/* ───────────── Firebase: public profiles ───────────── */

function parsePlayer(key: string, v: unknown): PublicPlayer | null {
  const code = normalizeCode(key);
  if (!code || !isRecord(v)) return null;
  return {
    username: typeof v.username === 'string' && v.username.trim() ? v.username.trim().slice(0, 20) : 'Player',
    friendCode: toDisplayCode(code),
    avatar: typeof v.avatar === 'string' && v.avatar ? v.avatar : AVATARS[0],
    ...(typeof v.photoURL === 'string' && v.photoURL ? { photoURL: v.photoURL } : {}),
    bestScore: num(v.bestScore),
    coins: num(v.coins),
    lastSeen: num(v.lastSeen),
  };
}

/** PUT the player's public profile to `players/{friendCode}.json`. Throws on failure. */
export async function publishProfile(account: PlayerAccount, stats: CrazyBirdStats): Promise<void> {
  const profile: PublicPlayer = {
    username: account.username,
    friendCode: account.friendCode,
    avatar: account.avatar,
    ...(account.photoURL ? { photoURL: account.photoURL } : {}),
    bestScore: stats.bestScore,
    coins: stats.coins,
    lastSeen: Date.now(),
  };
  const res = await fetch(playerUrl(codeKey(account.friendCode)), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/** GET every public profile from `players.json`. Throws on failure. */
export async function fetchPlayers(): Promise<PublicPlayer[]> {
  const res = await fetch(PLAYERS_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  if (!isRecord(data)) return [];
  const out: PublicPlayer[] = [];
  for (const [key, v] of Object.entries(data)) {
    const p = parsePlayer(key, v);
    if (p) out.push(p);
  }
  return out;
}

export function isOnline(player: PublicPlayer, now: number = Date.now()): boolean {
  return now - player.lastSeen < ONLINE_WINDOW_MS && player.lastSeen > 0;
}

/** Finds players by friend code (exact) or username (exact, then partial), excluding yourself. */
export function findPlayers(query: string, players: PublicPlayer[], selfCode: string): PublicPlayer[] {
  const q = query.trim();
  if (!q) return [];
  const selfKey = codeKey(selfCode);
  const others = players.filter((p) => codeKey(p.friendCode) !== selfKey);

  const key = normalizeCode(q);
  if (key) {
    const byCode = others.filter((p) => codeKey(p.friendCode) === key);
    if (byCode.length > 0) return byCode;
  }
  const lower = q.replace(/^#/, '').toLowerCase();
  const exact = others.filter((p) => p.username.toLowerCase() === lower);
  if (exact.length > 0) return exact;
  return others.filter((p) => p.username.toLowerCase().includes(lower)).slice(0, 8);
}

/* ───────────── Friends list (local, with live profile refresh) ───────────── */

export function readFriends(): Friend[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(FRIENDS_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    const out: Friend[] = [];
    for (const item of parsed) {
      if (!isRecord(item) || typeof item.friendCode !== 'string') continue;
      const key = normalizeCode(item.friendCode);
      const p = key ? parsePlayer(key, item) : null;
      if (p) out.push({ ...p, addedAt: num(item.addedAt) });
    }
    return out;
  } catch {
    return [];
  }
}

export function writeFriends(friends: Friend[]): void {
  try {
    localStorage.setItem(FRIENDS_KEY, JSON.stringify(friends));
  } catch {
    /* storage unavailable — ignore */
  }
}

/** Refreshes saved friends with their latest public profile. */
export function mergeFriendProfiles(friends: Friend[], players: PublicPlayer[]): Friend[] {
  const byKey = new Map<string, PublicPlayer>();
  for (const p of players) byKey.set(codeKey(p.friendCode), p);
  return friends.map((f) => {
    const fresh = byKey.get(codeKey(f.friendCode));
    return fresh ? { ...fresh, addedAt: f.addedAt } : f;
  });
}

/* ───────────── Multiplayer invites (Crazy Limit) ───────────── */

export const HIGHWAY_TITLE = 'Crazy Limit';

/** POSTs an invite to `invites/{friendCode}.json` and returns the room code. */
export async function sendInvite(from: PlayerAccount, toFriendCode: string): Promise<string> {
  const room = randomChars(4);
  const body: Omit<GameInvite, 'id'> = {
    fromName: from.username,
    fromCode: from.friendCode,
    fromAvatar: from.avatar,
    game: HIGHWAY_TITLE,
    room,
    createdAt: Date.now(),
  };
  const res = await fetch(`${DB_URL}/invites/${encodeURIComponent(codeKey(toFriendCode))}.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return room;
}

/** Invites addressed to you from the last 24 hours, newest first. */
export async function fetchInvites(myFriendCode: string): Promise<GameInvite[]> {
  const res = await fetch(`${DB_URL}/invites/${encodeURIComponent(codeKey(myFriendCode))}.json`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  if (!isRecord(data)) return [];
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const out: GameInvite[] = [];
  for (const [id, v] of Object.entries(data)) {
    if (!isRecord(v)) continue;
    const createdAt = num(v.createdAt);
    if (createdAt < cutoff) continue;
    out.push({
      id,
      fromName: typeof v.fromName === 'string' ? v.fromName.slice(0, 20) : 'A friend',
      fromCode: typeof v.fromCode === 'string' ? v.fromCode : '',
      fromAvatar: typeof v.fromAvatar === 'string' && v.fromAvatar ? v.fromAvatar : AVATARS[0],
      game: typeof v.game === 'string' ? v.game : HIGHWAY_TITLE,
      room: typeof v.room === 'string' ? v.room.slice(0, 8) : '',
      createdAt,
    });
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

/* ───────────── Misc ───────────── */

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function timeAgo(ts: number): string {
  if (!ts) return 'a while ago';
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
