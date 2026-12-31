import type { CrazyBirdStats } from '../data/games';
import { codeKey } from './players';
import type { GameInvite, PlayerAccount, PublicPlayer } from './players';

const READ_KEY = 'crazytgBotReadV1';

export type BotCategory = 'streak' | 'leaderboard' | 'highway';

export interface BotNotice {
  id: string;
  category: BotCategory;
  icon: string;
  title: string;
  body: string;
  ts: number;
}

export function readReadIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(READ_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeReadIds(ids: string[]): void {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(ids.slice(-200)));
  } catch {
    /* storage unavailable — ignore */
  }
}

interface BuildInput {
  account: PlayerAccount | null;
  stats: CrazyBirdStats;
  players: PublicPlayer[];
  invites: GameInvite[];
  now: number;
}


/** Builds TG-Bot's alerts from the player's local stats and live Firebase data. */
export function buildNotices({ account, stats, players, invites, now }: BuildInput): BotNotice[] {
  const notices: BotNotice[] = [];

  /* Surface meaningful changes instead of repeating generic daily reminders. */
  if (account) {
    const myKey = codeKey(account.friendCode);
    const others = players.filter((p) => codeKey(p.friendCode) !== myKey);
    if (others.length > 0) {
      const ahead = others.filter((p) => p.bestScore > stats.bestScore).sort((x, y) => x.bestScore - y.bestScore);
      const rank = ahead.length + 1;
      const total = others.length + 1;
      const rival = ahead[0];
      if (rival) notices.push({
        id: `rival-${codeKey(rival.friendCode)}-${rival.bestScore}-${stats.bestScore}`,
        category: 'leaderboard', icon: rival.avatar, title: `${rival.username} is ahead`,
        body: `${rival.username} has ${rival.bestScore} points — ${rival.bestScore - stats.bestScore} ahead of your best. You're currently #${rank} of ${total}.`, ts: now,
      });
      else notices.push({
        id: `rival-top-${stats.bestScore}-${total}`, category: 'leaderboard', icon: '👑',
        title: 'You are leading the leaderboard',
        body: `Your best score of ${stats.bestScore} puts you at #1 among ${total} players. A new personal best will strengthen your lead.`, ts: now,
      });
    }
  } else notices.push({
    id: 'rival-no-account', category: 'leaderboard', icon: '👤', title: 'Create your player profile',
    body: 'Set up a unique player name to join the leaderboard and connect with other players.', ts: now,
  });

  /* Only show direct multiplayer invitations. */
  for (const inv of invites) {
    notices.push({
      id: `invite-${inv.id}`,
      category: 'highway',
      icon: '🏁',
      title: `${inv.fromName} invited you to race`,
      body: `${inv.fromAvatar} ${inv.fromName} ${inv.fromCode} wants a 1v1 in ${inv.game}. Room code: ${inv.room}. Multiplayer opens when the game launches.`,
      ts: inv.createdAt,
    });
  }

  return notices.sort((a, b) => b.ts - a.ts);
}
