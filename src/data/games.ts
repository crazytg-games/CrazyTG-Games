export type GameCategory = 'All' | 'Action' | 'Arcade' | 'Casual';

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
  accentColor: string;
}

export const PORTAL_CATEGORIES: GameCategory[] = ['All', 'Action', 'Arcade', 'Casual'];

export const PORTAL_GAMES: PortalGame[] = [
  {
    id: 'crazy-bird',
    title: 'Crazy Bird',
    tagline: 'Soar across 4 dynamic realms, unlock 7 birds with special powers, and chase daily quests.',
    categories: ['Arcade', 'Action'],
    playable: true,
    badge: 'HOT',
    accentColor: '#22d3ee',
  },
  {
    id: 'crazy-highway',
    title: 'Crazy Highway: Traffic Limits — Multiplayer',
    tagline:
      'High-speed 4-lane highway traffic racer with Nitro boosts, Near-Miss combos, Car Tuning Garage & 1v1 Live Multiplayer Room Codes!',
    categories: ['Action', 'Arcade'],
    playable: false,
    comingSoon: true,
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
