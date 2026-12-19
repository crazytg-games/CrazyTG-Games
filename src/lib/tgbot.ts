import { localDay, readLastPlayedDay } from '../data/games';
import type { CrazyBirdStats } from '../data/games';
import { codeKey, HIGHWAY_TITLE } from './players';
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

function formatCountdown(ms: number): string {
  const totalHours = Math.max(1, Math.ceil(ms / 3600000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
}

/** Builds TG-Bot's alerts from the player's local stats and live Firebase data. */
export function buildNotices({ account, stats, players, invites, now }: BuildInput): BotNotice[] {
  const notices: BotNotice[] = [];
  const today = localDay(now);

  /* 1 · Daily streak reminder */
  const playedToday = readLastPlayedDay() === today;
  if (playedToday) {
    notices.push({
      id: `streak-safe-${today}`,
      category: 'streak',
      icon: '🔥',
      title: 'Streak secured for today',
      body:
        stats.streak > 0
          ? `Your ${stats.streak}-day streak is safe. Come back tomorrow to keep climbing toward the 14-day reward!`
          : 'Nice run! Come back tomorrow to start building your daily streak.',
      ts: now,
    });
  } else if (stats.streak > 0) {
    notices.push({
      id: `streak-risk-${today}`,
      category: 'streak',
      icon: '⏰',
      title: `Don't lose your ${stats.streak}-day streak!`,
      body: 'You have not played Crazy Bird yet today. Jump in for one run to keep your streak alive.',
      ts: now,
    });
  } else {
    notices.push({
      id: `streak-start-${today}`,
      category: 'streak',
      icon: '🎁',
      title: 'Start a daily streak',
      body: 'Play Crazy Bird every day to unlock the 14-day streak rewards.',
      ts: now,
    });
  }

  /* 2 · Leaderboard reset countdown + rival updates */
  const d = new Date(now);
  const daysToMonday = (8 - d.getUTCDay()) % 7 || 7;
  const nextReset = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + daysToMonday);
  notices.push({
    id: `reset-${nextReset}`,
    category: 'leaderboard',
    icon: '🏆',
    title: 'Weekly leaderboard reset',
    body: `The weekly rival race resets Monday 00:00 UTC — in ${formatCountdown(nextReset - now)}. Post your best score before then!`,
    ts: now - 1000,
  });

  if (!account) {
    notices.push({
      id: 'rival-no-account',
      category: 'leaderboard',
      icon: '👤',
      title: 'Join the leaderboard',
      body: 'Create your player account to get a #TG friend code, show up to rivals, and receive rival updates.',
      ts: now - 2000,
    });
  } else {
    const myKey = codeKey(account.friendCode);
    const others = players.filter((p) => codeKey(p.friendCode) !== myKey);
    if (others.length > 0) {
      const ahead = others
        .filter((p) => p.bestScore > stats.bestScore)
        .sort((a, b) => a.bestScore - b.bestScore);
      const rank = ahead.length + 1;
      const total = others.length + 1;
      const rival = ahead[0];
      if (rival) {
        notices.push({
          id: `rival-${codeKey(rival.friendCode)}-${rival.bestScore}-${stats.bestScore}`,
          category: 'leaderboard',
          icon: rival.avatar,
          title: `Rival alert: ${rival.username}`,
          body: `${rival.username} (${rival.friendCode}) is ${rival.bestScore - stats.bestScore} pts ahead of you with a best of ${rival.bestScore}. You're ranked #${rank} of ${total}.`,
          ts: now - 2000,
        });
      } else {
        notices.push({
          id: `rival-top-${stats.bestScore}-${total}`,
          category: 'leaderboard',
          icon: '👑',
          title: "You're #1!",
          body: `You lead all ${total} players with a best of ${stats.bestScore}. Defend your crown!`,
          ts: now - 2000,
        });
      }
    }
  }

  /* 3 · Crazy Highway: Traffic Limits multiplayer news + invites */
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
  notices.push({
    id: 'news-highway-1',
    category: 'highway',
    icon: '🚗',
    title: `${HIGHWAY_TITLE} — multiplayer news`,
    body: '1v1 Live Multiplayer Room Codes, Nitro boosts and the Car Tuning Garage are in development. Add friends now so you can invite them at launch.',
    ts: Date.UTC(2026, 11, 1),
  });

  return notices.sort((a, b) => b.ts - a.ts);
}
