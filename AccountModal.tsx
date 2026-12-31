import { useEffect, useState } from 'react';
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
  onSave: (username: string, avatar: string, customAvatar?: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  authBusy: boolean;
  authError: string;
}

function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function AccountModal({
  open,
  onClose,
  account,
  stats,
  syncState,
  onSave,
  onGoogleSignIn,
  onGoogleSignOut,
  authBusy,
  authError,
}: Props) {
  const [username, setUsername] = useState(account?.username ?? '');
  const [avatar, setAvatar] = useState(account?.avatar ?? AVATARS[0]);
  const [customAvatar, setCustomAvatar] = useState(account?.customAvatar ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Keep the form in step with the account (e.g. right after a Google sign-in).
  const accountName = account?.username;
  const accountAvatar = account?.avatar;
  const accountCustomAvatar = account?.customAvatar;
  const accountCode = account?.friendCode;
  useEffect(() => {
    setUsername(accountName ?? '');
    setAvatar(accountAvatar ?? AVATARS[0]);
    setCustomAvatar(accountCustomAvatar ?? '');
  }, [accountName, accountAvatar, accountCustomAvatar, accountCode]);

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
      await onSave(clean, avatar, customAvatar || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    setError('');
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.decoding = 'async';
      image.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('The selected image could not be opened.'));
      });
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      if (!side) throw new Error('The selected image is empty.');
      const sx = (image.naturalWidth - side) / 2;
      const sy = (image.naturalHeight - side) / 2;
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser could not process this image.');
      context.drawImage(image, sx, sy, side, side, 0, 0, 96, 96);
      setCustomAvatar(canvas.toDataURL('image/jpeg', 0.78));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process that image.');
    } finally {
      URL.revokeObjectURL(objectUrl);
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

        {account?.googleUid ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              {(customAvatar || account.customAvatar || account.photoURL) ? (
                <img
                  src={customAvatar || account.customAvatar || account.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-white/20"
                />
              ) : (
                <span className="text-2xl">{account.avatar}</span>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">{account.googleName ?? account.username}</div>
                <div className="text-[11px] text-emerald-400">Signed in with Google</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onGoogleSignOut()}
              disabled={authBusy}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void onGoogleSignIn()}
            disabled={authBusy}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
          >
            <GoogleIcon className="w-5 h-5" />
            {authBusy ? 'Opening Google…' : 'Sign in with Google'}
          </button>
        )}
        {authError && <p className="text-sm text-rose-400">{authError}</p>}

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
          />
        </label>

        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">Avatar</span>
            <label className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-400/20 cursor-pointer">
              📷 Upload Custom Avatar
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  void handleAvatarFile(file);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </div>
          {customAvatar && (
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-cyan-400/25 bg-cyan-400/5 p-2">
              <img src={customAvatar} alt="Custom avatar preview" className="h-14 w-14 rounded-full border border-cyan-300 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white">Custom avatar preview</p>
                <button type="button" onClick={() => setCustomAvatar('')} className="mt-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer">
                  Reset to Google / Default Avatar
                </button>
              </div>
            </div>
          )}
          <div className="mt-1 grid grid-cols-6 gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => { setAvatar(a); setCustomAvatar(''); }}
                aria-label={`Avatar ${a}`}
                aria-pressed={!customAvatar && avatar === a}
                className={`h-11 rounded-xl text-2xl transition-colors cursor-pointer ${
                  !customAvatar && avatar === a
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
