import { type InkPoint } from "./params";
import { applyTheme, currentTheme, type InkTransitionController, type SiteTheme } from "./theme";
import { animateThemeIcons, setThemeIconTimeScale, syncThemeIcons } from "./themeIcon";

function defaultPoint(): InkPoint {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function addCrossFade(theme: SiteTheme) {
  const root = document.documentElement;
  root.classList.add("theme-fade");
  applyTheme(theme);
  window.setTimeout(() => {
    root.classList.remove("theme-fade");
  }, 240);
}

export function createInkTransitionController(): InkTransitionController {
  syncThemeIcons(currentTheme());

  let timeScale = 1;
  let destroyed = false;

  const controller: InkTransitionController = {
    async toggle(point = defaultPoint()) {
      const next: SiteTheme = currentTheme() === "dark" ? "light" : "dark";
      await controller.setTheme(next, point);
    },
    async setTheme(theme, point = defaultPoint()) {
      if (destroyed || theme === currentTheme()) return;
      addCrossFade(theme);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        syncThemeIcons(theme);
      } else {
        animateThemeIcons(theme, point, Math.max(timeScale, 2.2 / 0.35));
      }
    },
    refresh() {
      // Crossfade mode transitions live DOM tokens directly without full-page snapshot clones.
    },
    setTimeScale(scale) {
      if (Number.isFinite(scale) && scale > 0) {
        timeScale = scale;
        setThemeIconTimeScale(scale);
      }
    },
    exportSnapshots() {
      return {
        status: "crossfade-only",
      };
    },
    destroy() {
      destroyed = true;
      window.removeEventListener("keydown", onKeyDown);
    },
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (
      event.key.toLowerCase() !== "t" ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.closest("input, textarea, select, [contenteditable='true'], [role='textbox']")
    ) {
      return;
    }
    event.preventDefault();
    const button = document.querySelector<HTMLElement>("#theme-toggle");
    const rect = button?.getBoundingClientRect();
    void controller.toggle(
      rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : defaultPoint(),
    );
  };

  window.addEventListener("keydown", onKeyDown);
  return controller;
}
