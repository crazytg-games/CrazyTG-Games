import type { PortalGame } from '../data/games';

interface Props {
  game: PortalGame | null;
  onClose: () => void;
  onSuggest: () => void;
}

export default function InDevelopmentModal({ game, onClose, onSuggest }: Props) {
  if (!game) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} is in development`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 text-center"
        style={{ boxShadow: `0 0 40px ${game.accentColor}44` }}
      >
        <div className="text-4xl">🚧</div>
        <h3 className="mt-2 text-xl font-bold text-white">{game.title}</h3>
        <p className="mt-2 text-sm font-semibold" style={{ color: game.accentColor }}>
          In Development — Suggest cars or tracks in the public comments below!
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-white/10">
            Close
          </button>
          <button
            type="button"
            onClick={onSuggest}
            className="rounded-lg px-4 py-2 text-sm font-bold text-slate-950"
            style={{ backgroundColor: game.accentColor }}
          >
            Suggest Cars or Tracks
          </button>
        </div>
      </div>
    </div>
  );
}
