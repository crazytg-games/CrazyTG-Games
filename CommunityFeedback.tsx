import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  COMMENT_CATEGORIES,
  detectDevice,
  fetchComments,
  postComment,
  readCachedComments,
} from '../lib/comments';
import type { CommunityComment } from '../lib/comments';
import { commentBelongsToGame } from '../data/games';

interface Props {
  /** Id of the game this feedback wall belongs to (e.g. "crazy-bird"). */
  gameId: string;
  /** Title of the game — new comments are tagged with it, and only its comments are shown. */
  gameTitle: string;
  /** Increment to open the feedback modal from elsewhere (e.g. a "Suggest" button). */
  openSignal?: number;
  /** Player name (the Google name when signed in), auto-filled into the form. */
  defaultName?: string;
}

function Stars({ value }: { value: number }) {
  return (
    <span aria-label={`${value} out of 5 stars`} className="text-amber-400 tracking-tight">
      {'★'.repeat(value)}
      <span className="text-slate-600">{'★'.repeat(5 - value)}</span>
    </span>
  );
}

function timeAgo(ts: number): string {
  if (!ts) return '';
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function CommunityFeedback({ gameId, gameTitle, openSignal = 0, defaultName = '' }: Props) {
  const [allComments, setAllComments] = useState<CommunityComment[]>(() => readCachedComments());
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState<string>(COMMENT_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Strictly this game's comments only.
  const comments = useMemo(
    () => allComments.filter((c) => commentBelongsToGame(c.game, gameId, gameTitle)),
    [allComments, gameId, gameTitle],
  );

  const refresh = useCallback(async () => {
    const result = await fetchComments();
    setAllComments(result.comments);
    setOffline(result.offline);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (open && defaultName) setName(defaultName);
  }, [open, defaultName]);

  // Only react to signal changes after mount, so a stale signal never pops the form open.
  const lastSignal = useRef(openSignal);
  useEffect(() => {
    if (openSignal !== lastSignal.current) {
      lastSignal.current = openSignal;
      setOpen(true);
    }
  }, [openSignal]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanMsg = message.trim();
    if (cleanMsg.length < 3) {
      setError('Please write a short message.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await postComment({
        name: name.trim().slice(0, 40) || 'Anonymous',
        rating,
        game: gameTitle,
        category,
        message: cleanMsg.slice(0, 1000),
        device: detectDevice(),
        createdAt: Date.now(),
      });
      setMessage('');
      setOpen(false);
      await refresh();
    } catch {
      setError('Could not send your comment. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const field =
    'w-full rounded-lg border border-white/10 bg-slate-900/80 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400';

  return (
    <section id="community" className="w-full scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">{gameTitle} Comments &amp; Feedback</h2>
          <p className="text-sm text-slate-400">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'} about {gameTitle}, newest first.
            {offline && ' (Offline — showing saved comments.)'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300"
        >
          Leave Feedback
        </button>
      </div>

      <div className="mt-6 grid gap-3">
        {loading && comments.length === 0 && <p className="text-slate-400">Loading comments…</p>}
        {!loading && comments.length === 0 && (
          <p className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-slate-400">
            No comments about {gameTitle} yet — be the first to post!
          </p>
        )}
        {comments.map((c) => (
          <article key={c.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <strong className="text-white">{c.name}</strong>
              <Stars value={c.rating} />
              <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-xs text-cyan-300">{gameTitle}</span>
              <span className="rounded-full bg-fuchsia-400/15 px-2 py-0.5 text-xs text-fuchsia-300">
                {c.category}
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">{c.device}</span>
              <span className="ml-auto text-xs text-slate-500">{timeAgo(c.createdAt)}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-200">{c.message}</p>
          </article>
        ))}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Send feedback about ${gameTitle}`}
          onClick={() => setOpen(false)}
        >
          <form
            onSubmit={(e) => void submit(e)}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950 p-5"
          >
            <h3 className="text-xl font-bold text-white">Send Feedback</h3>
            <p className="text-xs text-slate-400">
              Your comment will be tagged to <strong className="text-cyan-300">{gameTitle}</strong>.
            </p>

            <label className="block text-xs text-slate-400">
              Player Name
              <input className={field} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Anonymous" />
            </label>

            <div>
              <span className="text-xs text-slate-400">Star Rating</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    onClick={() => setRating(n)}
                    className={`text-3xl ${n <= rating ? 'text-amber-400' : 'text-slate-600'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs text-slate-400">
              Category
              <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
                {COMMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-slate-400">
              Message
              <textarea
                className={field}
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Tell us what you think about ${gameTitle}…`}
              />
            </label>

            <p className="text-xs text-slate-500">Device detected: {detectDevice()}</p>
            {error && <p className="text-sm text-rose-400">{error}</p>}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-white/10">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
              >
                {submitting ? 'Posting…' : 'Post Comment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
