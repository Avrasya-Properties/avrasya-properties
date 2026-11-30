import React from "react";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/hooks/useLanguage";

export interface ThemeToggleProps {
  variant?: "navbar" | "compact" | "mobile";
  className?: string;
}

const SUN_PATH = "M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9";

export function ThemeToggle({ variant = "navbar", className = "" }: ThemeToggleProps) {
  const { isDark, toggleThemeAt } = useTheme();
  const { t } = useTranslation();
  const isCompact = variant !== "navbar";
  const pointId = variant === "navbar" ? "theme-toggle" : `theme-toggle-${variant}`;

  const onClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const point = event.detail === 0
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: event.clientX, y: event.clientY };
    toggleThemeAt(point);
  };

  return (
    <button
      id={pointId}
      type="button"
      data-testid="theme-toggle-button"
      data-ink-live
      data-theme-toggle
      aria-pressed={isDark}
      aria-label={isDark ? t.chrome.switchToLight : t.chrome.switchToDark}
      title={isDark ? t.chrome.switchToLight : t.chrome.switchToDark}
      onClick={onClick}
      className={`theme-toggle-control relative z-[1001] inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
        isCompact ? "h-10 w-10" : "h-9 w-9"
      } ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 overflow-visible" aria-hidden="true">
        <g data-theme-icon-rays stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <line x1="12" y1="1.8" x2="12" y2="4" />
          <line x1="12" y1="20" x2="12" y2="22.2" />
          <line x1="1.8" y1="12" x2="4" y2="12" />
          <line x1="20" y1="12" x2="22.2" y2="12" />
          <line x1="4.78" y1="4.78" x2="6.34" y2="6.34" />
          <line x1="17.66" y1="17.66" x2="19.22" y2="19.22" />
          <line x1="4.78" y1="19.22" x2="6.34" y2="17.66" />
          <line x1="17.66" y1="6.34" x2="19.22" y2="4.78" />
        </g>
        <path
          data-theme-icon-body
          d={SUN_PATH}
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="0.8"
        />
      </svg>
    </button>
  );
}

export default ThemeToggle;
