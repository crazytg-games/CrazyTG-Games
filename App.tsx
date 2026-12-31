import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Menu,
  Minimize2,
  Play,
  Search,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GameCardArtwork } from './components/GameArtwork';
import CommunityFeedback from './components/CommunityFeedback';
import SideNav from './components/SideNav';
import type { NavKey } from './components/SideNav';
import AccountModal from './components/AccountModal';
import type { SyncState } from './components/AccountModal';
import FriendsModal from './components/FriendsModal';
import TGBotPanel from './components/TGBotPanel';
import {
  HOME_ROWS,
  PORTAL_CATEGORIES,
  PORTAL_GAMES,
  getGameById,
  readCrazyBirdStats,
  readRecentGames,
  recordGamePlayed,
  type CrazyBirdStats,
  type GameCategory,
  type PortalGame,
} from './data/games';
import {
  clearAccount,
  createFriendCode,
  claimUniqueUsername,
  describeAuthError,
  fetchInvites,
  fetchPlayers,
  publishProfile,
  readAccount,
  resolveGoogleAccount,
  signInWithGoogle,
  signOutGoogle,
  subscribeGoogleAuth,
  writeAccount,
} from './lib/players';
import type { GameInvite, GoogleUser, PlayerAccount, PublicPlayer } from './lib/players';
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

/* ───────────── Small presentational pieces ───────────── */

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

/** Bold stylized "CRAZY LIMIT" logo badge drawn over the cover art. */
function CrazyLimitBadge({ large = false }: { large?: boolean }) {
  return (
    <div className="absolute inset-x-0 top-0 flex justify-center pt-2.5 sm:pt-3 pointer-events-none">
      <div
        className={`-skew-x-12 rounded-md border-2 border-white/85 bg-gradient-to-r from-red-600 via-red-500 to-orange-500 shadow-[0_6px_20px_rgba(239,68,68,0.55)] ${
          large ? 'px-6 py-2' : 'px-3 py-1'
        }`}
      >
        <span
          className={`block skew-x-12 font-display font-black italic uppercase leading-none tracking-wider text-white ${
            large ? 'text-3xl sm:text-5xl' : 'text-base sm:text-lg'
          }`}
          style={{ textShadow: '0 2px 0 rgba(0,0,0,0.45)' }}
        >
          Crazy Limit
        </span>
      </div>
    </div>
  );
}

/** Crisp fallback used when the cover image file is missing. */
function CoverFallback({ accent }: { accent: string }) {
  return (
    <div
      className="w-full h-full relative"
      style={{ background: `linear-gradient(180deg, #0b1020 0%, #1a1030 55%, ${accent}55 100%)` }}
      aria-hidden="true"
    >
      <div className="absolute inset-x-[18%] top-[30%] bottom-0 flex justify-between">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="w-0.5 h-full bg-white/20" />
        ))}
      </div>
      <div
        className="absolute left-1/2 bottom-[-18%] -translate-x-1/2 w-[46%] aspect-square rounded-full border-[10px] border-slate-900/90"
        style={{ boxShadow: `0 0 30px ${accent}66` }}
      />
    </div>
  );
}

function GameThumb({ game, large = false }: { game: PortalGame; large?: boolean }) {
  const [coverFailed, setCoverFailed] = useState(false);
  if (!game.cover) return <GameCardArtwork id={game.id} />;
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1020]">
      {coverFailed ? (
        <CoverFallback accent={game.accentColor} />
      ) : (
        <img
          src={game.cover}
          alt={game.title}
          loading="lazy"
          onError={() => setCoverFailed(true)}
          className="w-full h-full object-cover object-[50%_60%]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#090d1a]/55 via-transparent to-[#090d1a]/25 pointer-events-none" />
      <CrazyLimitBadge large={large} />
    </div>
  );
}

/** Clean CrazyGames-style card: artwork, title and tag badges only. */
function GameCard({ game, onOpen }: { game: PortalGame; onOpen: (g: PortalGame) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(game)}
      className="group w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-2xl"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#090e1c] border border-white/10 group-hover:border-cyan-300/70 shadow-[0_10px_28px_rgba(2,6,23,0.6)] transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_14px_34px_rgba(34,211,238,0.22)]">
        <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
          <GameThumb game={game} />
        </div>
      </div>
      <div className="pt-2.5 px-0.5 space-y-1.5">
        <h3 className="font-display text-base font-extrabold text-white truncate">{game.title}</h3>
        <div className="flex flex-wrap gap-1.5">
          {game.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md bg-white/8 border border-white/10 text-[11px] font-bold text-cyan-200"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}

function GameRow({ title, games, onOpen }: { title: string; games: PortalGame[]; onOpen: (g: PortalGame) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * 520, behavior: 'smooth' });
  if (games.length === 0) return null;
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">{title}</h2>
        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div ref={scroller} className="flex gap-4 overflow-x-auto snap-x pb-3 -mx-1 px-1 scroll-smooth">
        {games.map((game) => (
          <div key={game.id} className="w-[210px] sm:w-[250px] shrink-0 snap-start">
            <GameCard game={game} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────────── Dedicated game page ───────────── */

interface GamePageProps {
  game: PortalGame;
  stats: CrazyBirdStats;
  feedbackSignal: number;
  defaultName?: string;
  onBack: () => void;
  onSuggest: () => void;
}

function GamePage({ game, stats, feedbackSignal, defaultName, onBack, onSuggest }: GamePageProps) {
  const playerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await playerRef.current?.requestFullscreen();
    } catch {
      /* fullscreen blocked — ignore */
    }
    window.setTimeout(() => iframeRef.current?.focus(), 80);
  };

  const embeddedHtml = (window as unknown as { __CRAZY_BIRD_HTML__?: string }).__CRAZY_BIRD_HTML__;

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-sm font-semibold border border-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
      >
        <ArrowLeft className="w-4 h-4 text-cyan-400" />
        <span>← Back to Games</span>
      </button>

      {/* Top: full-width game player */}
      <div
        ref={playerRef}
        className="relative w-full aspect-video min-h-[300px] max-h-[80vh] overflow-hidden rounded-2xl bg-[#0f172a] border border-cyan-400/30 shadow-[0_24px_64px_rgba(2,6,23,0.75)]"
      >
        {game.playable ? (
          <>
            <iframe
              ref={iframeRef}
              {...(embeddedHtml ? { srcDoc: embeddedHtml } : { src: '/assets/aistudio/CrazyBird_545ef048.html' })}
              title={`${game.title} — Playable Game`}
              onLoad={() => iframeRef.current?.focus()}
              className="w-full h-full border-0 block"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#090d1a]/80 hover:bg-[#090d1a] text-cyan-200 text-xs font-bold border border-cyan-400/35 backdrop-blur-sm cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>
          </>
        ) : (
          <div className="absolute inset-0">
            <GameThumb game={game} large />
            <div className="absolute inset-0 bg-[#060912]/55" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
              <span className="px-4 py-1.5 rounded-full bg-orange-500 text-slate-950 text-xs sm:text-sm font-black tracking-widest">
                COMING SOON
              </span>
              <p className="max-w-md text-sm sm:text-base text-slate-200 font-medium">
                {game.title} is still in development. Tell us which cars and tracks you want to see!
              </p>
              <button
                type="button"
                onClick={onSuggest}
                className="px-5 py-2.5 rounded-xl text-slate-950 font-display font-black text-sm cursor-pointer hover:brightness-110 transition"
                style={{ backgroundColor: game.accentColor }}
              >
                Suggest Cars or Tracks
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Below the game: title, tags, controls & description */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-white">{game.title}</h1>
          <div className="flex flex-wrap gap-2">
            {[...game.tags, ...game.categories.filter((c) => !game.tags.includes(c))].map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-lg bg-cyan-400/10 border border-cyan-400/25 text-xs font-bold text-cyan-200"
              >
                {tag}
              </span>
            ))}
            {game.comingSoon && (
              <span className="px-2.5 py-1 rounded-lg bg-orange-500 text-xs font-black text-slate-950">COMING SOON</span>
            )}
          </div>
          {game.id === 'crazy-bird' && (
            <div className="flex items-center gap-4 text-sm text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" />
                Best: <strong className="text-white">{stats.bestScore}</strong>
              </span>
              <span>
                Coins: <strong className="text-amber-300">{stats.coins}</strong>
              </span>
            </div>
          )}
          <div className="space-y-2">
            <h2 className="font-display text-lg font-extrabold text-white">About {game.title}</h2>
            <p className="text-slate-300 leading-relaxed">{game.description}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#10172c] border border-white/10 p-5 space-y-3 self-start">
          <h2 className="font-display text-lg font-extrabold text-white">
            {game.playable ? 'Controls' : 'Planned Controls'}
          </h2>
          <ul className="space-y-2">
            {game.controls.map((c) => (
              <li key={c.keys} className="flex items-center justify-between gap-3 text-sm">
                <kbd className="px-2 py-1 rounded-md bg-slate-900 border border-white/15 text-cyan-200 font-mono text-xs whitespace-nowrap">
                  {c.keys}
                </kbd>
                <span className="text-slate-300 text-right">{c.action}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom: feedback for THIS game only */}
      <CommunityFeedback
        key={game.id}
        gameId={game.id}
        gameTitle={game.title}
        openSignal={feedbackSignal}
        defaultName={defaultName}
      />
    </div>
  );
}

/* ───────────── App ───────────── */

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState<CrazyBirdStats>(() => readCrazyBirdStats());
  const [feedbackSignal, setFeedbackSignal] = useState(0);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);

  // Sidebar navigation
  const [activeNav, setActiveNav] = useState<NavKey>('home');
  const [navOpen, setNavOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecentGames());

  // Player account, Google sign-in, friends & TG-Bot
  const [account, setAccount] = useState<PlayerAccount | null>(() => readAccount());
  // Keep the Firebase identity separate from the database-linked player profile.
  // This lets the header reflect a successful Google login immediately, even if
  // the Realtime Database profile-link request is slow or temporarily unavailable.
  const [googleAuthUser, setGoogleAuthUser] = useState<GoogleUser | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [accountOpen, setAccountOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [players, setPlayers] = useState<PublicPlayer[]>([]);
  const [invites, setInvites] = useState<GameInvite[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => readReadIds());
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const selectedGame: PortalGame | null = selectedGameId ? (getGameById(selectedGameId) ?? null) : null;

  const refreshStats = () => {
    setStats(readCrazyBirdStats());
  };

  useEffect(() => {
    const onStorage = () => refreshStats();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Browser Back/Forward between the home page and game pages.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const state: unknown = e.state;
      const id =
        typeof state === 'object' && state !== null && 'gameId' in state
          ? (state as { gameId?: unknown }).gameId
          : null;
      setSelectedGameId(typeof id === 'string' && getGameById(id) ? id : null);
      setStats(readCrazyBirdStats());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // One profile-linking path is shared by the popup result, redirect result,
  // and the persistent Firebase auth-state observer. The UID guard prevents
  // duplicate profile creation if Firebase reports the same sign-in twice.
  const lastLinkedGoogleUid = useRef<string | null>(null);
  const profileRequest = useRef(0);
  const applyGoogleAuthUser = useCallback((user: GoogleUser | null) => {
    setGoogleAuthUser(user);
    setAuthBusy(false);
    setAuthError('');

    if (!user) {
      lastLinkedGoogleUid.current = null;
      profileRequest.current += 1; // invalidate any profile request still in flight
      const current = readAccount();
      if (current?.googleUid) {
        clearAccount();
        setAccount(null);
      }
      return;
    }

    if (lastLinkedGoogleUid.current === user.uid) return;
    lastLinkedGoogleUid.current = user.uid;
    const requestId = ++profileRequest.current;

    void resolveGoogleAccount(user, readAccount())
      .then((next) => {
        if (requestId !== profileRequest.current) return;
        // Persist the linked player profile and notify React immediately so
        // the header reflects Google's display name and profile photo.
        writeAccount(next);
        setAccount(next);
        setSyncState('idle');
      })
      .catch((error: unknown) => {
        if (requestId !== profileRequest.current) return;
        lastLinkedGoogleUid.current = null;
        setSyncState('error');
        setAuthError(describeAuthError(error));
      });
  }, []);

  // Keep this listener mounted for the lifetime of App. It covers returning
  // redirect sessions and later sign-in/sign-out changes, not just button clicks.
  useEffect(() => {
    const unsubscribe = subscribeGoogleAuth(
      applyGoogleAuthUser,
      (error) => {
        setAuthBusy(false);
        setAuthError(describeAuthError(error));
      },
    );
    return unsubscribe;
  }, [applyGoogleAuthUser]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      // Popup sign-in returns its credential directly. Feed it through the same
      // callback as onAuthStateChanged; UID de-duplication makes this race-safe.
      const googleUser = await signInWithGoogle();
      applyGoogleAuthUser(googleUser);
    } catch (err) {
      setAuthError(describeAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signOutGoogle();
      clearAccount();
      setAccount(null);
    } catch (err) {
      setAuthError(describeAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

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

  const handleSaveAccount = async (username: string, avatar: string, customAvatar?: string) => {
    try {
      const next: PlayerAccount = account
        ? { ...account, username, avatar, ...(customAvatar ? { customAvatar } : { customAvatar: undefined }) }
        : { username, avatar, ...(customAvatar ? { customAvatar } : {}), friendCode: await createFriendCode() };
      const available = await claimUniqueUsername(username, next.friendCode);
      if (!available) {
        setAuthError('That username is already taken. Please choose a different name.');
        return;
      }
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
      const matchesCategory = selectedCategory === 'All' || game.categories.includes(selectedCategory);
      if (!matchesCategory) return false;
      if (activeNav === 'recent' && !recentIds.includes(game.id)) return false;
      if (activeNav === 'new' && !game.isNew) return false;
      if (activeNav === 'trending' && !game.trending && game.badge !== 'HOT') return false;
      if (!query) return true;
      return (
        game.title.toLowerCase().includes(query) ||
        game.tagline.toLowerCase().includes(query) ||
        game.tags.some((tag) => tag.toLowerCase().includes(query)) ||
        game.categories.some((cat) => cat.toLowerCase().includes(query))
      );
    });
  }, [selectedCategory, searchQuery, activeNav, recentIds]);

  const filtersActive = activeNav !== 'home' || selectedCategory !== 'All' || searchQuery.trim() !== '';

  /* ── Game page navigation ── */

  const openGame = (game: PortalGame) => {
    if (game.playable) setRecentIds(recordGamePlayed(game.id));
    window.history.pushState({ gameId: game.id }, '');
    setSelectedGameId(game.id);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Leaves the game page without leaving a stale history entry behind. */
  const showHome = () => {
    const state: unknown = window.history.state;
    if (typeof state === 'object' && state !== null && 'gameId' in state) {
      window.history.replaceState(null, '');
    }
    setSelectedGameId(null);
    refreshStats();
  };

  const backToGames = () => {
    const state: unknown = window.history.state;
    if (typeof state === 'object' && state !== null && 'gameId' in state) window.history.back();
    else showHome();
  };

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      document.getElementById('games-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleCategoryNavigate = (category: GameCategory) => {
    showHome();
    setSelectedCategory(category);
    setActiveNav(category === 'All' ? 'home' : category);
    scrollToCatalog();
  };

  const handleSuggest = () => {
    setFeedbackSignal((n) => n + 1);
  };

  const handleNavSelect = (key: NavKey) => {
    showHome();
    setActiveNav(key);
    setSelectedCategory(key === 'Action' || key === 'Arcade' || key === 'Racing' || key === 'Casual' ? key : 'All');
    if (key === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollToCatalog();
  };

  const clearFilters = () => {
    setActiveNav('home');
    setSelectedCategory('All');
    setSearchQuery('');
  };

  const goFeatured = () => {
    clearFilters();
    showHome();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playCrazyBird = () => {
    const bird = getGameById('crazy-bird');
    if (bird) openGame(bird);
  };

  const accountLabel = googleAuthUser?.displayName
    ?? (account ? (account.googleName ?? account.username) : 'Sign Up');
  const accountPhotoURL = account?.customAvatar || googleAuthUser?.photoURL || account?.photoURL || '';
  const isGoogleSignedIn = Boolean(googleAuthUser || account?.googleUid);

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
              onClick={goFeatured}
              className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
            >
              <img src="/tg-logo.png" alt="CrazyTG Games" className="w-9 h-9 rounded-xl object-cover" />
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                CrazyTG <span className="text-cyan-400">Games</span>
              </span>
            </a>
          </div>

          {/* Concise single-line navigation links */}
          <nav className="hidden xl:flex items-center gap-6 text-sm font-semibold text-slate-300" aria-label="Portal Navigation">
            {(
              [
                ['Featured', goFeatured],
                ['All Games', () => handleCategoryNavigate('All')],
                ['Action', () => handleCategoryNavigate('Action')],
                ['Arcade', () => handleCategoryNavigate('Arcade')],
                ['Casual', () => handleCategoryNavigate('Casual')],
              ] as [string, () => void][]
            ).map(([label, onClick]) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="hover:text-cyan-300 hover:underline underline-offset-8 decoration-cyan-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Prominent Portal Search Bar (Desktop & Tablet) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (selectedGame) showHome();
              scrollToCatalog();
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
                      onClick={() => openGame(game)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-cyan-400/10 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{game.title}</div>
                        <div className="text-xs text-slate-400 truncate">{game.tags.join(' · ')}</div>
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

          {/* Google sign-in, Account, Friends, TG-Bot & Primary CTA */}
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

            {!isGoogleSignedIn && (
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authBusy}
                aria-label="Sign in with Google"
                title="Sign in with Google"
                className="inline-flex items-center gap-2 p-2 sm:px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-sm font-bold shadow transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <GoogleIcon className="w-4 h-4" />
                <span className="hidden lg:inline whitespace-nowrap">{authBusy ? 'Opening…' : 'Sign in with Google'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label={account ? `Account: ${accountLabel}` : 'Create account'}
              title={account ? `${accountLabel} ${account.friendCode}` : (googleAuthUser ? accountLabel : 'Create account')}
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 rounded-xl text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              {accountPhotoURL ? (
                <img
                  src={accountPhotoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover border border-white/20"
                />
              ) : (
                <span className="text-base leading-none">{account ? account.avatar : '👤'}</span>
              )}
              <span className="hidden md:inline max-w-[8rem] truncate">{accountLabel}</span>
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
              onClick={playCrazyBird}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-display font-extrabold text-sm shadow-[0_0_22px_rgba(34,211,238,0.38)] hover:brightness-110 active:translate-y-px transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sign-in error toast (the Account Modal shows its own copy) */}
      {authError && !accountOpen && (
        <div
          role="alert"
          className="fixed top-20 right-4 z-50 max-w-sm rounded-xl border border-rose-400/40 bg-[#1a0b14] px-4 py-3 text-sm text-rose-200 shadow-[0_12px_32px_rgba(2,6,23,0.8)] flex items-start gap-3"
        >
          <span className="flex-1">{authError}</span>
          <button
            type="button"
            onClick={() => setAuthError('')}
            aria-label="Dismiss"
            className="text-rose-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-1 min-w-0">
        <SideNav
          active={activeNav}
          onSelect={handleNavSelect}
          desktopOpen={navOpen}
          drawerOpen={drawerOpen}
          onCloseDrawer={() => setDrawerOpen(false)}
        />
        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-8">
            {selectedGame ? (
              <GamePage
                key={selectedGame.id}
                game={selectedGame}
                stats={stats}
                feedbackSignal={feedbackSignal}
                defaultName={account?.googleName ?? account?.username}
                onBack={backToGames}
                onSuggest={() => {
                  handleSuggest();
                  window.setTimeout(() => {
                    document.getElementById('community')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
              />
            ) : (
              <>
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

                {/* Category chips */}
                <div
                  id="games-catalog"
                  className="scroll-mt-24 flex items-center gap-2 overflow-x-auto pb-1"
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
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                          isActive
                            ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.35)]'
                            : 'bg-[#10172c] border border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                {filtersActive ? (
                  /* Filtered / search results grid */
                  <section aria-label="Game results" className="space-y-5">
                    <div className="flex items-end justify-between gap-3">
                      <div className="space-y-1">
                        <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
                          {searchQuery.trim() ? 'Search Results' : NAV_TITLES[activeNav === 'home' ? (selectedCategory as NavKey) : activeNav]}
                        </h2>
                        <p className="text-sm text-slate-400 tabular-nums">
                          {filteredGames.length} {filteredGames.length === 1 ? 'game' : 'games'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer"
                      >
                        Show All Games
                      </button>
                    </div>
                    {filteredGames.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filteredGames.map((game) => (
                          <GameCard key={game.id} game={game} onOpen={openGame} />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#10172c] border border-white/10 p-10 text-center space-y-2">
                        <p className="font-display text-lg font-bold text-white">No games found</p>
                        <p className="text-sm text-slate-400">
                          {activeNav === 'recent' && !searchQuery.trim()
                            ? 'Launch a game and it will show up here.'
                            : 'Try clearing your search or switching back to All games.'}
                        </p>
                      </div>
                    )}
                  </section>
                ) : (
                  /* CrazyGames-style horizontal rows: artwork, title and tag badges only */
                  <div className="space-y-9">
                    {HOME_ROWS.map((row) => (
                      <GameRow key={row.id} title={row.title} games={PORTAL_GAMES.filter(row.select)} onOpen={openGame} />
                    ))}
                  </div>
                )}
              </>
            )}
          </main>

          {/* Clean Footer */}
          <footer className="border-t border-white/10 bg-[#060912]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="flex items-center gap-3">
                <img src="/tg-logo.png" alt="CrazyTG Games" className="w-9 h-9 rounded-xl object-cover" />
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

      {/* Player account (with Google sign-in), friends & TG-Bot */}
      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        account={account}
        stats={stats}
        syncState={syncState}
        onSave={handleSaveAccount}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        authBusy={authBusy}
        authError={authError}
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
