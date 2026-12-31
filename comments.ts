export const COMMENTS_URL =
  'https://crazytg-games-default-rtdb.asia-southeast1.firebasedatabase.app/comments.json';
const CACHE_KEY = 'crazytgCommentsCacheV1';

export type CommentCategory = 'Feedback' | 'Bug' | 'Idea' | 'Praise';
export type DeviceType = 'Mobile' | 'Desktop';

export const COMMENT_CATEGORIES: CommentCategory[] = ['Feedback', 'Bug', 'Idea', 'Praise'];

export interface NewComment {
  name: string;
  rating: number;
  game: string;
  category: string;
  message: string;
  device: string;
  createdAt: number;
}

export interface CommunityComment extends NewComment {
  id: string;
}

export function detectDevice(): DeviceType {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua) || (coarse && window.innerWidth < 900)
    ? 'Mobile'
    : 'Desktop';
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseEntry(id: string, v: unknown): CommunityComment | null {
  if (!isRecord(v)) return null;
  const rating = Number(v.rating);
  const createdAt = Number(v.createdAt);
  return {
    id,
    name: typeof v.name === 'string' && v.name.trim() ? v.name : 'Anonymous',
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(1, Math.round(rating))) : 5,
    game: typeof v.game === 'string' ? v.game : 'General',
    category: typeof v.category === 'string' ? v.category : 'Feedback',
    message: typeof v.message === 'string' ? v.message : '',
    device: typeof v.device === 'string' ? v.device : 'Desktop',
    createdAt: Number.isFinite(createdAt) ? createdAt : 0,
  };
}

/** Converts Firebase's `{ pushId: {...} }` object into a newest-first array. */
export function toSortedComments(data: unknown): CommunityComment[] {
  if (!isRecord(data)) return [];
  const out: CommunityComment[] = [];
  for (const [id, v] of Object.entries(data)) {
    const c = parseEntry(id, v);
    if (c && c.message) out.push(c);
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export function readCachedComments(): CommunityComment[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list: CommunityComment[] = [];
    for (const item of parsed) {
      if (isRecord(item) && typeof item.id === 'string') {
        const c = parseEntry(item.id, item);
        if (c) list.push(c);
      }
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

function writeCache(list: CommunityComment[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list));
  } catch {
    /* storage full or unavailable — ignore */
  }
}

/** GET all comments from Firebase; falls back to the local cache if offline. */
export async function fetchComments(): Promise<{ comments: CommunityComment[]; offline: boolean }> {
  try {
    const res = await fetch(COMMENTS_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: unknown = await res.json();
    const comments = toSortedComments(data);
    writeCache(comments);
    return { comments, offline: false };
  } catch {
    return { comments: readCachedComments(), offline: true };
  }
}

/** POST one comment to Firebase. Throws if the request fails. */
export async function postComment(comment: NewComment): Promise<void> {
  const res = await fetch(COMMENTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(comment),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
