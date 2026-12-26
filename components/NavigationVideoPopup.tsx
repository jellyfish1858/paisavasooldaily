"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search, Play, ArrowRight, X } from "lucide-react";
import {
  BEAUTY_WELCOME_POPUP_STORAGE_KEY,
  NAV_VIDEO_POPUP_STORAGE_KEY,
  OPEN_NAV_VIDEO_EVENT,
} from "@/lib/validation";

export { NAV_VIDEO_POPUP_STORAGE_KEY, OPEN_NAV_VIDEO_EVENT };

export default function NavigationVideoPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const closePopup = useCallback(() => {
    try {
      localStorage.setItem(NAV_VIDEO_POPUP_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setIsOpen(false);
  }, []);

  // Listen for the first popup closing, and also handle visitors who already passed Popup 1
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/secure-admin-panel")) return;

    let openTimer: ReturnType<typeof setTimeout> | undefined;

    const tryOpen = (delayMs: number) => {
      try {
        if (localStorage.getItem(NAV_VIDEO_POPUP_STORAGE_KEY)) return;
      } catch {
        // Storage blocked; still allow triggered open
      }
      if (openTimer) clearTimeout(openTimer);
      openTimer = setTimeout(() => {
        setIsOpen(true);
      }, delayMs);
    };

    const handleOpenEvent = () => {
      tryOpen(250);
    };

    window.addEventListener(OPEN_NAV_VIDEO_EVENT, handleOpenEvent);

    // If visitor already dismissed BeautyWelcomePopup in an earlier session, show this once
    try {
      const passedFirstPopup = localStorage.getItem(BEAUTY_WELCOME_POPUP_STORAGE_KEY);
      const seenVideoPopup = localStorage.getItem(NAV_VIDEO_POPUP_STORAGE_KEY);
      if (passedFirstPopup && !seenVideoPopup) {
        tryOpen(800);
      }
    } catch {
      // Ignore storage errors
    }

    return () => {
      window.removeEventListener(OPEN_NAV_VIDEO_EVENT, handleOpenEvent);
      if (openTimer) clearTimeout(openTimer);
    };
  }, [pathname]);

  // Lock background scroll & support Escape key while open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Ensure seamless muted autoplay starts reliably across browsers
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.muted = true;
      videoEl.play().catch(() => {});
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closePopup();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closePopup]);

  const handleTrySearch = () => {
    closePopup();

    const focusSearchInput = () => {
      const input = document.querySelector<HTMLInputElement>(
        'form[action="/go"] input[name="q"]'
      );
      if (input) {
        input.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => input.focus({ preventScroll: true }), 350);
        return true;
      }
      return false;
    };

    if (pathname === "/") {
      // Small delay so modal unmounts & scroll unlock settles
      setTimeout(() => {
        focusSearchInput();
      }, 60);
    } else {
      router.push("/");
      // Retry briefly while homepage mounts
      let attempts = 0;
      const poll = setInterval(() => {
        attempts += 1;
        if (focusSearchInput() || attempts >= 15) {
          clearInterval(poll);
        }
      }, 150);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nav-video-popup-title"
      onClick={closePopup}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-300"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-blue-500/30 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-5 sm:p-7 text-white shadow-2xl shadow-blue-950/50"
      >
        {/* Ambient Glow Orbs */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-60 w-60 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-60 w-60 rounded-full bg-cyan-500/15 blur-3xl" />

        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={closePopup}
          aria-label="Close navigation guide"
          className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative z-10">
          {/* Header Content (Above Video) */}
          <div className="pr-10 mb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-blue-500/10 border border-blue-500/30 text-blue-300 mb-3 shadow-sm">
              <Play className="h-3 w-3 fill-blue-300" aria-hidden="true" />
              <span>QUICK 11-SECOND GUIDE • TRY IT NEXT</span>
            </div>

            <h2
              id="nav-video-popup-title"
              className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug mb-1.5"
            >
              Find Any Product in Seconds
            </h2>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-body">
              See how fast it is to search directly on{" "}
              <span className="text-white font-semibold">Amazon, Flipkart, or Meesho</span>{" "}
              — or explore curated picks researched from customer reviews and product specs.
            </p>
          </div>

          {/* Styled Video Frame (Pure looping animation, no player controls) */}
          <div className="relative overflow-hidden rounded-2xl border border-blue-500/30 bg-slate-950 shadow-xl shadow-blue-950/60 ring-1 ring-white/5 aspect-video mb-4">
            <video
              ref={videoRef}
              src="/videos/navigation-guide.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback"
              aria-label="11-second navigation walkthrough showing how to search for products on TheBuyingSavvy"
              className="h-full w-full object-contain bg-slate-950 pointer-events-none select-none"
            />
          </div>

          {/* Step Strip (Below Video) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 border border-white/10 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 border border-blue-400/30 font-mono text-[11px] font-bold text-blue-300">
                1
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white leading-tight">Type what you want</p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  e.g. sunscreen for oily skin
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 border border-white/10 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-500/20 border border-cyan-400/30 font-mono text-[11px] font-bold text-cyan-300">
                2
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white leading-tight">Pick your store</p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  Amazon, Flipkart, or Meesho
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 border border-white/10 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 border border-emerald-400/30 font-mono text-[11px] font-bold text-emerald-300">
                3
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white leading-tight">Search or browse</p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  Compare specs &amp; trade-offs
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleTrySearch}
              className="w-full py-3.5 px-6 rounded-xl font-mono text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 text-white hover:scale-[1.01] active:scale-[0.99] transition-transform shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Try the Search Box Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={closePopup}
              className="w-full py-2 text-center font-mono text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Continue Browsing
            </button>

            <p className="text-center text-[10px] text-slate-500 pt-0.5">
              As an Amazon Associate and affiliate partner, we earn from qualifying purchases.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
