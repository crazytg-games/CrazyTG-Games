import type { CrazyBirdStats } from '../data/games';
import { codeKey, readFriends } from './players';
import type { PlayerAccount, PublicPlayer } from './players';

const READ_KEY = 'crazytgBotReadV1';

export type BotCategory = 'achievement' | 'leaderboard' | 'friends';
export interface BotNotice { id: string; category: BotCategory; icon: string; title: string; body: string; ts: number }

export function readReadIds(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(READ_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}
export function writeReadIds(ids: string[]): void {
  try { localStorage.setItem(READ_KEY, JSON.stringify(ids.slice(-200))); } catch { /* ignore */ }
}

interface Memory { best: number; streak: number; rank: number; friends: Record<string, number>; inbox: BotNotice[] }

const pick = (seed: number, lines: string[]) => lines[seed % lines.length];

/** Compares real data with what this account last saw; each event is announced once. */
export function updateBot({ account, stats, players }: { account: PlayerAccount | null; stats: CrazyBirdStats; players: PublicPlayer[] }): BotNotice[] {
  if (!account) return [];
  const me = codeKey(account.friendCode);
  const key = `crazytgBotV2:${me}`;
  let old: Memory | null = null;
  try { old = JSON.parse(localStorage.getItem(key) || 'null') as Memory | null; } catch { /* start fresh */ }

  const inbox = [...(old?.inbox ?? [])];
  const add = (id: string, category: BotCategory, icon: string, title: string, body: string) => {
    if (!inbox.some((n) => n.id === `${me}:${id}`)) inbox.unshift({ id: `${me}:${id}`, category, icon, title, body, ts: Date.now() });
  };

  const others = players.filter((p) => codeKey(p.friendCode) !== me);
  const rank = players.length ? others.filter((p) => p.bestScore > stats.bestScore).length + 1 : (old?.rank ?? 0);
  const friends = { ...(old?.friends ?? {}) };

  if (old && stats.bestScore > old.best) {
    const s = stats.bestScore;
    add(`best-${s}`, 'achievement', '🎯', 'New personal best', pick(s, [`You reached ${s} points. Nicely flown.`, `${s} is your new record. Great run.`, `Your best score is now ${s}.`]));
  }
  for (const days of [3, 7, 14]) {
    if (old && old.streak < days && stats.streak >= days) add(`streak-${days}-${new Date().toDateString()}`, 'achievement', '🔥', `${days}-day streak`, `You have played ${days} days in a row.`);
  }
  if (old?.rank && rank && rank !== old.rank) {
    const up = rank < old.rank;
    add(`rank-${old.rank}-${rank}-${stats.bestScore}`, 'leaderboard', up ? '📈' : '🏁', up ? 'You climbed the leaderboard' : 'Leaderboard update',
      up ? pick(rank, [`You moved up to #${rank}.`, `You now hold position #${rank}.`]) : pick(rank, [`Someone passed you. You are now #${rank}.`, `Your position is now #${rank}. A better run can win it back.`]));
  }
  const followed = new Set(readFriends().map((f) => codeKey(f.friendCode)));
  for (const p of others) {
    const k = codeKey(p.friendCode);
    if (!followed.has(k)) continue;
    if (k in friends && p.bestScore > friends[k]) {
      add(`friend-${k}-${p.bestScore}`, 'friends', p.avatar, `${p.username} set a new best`, pick(p.bestScore, [`${p.username} just reached ${p.bestScore} points.`, `Your friend ${p.username} raised their record to ${p.bestScore}.`]));
    }
    friends[k] = p.bestScore;
  }

  const next: Memory = { best: Math.max(stats.bestScore, old?.best ?? 0), streak: stats.streak, rank, friends, inbox: inbox.slice(0, 30) };
  try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
  return next.inbox;
}
