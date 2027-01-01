export type GameCategory = 'All' | 'Action' | 'Arcade' | 'Racing' | 'Casual';

export interface GameControl {
  keys: string;
  action: string;
}

export interface PortalGame {
  id: string;
  title: string;
  /** One-line summary, used by search. */
  tagline: string;
  /** Full description shown on the game page. */
  description: string;
  /** Controls guide shown on the game page. */
  controls: GameControl[];
  categories: Exclude<GameCategory, 'All'>[];
  /** Short badges shown on cards, e.g. "Arcade", "Multiplayer", "3D Racing". */
  tags: string[];
  playable: boolean;
  badge?: 'HOT';
  /** True for games that are announced but not yet released. */
  comingSoon?: boolean;
  /** Shown under the "New" sidebar filter. */
  isNew?: boolean;
  /** Shown under the "Trending" sidebar filter (HOT games are included too). */
  trending?: boolean;
  featured?: boolean;
  /** Cover image served from /public (optional — a fallback is drawn if it is missing). */
  cover?: string;
  /** Older titles this game used to go by, so earlier comments still show up on its page. */
  legacyTitles?: string[];
  accentColor: string;
}

export const PORTAL_CATEGORIES: GameCategory[] = ['All', 'Action', 'Arcade', 'Racing', 'Casual'];

export const PORTAL_GAMES: PortalGame[] = [
  {
    id: 'crazy-bird',
    title: 'Crazy Bird',
    tagline: 'Soar across 4 dynamic realms, unlock 7 birds with special powers, and chase daily quests.',
    description:
      'Soar across four shifting realms — Daylight, Sunset & Night, Underwater, and Deep Space. Unlock seven unique birds in the store, master Frost Slow-Mo and Shield power-ups, complete daily quests, keep your 14-day streak rewards going, and climb the leaderboard.',
    controls: [
      { keys: 'Space / Click / Tap', action: 'Flap' },
      { keys: 'C', action: 'Frost Slow-Mo' },
      { keys: 'P', action: 'Pause' },
    ],
    categories: ['Arcade', 'Action'],
    tags: ['Arcade', 'Action'],
    playable: true,
    badge: 'HOT',
    trending: true,
    featured: true,
    accentColor: '#22d3ee',
  },
  {
    id: 'crazy-chess',
    title: 'Crazy Chess',
    tagline: 'Full-rules chess against five AI personalities or a friend.',
    description: 'Play full-rules chess against the AI or a friend on the same device: castling, en passant, promotion, draw detection, move history and undo.',
    controls: [{ keys: 'Click / Tap', action: 'Select a piece, then a square' }],
    categories: ['Casual'],
    tags: ['Casual', 'Board'],
    playable: true,
    isNew: true,
    featured: true,
    accentColor: '#67e8f9',
  },
  {
    id: 'crazy-slide',
    title: 'Crazy Slide',
    tagline: 'Race 5 rivals down water slides, jump and glide to lower tracks.',
    description: 'Race down stacked water slides against 5 rivals. Jump from the ramps, hold Space to glide, and land on the slides below. Collect coins, unlock colours and beat your best times across 3 levels.',
    controls: [
      { keys: 'WASD / Arrows', action: 'Steer, dive and brake' },
      { keys: 'Space', action: 'Jump, hold to glide' },
      { keys: 'P', action: 'Pause' },
    ],
    categories: ['Arcade'],
    tags: ['Arcade', '3D Racing'],
    playable: true,
    isNew: true,
    featured: true,
    accentColor: '#38bdf8',
  },

];

export function getGameById(id: string): PortalGame | undefined {
  return PORTAL_GAMES.find((g) => g.id === id);
}

export interface HomeRow {
  id: string;
  title: string;
  select: (game: PortalGame) => boolean;
}

/** Horizontal rows shown on the home page (CrazyGames-style). */
export const HOME_ROWS: HomeRow[] = [
  { id: 'top-picks', title: 'Top Picks For You', select: () => true },
  { id: 'featured', title: 'Featured Games', select: (g) => Boolean(g.featured) },
  {
    id: 'racing-multiplayer',
    title: 'Racing & Multiplayer',
    select: (g) => g.categories.includes('Racing') || g.tags.includes('Multiplayer'),
  },
  { id: 'arcade', title: 'Arcade', select: (g) => g.categories.includes('Arcade') },
];

/** True when a stored comment's game tag belongs to the given game (current or legacy title). */
export function commentBelongsToGame(commentGame: string, gameId: string, gameTitle: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase();
  const tag = norm(commentGame);
  if (tag === norm(gameTitle)) return true;
  const game = getGameById(gameId);
  return Boolean(game?.legacyTitles?.some((t) => norm(t) === tag));
}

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
