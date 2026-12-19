import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Flame, Gamepad2, Menu, Play, Search, Trophy, Users, X } from 'lucide-react';
import { ArcadeModal } from './components/ArcadeModal';
import { CrazyBirdHeroArt, GameCardArtwork } from './components/GameArtwork';
import CommunityFeedback from './components/CommunityFeedback';
import InDevelopmentModal from './components/InDevelopmentModal';
import SideNav from './components/SideNav';
import type { NavKey } from './components/SideNav';
import AccountModal from './components/AccountModal';
import type { SyncState } from './components/AccountModal';
import FriendsModal from './components/FriendsModal';
import TGBotPanel from './components/TGBotPanel';
import {
  PORTAL_CATEGORIES,
  PORTAL_GAMES,
  readCrazyBirdStats,
  readRecentGames,
  recordGamePlayed,
  type CrazyBirdStats,
  type GameCategory,
  type PortalGame,
} from './data/games';
import {
  createFriendCode,
  fetchInvites,
  fetchPlayers,
  publishProfile,
  readAccount,
  writeAccount,
} from './lib/players';
import type { GameInvite, PlayerAccount, PublicPlayer } from './lib/players';
import { buildNotices, readReadIds, writeReadIds } from './lib/tgbot';

const NAV_TITLES: Record<NavKey, string> = {
  home: 'All',
  recent: 'Recently Played',
  new: 'New',
  trending: 'Trending',
  Action: 'Action',
  Arcade: 'Arcade',
  Racing: 'Racing',
  Casual: 'Casual',
};

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isArcadeOpen, setIsArcadeOpen] = useState(false);
  const [stats, setStats] = useState<CrazyBirdStats>(() => readCrazyBirdStats());
  const [devGame, setDevGame] = useState<PortalGame | null>(null);
  const [feedbackSignal, setFeedbackSignal] = useState(0);
  const [feedbackGame, setFeedbackGame] = useState<string | undefined>(undefined);

  // Sidebar navigation
  const [activeNav, setActiveNav] = useState<NavKey>('home');
  const [navOpen, setNavOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecentGames());

  // Player account, friends & TG-Bot
  const [account, setAccount] = useState<PlayerAccount | null>(() => readAccount());
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [accountOpen, setAccountOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [players, setPlayers] = useState<PublicPlayer[]>([]);
  const [invites, setInvites] = useState<GameInvite[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => readReadIds());

  const refreshStats = () => {
    setStats(readCrazyBirdStats());
  };

  useEffect(() => {
    const onStorage = () => refreshStats();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Publish the public profile to Firebase and keep `lastSeen` fresh (Online = seen within 5 minutes).
  const publish = useCallback(async (acc: PlayerAccount) => {
    setSyncState('syncing');
    try {
      await publishProfile(acc, readCrazyBirdStats());
      setSyncState('ok');
    } catch {
      setSyncState('error');
    }
  }, []);

  useEffect(() => {
    if (!account) return;
    void publish(account);
    const timer = window.setInterval(() => void publish(account), 120000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void publish(account);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [account, stats.bestScore, stats.coins, publish]);

  // Poll live player data + incoming multiplayer invites for TG-Bot rival alerts.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const list = await fetchPlayers();
        if (!cancelled) setPlayers(list);
      } catch {
        /* offline — keep last data */
      }
      if (account) {
        try {
          const inv = await fetchInvites(account.friendCode);
          if (!cancelled) setInvites(inv);
        } catch {
          /* offline — keep last data */
        }
      } else if (!cancelled) {
        setInvites([]);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [account]);

  const notices = useMemo(
    () => buildNotices({ account, stats, players, invites, now: Date.now() }),
    // readIds is included so the streak/reset text refreshes whenever the panel is used
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account, stats, players, invites, readIds],
  );
  const unreadCount = notices.filter((n) => !readIds.includes(n.id)).length;

  const markAllRead = () => {
    const next = Array.from(new Set([...readIds, ...notices.map((n) => n.id)]));
    setReadIds(next);
    writeReadIds(next);
  };

  const closeBot = () => {
    markAllRead();
    setBotOpen(false);
  };

  const handleSaveAccount = async (username: string, avatar: string) => {
    try {
      const next: PlayerAccount = account
        ? { ...account, username, avatar }
        : { username, avatar, friendCode: await createFriendCode() };
      writeAccount(next);
      setAccount(next); // the effect above publishes it to Firebase
    } catch {
      setSyncState('error');
    }
  };

  const toggleNav = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) setNavOpen((v) => !v);
    else setDrawerOpen((v) => !v);
  };

  const filteredGames = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return PORTAL_GAMES.filter((game) => {
      const matchesCategory =
        selectedCategory === 'All' || game.categories.includes(selectedCategory);
      if (!matchesCategory) return false;
      if (activeNav === 'recent' && !recentIds.includes(game.id)) return false;
      if (activeNav === 'new' && !game.isNew) return false;
      if (activeNav === 'trending' && !game.trending && game.badge !== 'HOT') return false;
      if (!query) return true;
      return (
        game.title.toLowerCase().includes(query) ||
        game.tagline.toLowerCase().includes(query) ||
        game.categories.some((cat) => cat.toLowerCase().includes(query))
      );
    });
  }, [selectedCategory, searchQuery, activeNav, recentIds]);

  const openCrazyBird = () => {
    setRecentIds(recordGamePlayed('crazy-bird'));
    setIsArcadeOpen(true);
  };

  const closeCrazyBird = () => {
    setIsArcadeOpen(false);
    refreshStats();
  };

  const handleCategoryNavigate = (category: GameCategory) => {
    setSelectedCategory(category);
    setActiveNav(category === 'All' ? 'home' : category);
    const section = document.getElementById('games-catalog');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCardClick = (game: PortalGame) => {
    if (game.playable) {
      openCrazyBird();
    } else {
      setDevGame(game);
    }
  };

  const handleSuggest = () => {
    setFeedbackGame(devGame?.title);
    setDevGame(null);
    setFeedbackSignal((n) => n + 1);
    window.setTimeout(() => {
      document.getElementById('community')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleNavSelect = (key: NavKey) => {
    setActiveNav(key);
    setSelectedCategory(key === 'Action' || key === 'Arcade' || key === 'Racing' || key === 'Casual' ? key : 'All');
    if (key === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.setTimeout(() => {
      document.getElementById('games-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const clearFilters = () => {
    setActiveNav('home');
    setSelectedCategory('All');
    setSearchQuery('');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#080c18] text-slate-100">
      {/* Glowing Neon Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#090e1d]/92 backdrop-blur-md border-b border-cyan-400/25 shadow-[0_6px_30px_rgba(34,211,238,0.12)]">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-5">
          <div className="flex items-center gap-3 shrink-0">
            {/* Sidebar toggle */}
            <button
              type="button"
              onClick={toggleNav}
              aria-label="Toggle navigation menu"
              title="Menu"
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Brand wordmark + custom TG logo */}
            <a
              href="#top"
              className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
            >
              <img
                src="/tg-logo.png"
                alt="CrazyTG Games"
                className="w-9 h-9 rounded-xl object-cover shadow-[0_0_15px_rgba(168,85,247,0.5)]"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/favicon.svg';
                }}
              />
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                CrazyTG <span className="text-cyan-400">Games</span>
              </span>
            </a>
          </div>

          {/* Concise single-line navigation links */}
          <nav className="hidden xl:flex items-center gap-6 text-sm font-semibold text-slate-300" aria-label="Portal Navigation">
            <a
              href="#top"
              className="hover:text-cyan-300 hover:underline underline-offset-8 decoration-cyan-400/70 transition-colors whitespace-nowrap shrink-0"
            >
              Featured
            </a>
            <button
              type="button"
              onClick={() => handleCategoryNavigate('All')}
              className="hover:text-cyan-300 hover:underline underline-offset-8 decoration-cyan-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              All Games
            </button>
            <button
              type="button"
              onClick={() => handleCategoryNavigate('Action')}
              className="hover:text-cyan-300 hover:underline underline-offset-8 decoration-cyan-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Action
            </button>
            <button
              type="button"
              onClick={() => handleCategoryNavigate('Arcade')}
              className="hover:text-cyan-300 hover:underline underline-offset-8 decoration-cyan-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Arcade
            </button>
            <button
              type="button"
              onClick={() => handleCategoryNavigate('Casual')}
              className="hover:text-cyan-300 hover:underline underline-offset-8 decoration-cyan-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Casual
            </button>
          </nav>

          {/* Prominent Portal Search Bar (Desktop & Tablet) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById('games-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="hidden sm:block relative flex-1 max-w-xs md:max-w-sm"
          >
            <Search
              className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search games..."
              aria-label="Search games"
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#111933] border border-cyan-400/25 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Live Instant Search Dropdown */}
            {searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-full mt-2 rounded-xl bg-[#0e152b] border border-cyan-400/35 shadow-[0_16px_40px_rgba(2,6,23,0.85)] overflow-hidden z-50">
                {filteredGames.length > 0 ? (
                  filteredGames.map((game) => (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        handleCardClick(game);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-cyan-400/10 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{game.title}</div>
                        <div className="text-xs text-slate-400 truncate">{game.categories.join(' · ')}</div>
                      </div>
                      {game.playable ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 text-xs font-extrabold shrink-0">
                          <Play className="w-3 h-3 fill-slate-950" />
                          Play
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-400/20 text-orange-300 text-xs font-extrabold shrink-0">
                          Soon
                        </span>
                      )}
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-3 text-xs text-slate-400">
                    No games matching &ldquo;{searchQuery.trim()}&rdquo;
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Account, Friends, TG-Bot & Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFriendsOpen(true)}
              aria-label="Friends"
              title="Friends"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 rounded-xl text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <Users className="w-4 h-4" />
              <span className="hidden md:inline">Friends</span>
            </button>

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label={account ? `Account: ${account.username}` : 'Create account'}
              title={account ? `${account.username} ${account.friendCode}` : 'Create account'}
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 rounded-xl text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <span className="text-base leading-none">{account ? account.avatar : '👤'}</span>
              <span className="hidden md:inline max-w-[7rem] truncate">{account ? account.username : 'Sign Up'}</span>
            </button>

            <button
              type="button"
              onClick={() => setBotOpen((v) => !v)}
              aria-label={`TG-Bot notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              title="TG-Bot"
              className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-cyan-400/30 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <span className="text-lg leading-none" aria-hidden="true">🤖</span>
              <Bell className="w-3 h-3 text-cyan-300 absolute -bottom-0.5 -left-0.5 fill-cyan-300/30" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.7)]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCrazyBird}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-display font-extrabold text-sm shadow-[0_0_22px_rgba(34,211,238,0.38)] hover:brightness-110 active:translate-y-px transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-w-0">
        <SideNav
          active={activeNav}
          onSelect={handleNavSelect}
          desktopOpen={navOpen}
          drawerOpen={drawerOpen}
          onCloseDrawer={() => setDrawerOpen(false)}
        />
        <div className="flex-1 min-w-0 flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-10">
        {/* Mobile Search Bar */}
        <div className="sm:hidden relative">
          <Search
            className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search games..."
            aria-label="Search games"
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#10172c] border border-cyan-400/25 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-400 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Featured 'Play Now' Hero Banner for Crazy Bird */}
        <section aria-label="Featured Game">
          <div className="relative rounded-2xl overflow-hidden bg-[#10172c] border border-cyan-400/30 shadow-[0_24px_64px_rgba(2,6,23,0.75)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Left Copy & Action */}
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-cyan-300">
                    <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
                      <Flame className="w-3.5 h-3.5" />
                      Featured Spotlight
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-400">crazytg-games.vercel.app</span>
                  </div>

                  <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-white [text-wrap:balance]">
                    Crazy Bird
                  </h1>

                  <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
                    Soar across four shifting realms—Daylight, Sunset &amp; Night, Underwater, and Deep Space. Unlock seven unique birds in the store, master Frost Slow-Mo and Shield power-ups, complete quests, and climb the leaderboard.
                  </p>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-400 font-medium">
                    <span>Arcade</span>
                    <span aria-hidden="true">·</span>
                    <span>Action</span>
                    <span aria-hidden="true">·</span>
                    <span>4 Realms</span>
                    <span aria-hidden="true">·</span>
                    <span>7 Bird Skins</span>
                    <span aria-hidden="true">·</span>
                    <span>14-Day Streak Rewards</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={openCrazyBird}
                      className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 text-slate-950 font-display font-black text-base tracking-wide shadow-[0_0_32px_rgba(34,211,238,0.45)] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <Play className="w-5 h-5 fill-slate-950" />
                      <span>Play Now</span>
                    </button>

                    <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-300 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        Best: <strong className="text-white font-bold">{stats.bestScore}</strong>
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>
                        Coins: <strong className="text-amber-300 font-bold">{stats.coins}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Visual Scene */}
              <button
                type="button"
                onClick={openCrazyBird}
                className="lg:col-span-5 relative min-h-[240px] sm:min-h-[300px] lg:min-h-full bg-[#091228] border-t lg:border-t-0 lg:border-l border-white/10 overflow-hidden group cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-cyan-400"
                aria-label="Launch Crazy Bird"
              >
                <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-[1.03]">
                  <CrazyBirdHeroArt />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d1a]/75 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 right-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#090d1a]/85 border border-cyan-400/40 text-cyan-200 text-xs font-bold backdrop-blur-sm group-hover:bg-cyan-400 group-hover:text-slate-950 transition-colors">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Instant Play</span>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Search Bar, Category Filter Tabs & Responsive Grid */}
        <section id="games-catalog" aria-label="Game Catalog" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Arcade Catalog
              </h2>
              <p className="text-sm text-slate-400 tabular-nums">
                {filteredGames.length} {filteredGames.length === 1 ? 'game' : 'games'} in {activeNav === 'home' ? selectedCategory : NAV_TITLES[activeNav]}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Category Filter Tabs */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#10172c] border border-white/10 self-start sm:self-auto"
                role="tablist"
                aria-label="Game Categories"
              >
                {PORTAL_CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleCategoryNavigate(category)}
                      className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.35)]'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Responsive Game Cards Grid */}
          {filteredGames.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredGames.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => handleCardClick(game)}
                  className="group text-left flex flex-col rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 bg-[#121a33] border border-cyan-400/45 hover:border-cyan-300 hover:-translate-y-1 shadow-[0_12px_32px_rgba(34,211,238,0.14)]"
                >
                  {/* Card Thumbnail */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090e1c]">
                    <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                      {game.playable ? (
                        <GameCardArtwork id={game.id} />
                      ) : (
                        <div
                          className="w-full h-full relative flex items-center justify-center"
                          style={{
                            background: `linear-gradient(180deg, #0b1020 0%, #1a1030 55%, ${game.accentColor}33 100%)`,
                          }}
                          aria-hidden="true"
                        >
                          <div className="absolute inset-x-[18%] top-0 bottom-0 flex justify-between">
                            {[0, 1, 2, 3, 4].map((i) => (
                              <span key={i} className="w-0.5 h-full bg-white/15" />
                            ))}
                          </div>
                          <span
                            className="relative font-display text-3xl font-black tracking-widest"
                            style={{ color: game.accentColor, textShadow: `0 0 24px ${game.accentColor}` }}
                          >
                            4-LANE
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-[#090d1a]/80 via-transparent to-transparent pointer-events-none" />

                    {game.badges && game.badges.length > 0 && (
                      <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-1.5">
                        {game.badges.map((b) => (
                          <span
                            key={b}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-wider ${
                              b === 'COMING SOON'
                                ? 'bg-orange-500 text-slate-950'
                                : 'bg-slate-950/80 text-cyan-200 border border-cyan-400/40'
                            }`}
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}

                    {game.badge === 'HOT' && (
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[11px] font-black tracking-wider shadow-[0_4px_14px_rgba(244,63,94,0.45)]">
                        <Flame className="w-3 h-3 fill-white" />
                        HOT
                      </span>
                    )}

                    <div className="absolute inset-0 flex items-center justify-center bg-[#090d1a]/25 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      {game.playable ? (
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-display font-black text-sm shadow-[0_0_24px_rgba(34,211,238,0.65)]">
                          <Play className="w-4 h-4 fill-slate-950" />
                          Play Now
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-400 text-slate-950 font-display font-black text-sm">
                          In Development
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-extrabold text-white truncate">
                          {game.title}
                        </h3>
                        <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                        {game.tagline}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-white/8 flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium truncate">
                        {game.categories.join(' · ')}
                      </span>
                      <span
                        className={`font-bold whitespace-nowrap shrink-0 ${
                          game.playable ? 'text-cyan-300' : 'text-orange-300'
                        }`}
                      >
                        {game.playable ? 'Play Free' : 'Coming Soon'}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#10172c] border border-white/10 p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-white">
                No games found
              </p>
              <p className="text-sm text-slate-400">
                {activeNav === 'recent' && !searchQuery.trim()
                  ? 'Launch a game and it will show up here.'
                  : 'Try clearing your search or switching back to All games.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/35 text-cyan-200 text-xs font-bold cursor-pointer transition-colors"
              >
                Show All Games
              </button>
            </div>
          )}
        </section>

        {/* Live Community Comments & Feedback Wall (Firebase Realtime Database) */}
        <CommunityFeedback
          gameOptions={PORTAL_GAMES.map((g) => g.title)}
          openSignal={feedbackSignal}
          presetGame={feedbackGame}
          defaultName={account?.username}
        />
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-white/10 bg-[#060912]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <img
              src="/tg-logo.png"
              alt="CrazyTG Games"
              className="w-9 h-9 rounded-xl object-cover shadow-[0_0_15px_rgba(168,85,247,0.5)]"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/favicon.svg';
              }}
            />
            <div className="text-sm">
              <span className="font-display font-extrabold text-white">CrazyTG Games</span>
              <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
              <span className="text-slate-400">crazytg-games.vercel.app</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-400">
            {PORTAL_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryNavigate(category)}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                {category}
              </button>
            ))}
            <span aria-hidden="true" className="text-slate-700">|</span>
            <span className="whitespace-nowrap">© 2026 CrazyTG Games</span>
          </div>
        </div>
      </footer>
        </div>
      </div>

      {/* Full Playable Crazy Bird Arcade Modal */}
      <ArcadeModal isOpen={isArcadeOpen} onClose={closeCrazyBird} />

      {/* "In Development" banner for upcoming games */}
      <InDevelopmentModal game={devGame} onClose={() => setDevGame(null)} onSuggest={handleSuggest} />

      {/* Player account, friends & TG-Bot */}
      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        account={account}
        stats={stats}
        syncState={syncState}
        onSave={handleSaveAccount}
      />
      <FriendsModal
        open={friendsOpen}
        onClose={() => setFriendsOpen(false)}
        account={account}
        onNeedAccount={() => setAccountOpen(true)}
      />
      <TGBotPanel open={botOpen} onClose={closeBot} notices={notices} readIds={readIds} onMarkAllRead={markAllRead} />
    </div>
  );
}
