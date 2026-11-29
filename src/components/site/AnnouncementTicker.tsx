import React, { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { resolveAnnouncementsList, type AnnouncementItem, type SiteSettings } from "@/admin/demo";
import { sanitizeSafeUrl } from "@/lib/security";

export interface AnnouncementTickerProps {
  settings: Partial<SiteSettings> | null | undefined;
}

export const AnnouncementTicker: React.FC<AnnouncementTickerProps> = ({ settings }) => {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(Boolean(mq.matches));
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    return undefined;
  }, []);

  const activeItems = useMemo<AnnouncementItem[]>(() => {
    const resolved = resolveAnnouncementsList(settings);
    const seen = new Set<string>();
    const deduped: AnnouncementItem[] = [];
    for (const item of resolved) {
      if (item.enabled === false) continue;
      const trimmed = item.text.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push({
        ...item,
        text: trimmed,
        href: item.href ? sanitizeSafeUrl(item.href) : undefined,
      });
    }
    return deduped;
  }, [settings]);

  if (!settings?.announcementActive || activeItems.length === 0) {
    return null;
  }

  // Repeat items enough times inside each half so the seamless loop always covers wide desktop screens
  const repeatCount = Math.max(2, Math.ceil(4 / activeItems.length));
  const halfCharCount =
    activeItems.reduce((sum, item) => sum + item.text.length + 6, 0) * repeatCount;
  const durationSeconds = Math.max(36, Math.round(halfCharCount * 0.2));

  const renderItem = (item: AnnouncementItem, keyPrefix: string, idx: number) => {
    const safeHref = item.href ? sanitizeSafeUrl(item.href) : undefined;
    const isInternal = safeHref?.startsWith("/") && !safeHref.startsWith("//");

    return (
      <span
        key={`${keyPrefix}-${item.id}-${idx}`}
        data-ticker-item
        className="inline-flex shrink-0 items-center gap-3 whitespace-nowrap px-3 sm:px-4"
      >
        <span aria-hidden="true" className="inline-block size-1.5 shrink-0 rounded-full bg-[#C5A059]" />
        {safeHref ? (
          isInternal ? (
            <Link
              to={safeHref}
              className="text-[11px] sm:text-xs font-medium tracking-[0.06em] text-white/95 no-underline transition-colors hover:text-[#EAD59B] focus:outline-none focus-visible:underline"
            >
              {item.text}
            </Link>
          ) : (
            <a
              href={safeHref}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] sm:text-xs font-medium tracking-[0.06em] text-white/95 no-underline transition-colors hover:text-[#EAD59B] focus:outline-none focus-visible:underline"
            >
              {item.text}
            </a>
          )
        ) : (
          <span className="text-[11px] sm:text-xs font-medium tracking-[0.06em] text-white/95">
            {item.text}
          </span>
        )}
        <span aria-hidden="true" className="ml-2 text-white/30 font-light select-none">
          |
        </span>
      </span>
    );
  };

  const renderSequence = (seqKey: string, hideFromScreenReader: boolean) => (
    <div
      aria-hidden={hideFromScreenReader || undefined}
      className="flex shrink-0 items-center"
    >
      {Array.from({ length: repeatCount }).map((_, cycleIdx) => (
        <div
          key={`${seqKey}-c${cycleIdx}`}
          aria-hidden={hideFromScreenReader || cycleIdx > 0 || undefined}
          className="flex shrink-0 items-center"
        >
          {activeItems.map((item, idx) => renderItem(item, `${seqKey}-c${cycleIdx}`, idx))}
        </div>
      ))}
    </div>
  );

  return (
    <div
      data-announcement-bar
      role="region"
      aria-label="Site announcements"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative z-50 w-full max-w-full overflow-hidden border-b border-white/10 bg-[#0E2228] py-2 text-white select-none"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      <style>{`
        @keyframes avrasya-ticker-rtl {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        [data-announcement-bar]:hover [data-ticker-track],
        [data-announcement-bar]:focus-within [data-ticker-track] {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          [data-ticker-track] {
            animation: none !important;
            transform: none !important;
          }
        }
      `}</style>

      {reducedMotion ? (
        <div className="container-site flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 px-4 text-center">
          {activeItems.map((item, idx) => renderItem(item, "static", idx))}
        </div>
      ) : (
        <div
          data-ticker-track
          data-paused={paused ? "true" : "false"}
          className="flex w-max items-center will-change-transform"
          style={{
            animation: `avrasya-ticker-rtl ${durationSeconds}s linear infinite`,
            animationPlayState: paused ? "paused" : "running",
          }}
        >
          {renderSequence("half-a", false)}
          {renderSequence("half-b", true)}
        </div>
      )}
    </div>
  );
};

export default AnnouncementTicker;
