import type { CrazyBirdStats } from '../data/games';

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
}

export interface PublicPlayer {
  username: string;
  friendCode: string;
  avatar: string;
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
    return {
      username: v.username.trim().slice(0, 20),
      avatar: typeof v.avatar === 'string' && v.avatar ? v.avatar : AVATARS[0],
      friendCode: toDisplayCode(key),
    };
  } catch {
    return null;
  }
}

export function writeAccount(account: PlayerAccount): void {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    /* storage unavailable — ignore */
  }
}

/* ───────────── Firebase: public profiles ───────────── */

function parsePlayer(key: string, v: unknown): PublicPlayer | null {
  const code = normalizeCode(key);
  if (!code || !isRecord(v)) return null;
  return {
    username: typeof v.username === 'string' && v.username.trim() ? v.username.trim().slice(0, 20) : 'Player',
    friendCode: toDisplayCode(code),
    avatar: typeof v.avatar === 'string' && v.avatar ? v.avatar : AVATARS[0],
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

/* ───────────── Multiplayer invites (Crazy Highway: Traffic Limits) ───────────── */

export const HIGHWAY_TITLE = 'Crazy Highway: Traffic Limits';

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
