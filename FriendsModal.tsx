import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  codeKey,
  copyText,
  fetchPlayers,
  findPlayers,
  HIGHWAY_TITLE,
  isOnline,
  mergeFriendProfiles,
  readFriends,
  sendInvite,
  timeAgo,
  writeFriends,
} from '../lib/players';
import type { Friend, PlayerAccount, PublicPlayer } from '../lib/players';

interface Props {
  open: boolean;
  onClose: () => void;
  account: PlayerAccount | null;
  onNeedAccount: () => void;
}

function PlayerAvatar({ player, className = 'h-10 w-10' }: { player: { avatar: string; customAvatar?: string; photoURL?: string }; className?: string }) {
  const src = player.customAvatar || player.photoURL;
  return src ? (
    <img src={src} alt="" referrerPolicy="no-referrer" className={`${className} rounded-full border border-white/15 object-cover`} />
  ) : (
    <span className={`${className} flex items-center justify-center text-2xl`}>{player.avatar}</span>
  );
}

export default function FriendsModal({ open, onClose, account, onNeedAccount }: Props) {
  const [friends, setFriends] = useState<Friend[]>(() => readFriends());
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [matches, setMatches] = useState<PublicPlayer[]>([]);
  const [copied, setCopied] = useState(false);
  const [invitingKey, setInvitingKey] = useState('');
  const [offline, setOffline] = useState(false);

  const updateFriends = useCallback((next: Friend[]) => {
    setFriends(next);
    writeFriends(next);
  }, []);

  /** Pull everyone's latest public profile and refresh the saved friends. */
  const refreshFriends = useCallback(async () => {
    try {
      const players = await fetchPlayers();
      setOffline(false);
      setFriends((prev) => {
        const next = mergeFriendProfiles(prev, players);
        writeFriends(next);
        return next;
      });
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void refreshFriends();
    const timer = window.setInterval(() => void refreshFriends(), 30000);
    return () => window.clearInterval(timer);
  }, [open, refreshFriends]);

  if (!open) return null;

  const addPlayer = (player: PublicPlayer) => {
    const key = codeKey(player.friendCode);
    if (friends.some((f) => codeKey(f.friendCode) === key)) {
      setError(`${player.username} is already on your friends list.`);
      return;
    }
    updateFriends([{ ...player, addedAt: Date.now() }, ...friends]);
    setMatches([]);
    setQuery('');
    setError('');
    setInfo(`${player.avatar} ${player.username} ${player.friendCode} added to your squad!`);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!account) return;
    const q = query.trim();
    if (!q) return;
    setBusy(true);
    setError('');
    setInfo('');
    setMatches([]);
    try {
      const players = await fetchPlayers();
      setOffline(false);
      const found = findPlayers(q, players, account.friendCode);
      if (found.length === 0) {
        setError(
          codeKey(q) === codeKey(account.friendCode)
            ? "That's your own friend code!"
            : `No player found for "${q}". Check the code or username and try again.`,
        );
      } else if (found.length === 1) {
        addPlayer(found[0]);
      } else {
        setMatches(found);
        setInfo('Several players match — pick one:');
      }
    } catch {
      setOffline(true);
      setError('Could not reach the player database. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const removeFriend = (friend: Friend) => {
    updateFriends(friends.filter((f) => codeKey(f.friendCode) !== codeKey(friend.friendCode)));
  };

  const invite = async (friend: Friend) => {
    if (!account) return;
    const key = codeKey(friend.friendCode);
    setInvitingKey(key);
    setError('');
    setInfo('');
    try {
      const room = await sendInvite(account, friend.friendCode);
      await copyText(`Join my ${HIGHWAY_TITLE} multiplayer room ${room} on CrazyTG Games! My code: ${account.friendCode}`);
      setInfo(
        `Invite sent to ${friend.username} — room ${room} (copied to your clipboard). They'll see it in their TG-Bot alerts.`,
      );
    } catch {
      setError(`Could not send the invite to ${friend.username}. Try again.`);
    } finally {
      setInvitingKey('');
    }
  };

  const copyCode = async () => {
    if (!account) return;
    if (await copyText(account.friendCode)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const field =
    'w-full rounded-lg border border-white/10 bg-slate-900/80 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400';
  const now = Date.now();
  const sorted = [...friends].sort(
    (a, b) => Number(isOnline(b, now)) - Number(isOnline(a, now)) || b.lastSeen - a.lastSeen,
  );
  const onlineCount = sorted.filter((f) => isOnline(f, now)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Friends and multiplayer squad"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-cyan-400/30 bg-slate-950 p-5 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-white">👥 Friends &amp; Multiplayer Squad</h3>
            <p className="text-xs text-slate-400">
              {friends.length} {friends.length === 1 ? 'friend' : 'friends'} · {onlineCount} online
              {offline && ' · offline — showing saved profiles'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>

        {!account ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-center space-y-3">
            <p className="text-sm text-slate-300">
              Create a player account to get your own <strong className="text-cyan-300">#TG-XXXX</strong> friend code and add friends.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNeedAccount();
              }}
              className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              Create Account
            </button>
          </div>
        ) : (
          <>
            {/* Own friend code */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/25 bg-cyan-400/5 px-3 py-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar player={account} className="h-12 w-12" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">{account.username}</div>
                  <div className="font-display text-lg font-black text-cyan-300">{account.friendCode}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void copyCode()}
                className="shrink-0 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer"
              >
                {copied ? 'Copied ✓' : '📋 Copy'}
              </button>
            </div>

            {/* Add friend */}
            <form onSubmit={(e) => void submit(e)} className="flex gap-2">
              <input
                className={field}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Friend code (#TG-AB12) or username"
                aria-label="Friend code or username"
              />
              <button
                type="submit"
                disabled={busy || !query.trim()}
                className="shrink-0 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Searching…' : 'Add Friend'}
              </button>
            </form>

            {error && <p className="text-sm text-rose-400">{error}</p>}
            {info && <p className="text-sm text-emerald-400">{info}</p>}

            {matches.length > 0 && (
              <ul className="space-y-2">
                {matches.map((p) => (
                  <li key={p.friendCode} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-white">
                      <PlayerAvatar player={p} className="h-9 w-9 shrink-0" />
                      <span className="min-w-0 truncate">{p.username} <span className="text-slate-400">{p.friendCode}</span></span>
                    </span>
                    <button
                      type="button"
                      onClick={() => addPlayer(p)}
                      className="shrink-0 rounded-lg bg-cyan-400 px-3 py-1 text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      Add
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Friends list */}
            {sorted.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-center text-sm text-slate-400">
                No friends yet — share your code, or enter a friend&apos;s code above.
              </p>
            ) : (
              <ul className="space-y-2">
                {sorted.map((f) => {
                  const online = isOnline(f, now);
                  const key = codeKey(f.friendCode);
                  return (
                    <li key={key} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar player={f} className="h-12 w-12 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="truncate text-sm text-white">{f.username}</strong>
                            <span className="text-xs text-slate-400">{f.friendCode}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 text-xs text-slate-300 tabular-nums">
                            <span className={online ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                              {online ? '● Online' : `○ Offline · seen ${timeAgo(f.lastSeen)}`}
                            </span>
                            <span>🏆 Best: {f.bestScore}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFriend(f)}
                          aria-label={`Remove ${f.username}`}
                          className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-white/10 hover:text-rose-300 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => void invite(f)}
                        disabled={invitingKey === key}
                        className="mt-2.5 w-full rounded-lg border border-orange-400/40 bg-orange-400/15 px-3 py-1.5 text-xs font-bold text-orange-200 hover:bg-orange-400/25 disabled:opacity-50 cursor-pointer"
                      >
                        {invitingKey === key ? 'Sending invite…' : `🏁 Invite to Multiplayer — ${HIGHWAY_TITLE}`}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
