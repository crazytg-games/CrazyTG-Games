import { useState } from 'react';
import type { FormEvent } from 'react';
import type { CrazyBirdStats } from '../data/games';
import { AVATARS, copyText } from '../lib/players';
import type { PlayerAccount } from '../lib/players';

export type SyncState = 'idle' | 'syncing' | 'ok' | 'error';

interface Props {
  open: boolean;
  onClose: () => void;
  account: PlayerAccount | null;
  stats: CrazyBirdStats;
  syncState: SyncState;
  onSave: (username: string, avatar: string) => Promise<void>;
}

export default function AccountModal({ open, onClose, account, stats, syncState, onSave }: Props) {
  const [username, setUsername] = useState(account?.username ?? '');
  const [avatar, setAvatar] = useState(account?.avatar ?? AVATARS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = username.trim().slice(0, 20);
    if (clean.length < 2) {
      setError('Pick a username with at least 2 characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSave(clean, avatar);
    } finally {
      setBusy(false);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Player account"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void submit(e)}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-cyan-400/30 bg-slate-950 p-5 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
      >
        <div>
          <h3 className="text-xl font-bold text-white">{account ? 'Your Player Account' : 'Create Player Account'}</h3>
          <p className="text-xs text-slate-400">
            Your profile is public so friends on any device can find you with your friend code.
          </p>
        </div>

        {account && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/25 bg-cyan-400/5 px-3 py-2.5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your Friend Code</div>
              <div className="font-display text-xl font-black text-cyan-300">{account.friendCode}</div>
            </div>
            <button
              type="button"
              onClick={() => void copyCode()}
              className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
        )}

        <label className="block text-xs text-slate-400">
          Username
          <input
            className={field}
            value={username}
            maxLength={20}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. SkyRacer"
            autoFocus
          />
        </label>

        <div>
          <span className="text-xs text-slate-400">Avatar</span>
          <div className="mt-1 grid grid-cols-6 gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAvatar(a)}
                aria-label={`Avatar ${a}`}
                aria-pressed={avatar === a}
                className={`h-11 rounded-xl text-2xl transition-colors cursor-pointer ${
                  avatar === a
                    ? 'bg-cyan-400/25 border border-cyan-300'
                    : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300 tabular-nums">
          <span>
            Best score: <strong className="text-white">{stats.bestScore}</strong>
          </span>
          <span>
            Coins: <strong className="text-amber-300">{stats.coins}</strong>
          </span>
        </div>

        {error && <p className="text-sm text-rose-400">{error}</p>}
        {!error && syncState === 'syncing' && <p className="text-xs text-slate-400">Syncing profile…</p>}
        {!error && syncState === 'ok' && account && (
          <p className="text-xs text-emerald-400">Profile synced — visible to players on all devices.</p>
        )}
        {!error && syncState === 'error' && (
          <p className="text-xs text-amber-300">
            Saved on this device, but the cloud sync failed. It will retry automatically.
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-white/10 cursor-pointer">
            Close
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Saving…' : account ? 'Save Changes' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
}
