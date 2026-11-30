import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useLanguage";

export interface PassportFallbackCardProps {
  className?: string;
  interactive?: boolean;
}

/**
 * Splits an uppercase phrase into styled small-caps spans while keeping exact DOM textContent intact
 * (word-initial capitals slightly taller, leaving connector words like "OF" at small-cap height).
 */
function renderSmallCaps(text: string) {
  return text.split(/(\s+)/).map((part, idx) => {
    if (!part.trim()) return part;
    const isSmallWord = part.toUpperCase() === "OF";
    if (isSmallWord || part.length <= 1) {
      return (
        <span key={idx} className={isSmallWord ? "text-[0.82em]" : "text-[1em]"}>
          {part}
        </span>
      );
    }
    return (
      <span key={idx}>
        <span className="text-[1em]">{part.slice(0, 1)}</span>
        <span className="text-[0.82em]">{part.slice(1)}</span>
      </span>
    );
  });
}

/**
 * High-Fidelity CSS 3D Fallback Card for Turkish Passport (Milestone 3).
 * Matches the official Republic of Türkiye biometric passport: sharp left spine,
 * rounded right corners, crimson-burgundy pebbled leatherette, right-margin blind-debossed
 * Ottoman tulip S-vine, gold foil Crescent & Star, small-caps sans-serif titles,
 * stacked PASAPORT / PASSPORT labels, and solid gold biometric chip symbol.
 */
export function PassportFallbackCard({ className, interactive = true }: PassportFallbackCardProps) {
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const { t } = useTranslation();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setRotate({
      x: -y * 14,
      y: x * 16,
    });
  };

  const handlePointerLeave = () => {
    setRotate({ x: 0, y: 0 });
  };

  return (
    <div
      className={cn("relative mx-auto flex items-center justify-center p-4", className)}
      style={{ perspective: "1000px", touchAction: "pan-y" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* 3D Transform Container */}
      <div
        className="relative w-full max-w-[280px] sm:max-w-[320px] aspect-[1/1.42] rounded-s-[3px] rounded-e-[14px] transition-transform duration-200 ease-out shadow-2xl select-none"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
        }}
        role="img"
        aria-label="Turkish Republic Passport representation with gold foil insignia"
      >
        {/* Drop shadow plane */}
        <div
          className="absolute inset-0 rounded-s-[3px] rounded-e-[14px] bg-black/40 blur-xl transform -translate-z-6 scale-95"
          style={{ transform: "translateZ(-20px)" }}
        />

        {/* Paper block spine edge effect (ivory pages with rounded right edge) */}
        <div
          className="absolute top-1 bottom-1 end-0 w-3 rounded-e-[12px] bg-[#FDFBF7] shadow-inner border-y border-stone-300 dark:border-stone-700"
          style={{
            transform: "translateZ(-4px) translateX(2px)",
            backgroundImage:
              "repeating-linear-gradient(to bottom, #FDFBF7 0px, #FDFBF7 2px, #E5E1D8 3px)",
          }}
        />

        {/* Crimson-Burgundy Pebbled Leatherette Cover */}
        <div
          className="relative h-full w-full rounded-s-[3px] rounded-e-[14px] border border-[#8f1d38]/40 overflow-hidden flex flex-col items-center justify-between px-5 py-7 sm:px-6 sm:py-8 text-center shadow-lg"
          style={{
            backgroundColor: "#6d0b22",
            backgroundImage:
              "radial-gradient(circle at 48% 36%, rgba(134, 18, 45, 0.96) 0%, rgba(109, 11, 34, 0.98) 60%, rgba(82, 4, 23, 1) 100%)",
            boxShadow:
              "inset 0 -2px 6px rgba(0, 0, 0, 0.5), 0 16px 36px rgba(0, 0, 0, 0.4)",
          }}
        >
          {/* Pebbled leather micro-grain overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: "radial-gradient(rgba(255,255,255,0.42) 0.8px, transparent 0)",
              backgroundSize: "3px 3px",
            }}
          />

          {/* Left Spine Hinge Crease Groove */}
          <div className="pointer-events-none absolute top-0 bottom-0 start-2 w-[1.5px] bg-gradient-to-b from-black/50 via-white/15 to-black/55" />

          {/* Right-Margin Blind-Debossed Ottoman Tulip S-Vine */}
          <svg
            viewBox="0 0 100 320"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 bottom-0 end-0 h-full w-[26%]"
            aria-hidden="true"
          >
            {/* Double S-wave stem */}
            <path
              d="M 52 -5 C 88 38, 88 76, 52 114 C 18 152, 18 188, 52 224 C 86 260, 86 292, 52 325"
              fill="none"
              stroke="#3a000e"
              strokeWidth="1.4"
              opacity="0.72"
            />
            <path
              d="M 58 -5 C 94 38, 94 76, 58 114 C 24 152, 24 188, 58 224 C 92 260, 92 292, 58 325"
              fill="none"
              stroke="#3a000e"
              strokeWidth="1.4"
              opacity="0.72"
            />
            {/* Alternating blind-debossed 3-petal Ottoman tulip buds */}
            <g transform="translate(36, 68) rotate(-38) scale(0.55)" fill="#450112" fillOpacity="0.24" stroke="#3a000e" strokeWidth="2.1" strokeLinejoin="round">
              <path d="M 0 16 C -11 14, -16 4, -13 -12 L -6 -5 L 0 -17 L 6 -5 L 13 -12 C 16 4, 11 14, 0 16 Z" />
              <path d="M 0 13 L 0 -13 M -6 -5 C -8 3, -5 10, 0 13 M 6 -5 C 8 3, 5 10, 0 13" fill="none" strokeWidth="1.3" />
            </g>
            <g transform="translate(74, 120) rotate(32) scale(0.55)" fill="#450112" fillOpacity="0.24" stroke="#3a000e" strokeWidth="2.1" strokeLinejoin="round">
              <path d="M 0 16 C -11 14, -16 4, -13 -12 L -6 -5 L 0 -17 L 6 -5 L 13 -12 C 16 4, 11 14, 0 16 Z" />
              <path d="M 0 13 L 0 -13 M -6 -5 C -8 3, -5 10, 0 13 M 6 -5 C 8 3, 5 10, 0 13" fill="none" strokeWidth="1.3" />
            </g>
            <g transform="translate(72, 224) rotate(30) scale(0.55)" fill="#450112" fillOpacity="0.24" stroke="#3a000e" strokeWidth="2.1" strokeLinejoin="round">
              <path d="M 0 16 C -11 14, -16 4, -13 -12 L -6 -5 L 0 -17 L 6 -5 L 13 -12 C 16 4, 11 14, 0 16 Z" />
              <path d="M 0 13 L 0 -13 M -6 -5 C -8 3, -5 10, 0 13 M 6 -5 C 8 3, 5 10, 0 13" fill="none" strokeWidth="1.3" />
            </g>
            <g transform="translate(36, 286) rotate(-40) scale(0.55)" fill="#450112" fillOpacity="0.24" stroke="#3a000e" strokeWidth="2.1" strokeLinejoin="round">
              <path d="M 0 16 C -11 14, -16 4, -13 -12 L -6 -5 L 0 -17 L 6 -5 L 13 -12 C 16 4, 11 14, 0 16 Z" />
              <path d="M 0 13 L 0 -13 M -6 -5 C -8 3, -5 10, 0 13 M 6 -5 C 8 3, 5 10, 0 13" fill="none" strokeWidth="1.3" />
            </g>
          </svg>

          {/* Upper-Center Insignia: Turkish Crescent & Star */}
          <div className="relative z-10 mt-6 sm:mt-7 flex flex-col items-center justify-center pe-2">
            <div className="relative flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28">
              <svg viewBox="0 0 120 100" className="w-full h-full drop-shadow-[0_1px_2px_rgba(28,0,8,0.65)]" aria-hidden="true">
                <defs>
                  <linearGradient id="trPassportGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FAE58C" />
                    <stop offset="45%" stopColor="#E8BE4A" />
                    <stop offset="75%" stopColor="#F7DC76" />
                    <stop offset="100%" stopColor="#D9AA38" />
                  </linearGradient>
                </defs>
                {/* Bold right-opening crescent */}
                <path
                  d="M 74 26 A 36 36 0 1 0 74 74 A 29 29 0 1 1 74 26 Z"
                  fill="url(#trPassportGold)"
                />
                {/* 5-Pointed star pointing slightly left-horizontal into crescent */}
                <polygon
                  points="86,34 89.6,44.4 100.6,44.6 91.8,51.2 95,61.6 86,55.4 77,61.6 80.2,51.2 71.4,44.6 82.4,44.4"
                  transform="rotate(-14 86 50)"
                  fill="url(#trPassportGold)"
                />
              </svg>
            </div>

            {/* Middle Titles: Small-Caps Bold Sans-Serif */}
            <div className="mt-3 sm:mt-4 flex flex-col items-center">
              <span className="sr-only">{t.servicesUi.passportCoverTop}</span>
              <span
                aria-hidden="true"
                className="block font-sans font-bold tracking-[0.03em] text-[15px] sm:text-[17px] text-[#F5D871] leading-tight whitespace-nowrap"
                style={{
                  textShadow: "0 1px 2px rgba(28,0,8,0.6)",
                }}
              >
                {renderSmallCaps(t.servicesUi.passportCoverTop)}
              </span>
              <span
                aria-hidden="true"
                className="block font-sans font-bold tracking-[0.03em] text-[12.5px] sm:text-[14px] text-[#EFC85A] mt-1 leading-tight whitespace-nowrap"
                style={{
                  textShadow: "0 1px 2px rgba(28,0,8,0.6)",
                }}
              >
                {renderSmallCaps("REPUBLIC OF TÜRKİYE")}
              </span>
            </div>
            <span className="sr-only">{t.servicesUi.passportCoverMain}</span>
            <span className="sr-only">{t.servicesUi.passportCoverSub}</span>
          </div>

          {/* Lower Labels + Solid Gold Biometric Symbol */}
          <div className="relative z-10 w-full pb-0.5 pe-3 flex flex-col items-center">
            <span
              className="block font-sans font-bold tracking-[0.06em] text-[11px] sm:text-[12px] uppercase text-[#F5D871] leading-tight"
              style={{ textShadow: "0 1px 2px rgba(28,0,8,0.6)" }}
            >
              PASAPORT
            </span>
            <span
              className="block font-sans font-semibold tracking-[0.06em] text-[9.5px] sm:text-[10.5px] uppercase text-[#EFC85A] mt-0.5 leading-tight"
              style={{ textShadow: "0 1px 2px rgba(28,0,8,0.6)" }}
            >
              PASSPORT
            </span>

            {/* Solid Gold ICAO Biometric e-Passport Symbol */}
            <svg viewBox="0 0 60 36" className="mt-2.5 w-8 h-5 sm:w-9 sm:h-[22px] drop-shadow-[0_1px_2px_rgba(28,0,8,0.65)]" aria-hidden="true">
              <rect x="2" y="2" width="56" height="32" rx="2.5" fill="url(#trPassportGold)" />
              <rect x="2" y="15.5" width="56" height="5" fill="#63081d" />
              <circle cx="30" cy="18" r="10.5" fill="#63081d" />
              <circle cx="30" cy="18" r="7.5" fill="url(#trPassportGold)" />
              <circle cx="30" cy="18" r="4.2" fill="#63081d" />
              <rect x="11" y="6" width="6" height="4" fill="#63081d" />
              <rect x="43" y="6" width="6" height="4" fill="#63081d" />
              <rect x="11" y="26" width="6" height="4" fill="#63081d" />
              <rect x="43" y="26" width="6" height="4" fill="#63081d" />
            </svg>

            <div className="sr-only">
              <ShieldCheck className="h-3 w-3 text-[#F5D061]" />
              <span>{t.servicesUi.passportFallbackTitle}</span>
            </div>
          </div>

          {/* Subtle Specular Glint Sheen */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              background:
                "linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(245,208,97,0.08) 40%, transparent 62%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default PassportFallbackCard;
