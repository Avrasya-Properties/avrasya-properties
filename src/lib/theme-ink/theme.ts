import type { InkPoint } from "./params";

export type SiteTheme = "light" | "dark";

export interface InkSnapshotExport {
  light?: string | undefined;
  dark?: string | undefined;
  lightWidth?: number | undefined;
  lightHeight?: number | undefined;
  darkWidth?: number | undefined;
  darkHeight?: number | undefined;
  status: string;
  error?: string | undefined;
}

export interface InkTransitionController {
  toggle(point?: InkPoint): Promise<void>;
  setTheme(theme: SiteTheme, point?: InkPoint): Promise<void>;
  refresh(): void;
  setTimeScale(scale: number): void;
  exportSnapshots?(): InkSnapshotExport;
  destroy(): void;
}

declare global {
  interface Window {
    __avrasyaInkTransition?: InkTransitionController;
    __avrasyaInkTransitionPromise?: Promise<InkTransitionController | null>;
  }
}

export function currentTheme(): SiteTheme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function applyTheme(theme: SiteTheme, persist = true) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  if (persist) {
    try {
      localStorage.setItem("avrasya_theme_preference", theme);
    } catch {
      // Storage may be unavailable in private or restricted browsing contexts.
    }
    window.dispatchEvent(new Event("avrasya-theme-change"));
  }
}

export function registerController(controller: InkTransitionController) {
  window.__avrasyaInkTransition?.destroy();
  window.__avrasyaInkTransition = controller;
}
