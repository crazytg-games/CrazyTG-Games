export type GameCategory = 'All' | 'Action' | 'Arcade' | 'Racing' | 'Casual';

export interface PortalGame {
  id: string;
  title: string;
  tagline: string;
  categories: Exclude<GameCategory, 'All'>[];
  playable: boolean;
  badge?: 'HOT';
  /** Extra pill badges shown on the card (e.g. "COMING SOON"). */
  badges?: string[];
  /** True for games that are announced but not yet released. */
  comingSoon?: boolean;
  /** Shown under the "New" sidebar filter. */
  isNew?: boolean;
  /** Shown under the "Trending" sidebar filter (HOT games are included too). */
  trending?: boolean;
  accentColor: string;
}

export const PORTAL_CATEGORIES: GameCategory[] = ['All', 'Action', 'Arcade', 'Racing', 'Casual'];

export const PORTAL_GAMES: PortalGame[] = [
  {
    id: 'crazy-bird',
    title: 'Crazy Bird',
    tagline: 'Soar across 4 dynamic realms, unlock 7 birds with special powers, and chase daily quests.',
    categories: ['Arcade', 'Action'],
    playable: true,
    badge: 'HOT',
    trending: true,
    accentColor: '#22d3ee',
  },
  {
    id: 'crazy-highway',
    title: 'Crazy Highway: Traffic Limits — Multiplayer',
    tagline:
      'High-speed 4-lane highway traffic racer with Nitro boosts, Near-Miss combos, Car Tuning Garage & 1v1 Live Multiplayer Room Codes!',
    categories: ['Action', 'Arcade', 'Racing'],
    playable: false,
    comingSoon: true,
    isNew: true,
    badges: ['COMING SOON', 'MULTIPLAYER', '3D RACING'],
    accentColor: '#f97316',
  },
];

export interface CrazyBirdStats {
  bestScore: number;
  coins: number;
  streak: number;
}

export function readCrazyBirdStats(): CrazyBirdStats {
  try {
    const bestScore = Math.max(0, parseInt(localStorage.getItem('crazyBirdHighScore') || '0', 10) || 0);
    const coins = Math.max(0, parseInt(localStorage.getItem('crazyBirdTotalCoinsV1') || '0', 10) || 0);
    const streak = Math.max(0, parseInt(localStorage.getItem('crazyBirdDailyStreakV1') || '0', 10) || 0);
    return { bestScore, coins, streak };
  } catch {
    return { bestScore: 0, coins: 0, streak: 0 };
  }
}

const RECENT_KEY = 'crazytgRecentGamesV1';
const LAST_PLAYED_KEY = 'crazytgLastPlayedDayV1';

/** Local calendar day as YYYY-MM-DD. */
export function localDay(ts: number = Date.now()): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function readRecentGames(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Remembers a launched game (newest first) and today's play date. */
export function recordGamePlayed(gameId: string): string[] {
  const next = [gameId, ...readRecentGames().filter((id) => id !== gameId)].slice(0, 12);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    localStorage.setItem(LAST_PLAYED_KEY, localDay());
  } catch {
    /* storage unavailable — ignore */
  }
  return next;
}

export function readLastPlayedDay(): string {
  try {
    return localStorage.getItem(LAST_PLAYED_KEY) || '';
  } catch {
    return '';
  }
}
