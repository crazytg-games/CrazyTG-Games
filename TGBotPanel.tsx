import { useState } from 'react';
import type { BotCategory, BotNotice } from '../lib/tgbot';
import { timeAgo } from '../lib/players';

interface Props {
  open: boolean;
  onClose: () => void;
  notices: BotNotice[];
  readIds: string[];
  onMarkAllRead: () => void;
}

type Filter = 'all' | BotCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'achievement', label: '🏅 Awards' },
  { key: 'leaderboard', label: '🏆 Ranks' },
  { key: 'friends', label: '👥 Friends' },
];

export default function TGBotPanel({ open, onClose, notices, readIds, onMarkAllRead }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  if (!open) return null;

  const visible = notices.filter((n) => filter === 'all' || n.category === filter);
  const unread = notices.filter((n) => !readIds.includes(n.id)).length;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="TG-Bot Assistant" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-3 top-[4.25rem] w-[calc(100vw-1.5rem)] max-w-sm max-h-[calc(100vh-5.5rem)] flex flex-col overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#0b1226] shadow-[0_20px_60px_rgba(2,6,23,0.9)]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🤖</span>
            <div>
              <div className="font-display text-base font-extrabold text-white">TG-Bot Assistant</div>
              <div className="text-[11px] text-slate-400">{unread > 0 ? `${unread} new alert${unread > 1 ? 's' : ''}` : 'All caught up'}</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unread === 0}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-cyan-300 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              Mark all read
            </button>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer">
              ✕
            </button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto px-3 py-2 border-b border-white/10">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                filter === f.key ? 'bg-cyan-400 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <ul className="flex-1 overflow-y-auto p-3 space-y-2">
          {visible.length === 0 && <li className="p-4 text-center text-sm text-slate-400">No alerts here yet.</li>}
          {visible.map((n) => {
            const isUnread = !readIds.includes(n.id);
            return (
              <li
                key={n.id}
                className={`rounded-xl border p-3 ${
                  isUnread ? 'border-cyan-400/40 bg-cyan-400/8' : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="text-xl leading-none">{n.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm text-white">{n.title}</strong>
                      {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" aria-label="Unread" />}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{n.body}</p>
                    <div className="mt-1 text-[10px] text-slate-500">{timeAgo(n.ts)}</div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
