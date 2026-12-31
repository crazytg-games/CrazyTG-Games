import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize2, Minimize2 } from 'lucide-react';
import { JoystickLogo } from './JoystickLogo';

interface ArcadeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ArcadeModal({ isOpen, onClose }: ArcadeModalProps) {
  const modalShellRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const focusGameFrame = useCallback(() => {
    try {
      iframeRef.current?.focus();
      iframeRef.current?.contentWindow?.focus();
    } catch {
      // Ignore cross-context focus restrictions if any
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsFullscreen(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      focusGameFrame();
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    const focusTimer = window.setTimeout(focusGameFrame, 120);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.clearTimeout(focusTimer);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [isOpen, focusGameFrame]);

  const handleToggleFullscreen = async () => {
    const shell = modalShellRef.current;
    if (!shell) return;

    if (!isFullscreen) {
      try {
        if (shell.requestFullscreen) {
          await shell.requestFullscreen();
        }
        setIsFullscreen(true);
      } catch {
        // Fallback to viewport-maximized CSS mode if browser blocks native fullscreen
        setIsFullscreen(true);
      }
    } else {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
      setIsFullscreen(false);
    }
    window.setTimeout(focusGameFrame, 80);
  };

  const handleClose = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
    setIsFullscreen(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/92 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crazy Bird Arcade Player"
    >
      <div
        ref={modalShellRef}
        className={`flex flex-col bg-[#090d1a] overflow-hidden transition-all duration-200 ${
          isFullscreen
            ? 'w-screen h-dvh max-w-none rounded-none border-0'
            : 'w-full h-dvh sm:h-[90dvh] sm:max-w-7xl sm:rounded-2xl sm:border sm:border-cyan-400/30 sm:shadow-[0_0_60px_rgba(34,211,238,0.22)]'
        }`}
      >
        {/* Top Arcade Control Bar */}
        <div className="flex items-center justify-between gap-4 px-3 sm:px-5 py-2.5 bg-[#0c1224] border-b border-cyan-400/20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-semibold border border-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-400" />
              <span>Back to CrazyTG Games</span>
            </button>

            <div className="hidden md:flex items-center gap-2.5 pl-2 border-l border-white/10 min-w-0">
              <JoystickLogo className="w-6 h-6 shrink-0" />
              <span className="font-display font-bold text-sm text-white truncate">Crazy Bird</span>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                · Space / Click Flap · C Frost · P Pause
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs sm:text-sm font-semibold border border-cyan-400/35 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4 text-cyan-300" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 text-cyan-300" />
                <span>Fullscreen</span>
              </>
            )}
          </button>
        </div>

        {/* Full Playable Crazy Bird Game Iframe */}
        <div className="relative flex-1 w-full bg-[#0f172a] overflow-hidden">
          {(() => {
            const embeddedHtml = (
              window as unknown as { __CRAZY_BIRD_HTML__?: string }
            ).__CRAZY_BIRD_HTML__;
            return (
              <iframe
                ref={iframeRef}
                {...(embeddedHtml
                  ? { srcDoc: embeddedHtml }
                  : { src: '/assets/aistudio/CrazyBird_545ef048.html' })}
                title="Crazy Bird — Playable Game"
                onLoad={focusGameFrame}
                className="w-full h-full border-0 block"
                allow="autoplay; fullscreen"
                allowFullScreen
              />
            );
          })()}
        </div>
      </div>
    </div>
  );
}
