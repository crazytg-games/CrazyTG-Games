import { Car, Clock, Gamepad2, Home, Joystick, Smile, Sparkles, Swords, TrendingUp, X } from 'lucide-react';
import type { ReactNode } from 'react';

export type NavKey = 'home' | 'recent' | 'new' | 'trending' | 'Action' | 'Arcade' | 'Racing' | 'Casual';

interface NavItem {
  key: NavKey;
  label: string;
  icon: ReactNode;
}

const ICON = 'w-5 h-5';

export const NAV_ITEMS: NavItem[] = [
  { key: 'home', label: 'Home', icon: <Home className={ICON} /> },
  { key: 'recent', label: 'Recently Played', icon: <Clock className={ICON} /> },
  { key: 'new', label: 'New', icon: <Sparkles className={ICON} /> },
  { key: 'trending', label: 'Trending', icon: <TrendingUp className={ICON} /> },
  { key: 'Action', label: 'Action', icon: <Swords className={ICON} /> },
  { key: 'Arcade', label: 'Arcade', icon: <Joystick className={ICON} /> },
  { key: 'Racing', label: 'Racing', icon: <Car className={ICON} /> },
  { key: 'Casual', label: 'Casual', icon: <Smile className={ICON} /> },
];

interface Props {
  active: NavKey;
  onSelect: (key: NavKey) => void;
  /** Desktop rail visible (toggled by the ☰ button). */
  desktopOpen: boolean;
  /** Mobile slide-out drawer visible. */
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

export default function SideNav({ active, onSelect, desktopOpen, drawerOpen, onCloseDrawer }: Props) {
  return (
    <>
      {/* Desktop icon rail */}
      {desktopOpen && (
        <aside
          className="hidden lg:flex sticky top-16 self-start h-[calc(100vh-4rem)] w-16 shrink-0 flex-col items-center gap-1.5 py-4 bg-[#090e1d] border-r border-cyan-400/15 z-30"
          aria-label="Game navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelect(item.key)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  isActive
                    ? 'bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                    : 'text-slate-400 hover:text-cyan-200 hover:bg-white/8'
                }`}
              >
                {item.icon}
                <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 whitespace-nowrap rounded-md bg-slate-900 border border-cyan-400/30 px-2.5 py-1 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity shadow-lg z-50">
                  {item.label}
                </span>
              </button>
            );
          })}
        </aside>
      )}

      {/* Mobile slide-out drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Game navigation">
          <div className="absolute inset-0 bg-black/60" onClick={onCloseDrawer} />
          <nav className="absolute left-0 top-0 bottom-0 w-64 bg-[#090e1d] border-r border-cyan-400/25 p-4 flex flex-col gap-1 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-white/10">
              <span className="inline-flex items-center gap-2 font-display font-extrabold text-white">
                <Gamepad2 className="w-5 h-5 text-cyan-400" />
                Browse
              </span>
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {NAV_ITEMS.map((item) => {
              const isActive = active === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onSelect(item.key);
                    onCloseDrawer();
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
}
