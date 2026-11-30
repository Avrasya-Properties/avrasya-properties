import { PAGE_BACKGROUNDS } from "./params";
import type { SiteTheme } from "./theme";

export interface PageSnapshot {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  scale: number;
  theme: SiteTheme;
}

export interface CaptureOptions {
  maxTextureSize: number;
  revision: number;
}

let colorProbeCtx: CanvasRenderingContext2D | null = null;

function getColorProbeCtx(): CanvasRenderingContext2D | null {
  if (colorProbeCtx) return colorProbeCtx;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  colorProbeCtx = c.getContext("2d", { willReadFrequently: true });
  return colorProbeCtx;
}

const resolvedColorCache = new Map<string, string>();

/**
 * Resolves any CSS color string (`oklch(...)`, `oklab(...)`, `lab(...)`, `lch(...)`,
 * `color-mix(...)`, modern `hsl(...)`) via the browser's own CSS/Canvas2D engine into sRGB
 * `rgb(...)` / `rgba(...)` that `html2canvas` 1.4.1 parses reliably without throwing.
 */
function resolveCssColorExpr(expr: string): string {
  const cached = resolvedColorCache.get(expr);
  if (cached) return cached;

  const ctx = getColorProbeCtx();
  if (!ctx) return expr;

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "rgba(0,0,0,0)";
  try {
    ctx.fillStyle = expr;
  } catch {
    return "transparent";
  }

  // If browser accepted expression (fillStyle isn't stuck at transparent unless expr is transparent)
  const serialized = ctx.fillStyle;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  const r = data[0] ?? 0;
  const g = data[1] ?? 0;
  const b = data[2] ?? 0;
  const a = (data[3] ?? 0) / 255;

  let out: string;
  if (a <= 0) {
    out = "rgba(0, 0, 0, 0)";
  } else if (a >= 0.996) {
    out = typeof serialized === "string" && serialized.startsWith("#") ? serialized : `rgb(${r}, ${g}, ${b})`;
  } else {
    out = `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
  }

  if (resolvedColorCache.size > 600) resolvedColorCache.clear();
  resolvedColorCache.set(expr, out);
  return out;
}

const UNSUPPORTED_FN_START = /\b(color-mix|oklch|oklab|lch|lab)\(/gi;

/**
 * Scans CSS text for modern CSS Color 4/5 functions (including nested parens inside
 * `color-mix(...)`) and converts each call into concrete `rgb(...)` / `rgba(...)`.
 */
function sanitizeCssColorFunctions(input: string): string {
  if (!/(?:color-mix|oklch|oklab|lch|lab)\(/i.test(input)) return input;

  let result = "";
  let cursor = 0;
  UNSUPPORTED_FN_START.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = UNSUPPORTED_FN_START.exec(input)) !== null) {
    const start = match.index;
    if (start < cursor) continue;

    // Walk matching parentheses to capture nested calls cleanly
    let depth = 0;
    let end = start;
    for (let i = start; i < input.length; i++) {
      const ch = input[i];
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }

    if (depth !== 0 || end <= start) break;

    result += input.slice(cursor, start);
    const expr = input.slice(start, end);
    const resolved = expr.includes("var(") ? expr : resolveCssColorExpr(expr);
    result += resolved;
    cursor = end;
    UNSUPPORTED_FN_START.lastIndex = end;
  }

  result += input.slice(cursor);
  return result;
}

function sanitizeClonedStylesheets(clonedDocument: Document) {
  // 1. Inline & sanitize same-origin <link rel="stylesheet"> sheets so html2canvas never
  //    crashes on Tailwind v4 `color-mix(in oklab, ...)` or `oklch(...)` declarations.
  const links = Array.from(clonedDocument.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
  for (const link of links) {
    const href = link.href || link.getAttribute("href") || "";
    const matchingSheet = Array.from(document.styleSheets).find((s) => s.href && (s.href === href || s.href.endsWith(href)));
    if (!matchingSheet) continue;
    try {
      const rules = matchingSheet.cssRules;
      let cssText = "";
      for (let i = 0; i < rules.length; i++) {
        cssText += `${rules[i]?.cssText ?? ""}\n`;
      }
      if (/(?:color-mix|oklch|oklab|lch|lab)\(/i.test(cssText)) {
        const replacement = clonedDocument.createElement("style");
        replacement.setAttribute("data-sanitized-sheet", href);
        replacement.textContent = sanitizeCssColorFunctions(cssText);
        link.replaceWith(replacement);
      }
    } catch {
      // Cross-origin stylesheet (e.g., Google Fonts); leave untouched.
    }
  }

  // 2. Sanitize inline <style> tags
  clonedDocument.querySelectorAll("style").forEach((styleEl) => {
    if (styleEl.textContent && /(?:color-mix|oklch|oklab|lch|lab)\(/i.test(styleEl.textContent)) {
      styleEl.textContent = sanitizeCssColorFunctions(styleEl.textContent);
    }
  });
}

const SNAPSHOT_COLOR_PROPERTIES = [
  "color",
  "background-color",
  "background-image",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "outline-color",
  "box-shadow",
  "fill",
  "stroke",
  "text-decoration-color",
  "-webkit-text-stroke-color",
] as const;

function normalizeSnapshotElements(clonedDocument: Document, targetTheme: SiteTheme) {
  const view = clonedDocument.defaultView;
  if (!view) return;

  // Swap theme-sensitive logos so the target snapshot shows the right logo bitmap cleanly
  clonedDocument.querySelectorAll<HTMLImageElement>("img[data-theme-logo-light][data-theme-logo-dark]").forEach((img) => {
    const nextSrc = targetTheme === "dark" ? img.dataset["themeLogoLight"] : img.dataset["themeLogoDark"];
    if (nextSrc && img.getAttribute("src") !== nextSrc) {
      img.setAttribute("src", nextSrc);
    }
  });

  // Hide live elements above the ink canvas, strip frozen overlays, pause media
  clonedDocument.querySelectorAll<HTMLElement>("[data-ink-live]").forEach((element) => {
    element.style.visibility = "hidden";
  });
  clonedDocument.querySelectorAll<HTMLElement>(".ink-canvas, .avrasya-preloader").forEach((el) => el.remove());
  clonedDocument.querySelectorAll<HTMLVideoElement>("video").forEach((video) => video.pause());

  // Normalize only color-bearing & backdrop properties so snapshot cloning stays fast
  clonedDocument.querySelectorAll<HTMLElement>("*").forEach((element) => {
    const computed = view.getComputedStyle(element);
    for (let index = 0; index < SNAPSHOT_COLOR_PROPERTIES.length; index += 1) {
      const property = SNAPSHOT_COLOR_PROPERTIES[index]!;
      const value = computed.getPropertyValue(property);
      if (value && /(?:color-mix|oklch|oklab|lch|lab)\(/i.test(value)) {
        element.style.setProperty(property, sanitizeCssColorFunctions(value), "important");
      }
    }
    if (computed.backdropFilter && computed.backdropFilter !== "none") {
      element.style.setProperty("backdrop-filter", "none", "important");
    }
  });
}

function settleWithin(promise: Promise<unknown>, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    promise.then(finish, finish);
  });
}

export async function waitForPreloaderAndAssets(): Promise<void> {
  // Wait briefly for first-visit preloader curtain to lift so snapshots aren't occluded
  await settleWithin(
    new Promise<void>((resolve) => {
      const check = () => {
        if (!document.querySelector(".avrasya-preloader")) {
          resolve();
          return;
        }
        window.setTimeout(check, 120);
      };
      check();
    }),
    2800,
  );

  const fontReady = "fonts" in document ? document.fonts.ready.catch(() => undefined) : Promise.resolve();
  await settleWithin(fontReady, 4000);

  const images = Array.from(document.images);
  images.forEach((image) => {
    if (!image.complete && image.loading === "lazy") {
      image.loading = "eager";
    }
  });

  await Promise.allSettled(
    images.map((image) => {
      const decoded =
        typeof image.decode === "function"
          ? Promise.resolve().then(() => image.decode())
          : image.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
              image.addEventListener("load", () => resolve(), { once: true });
              image.addEventListener("error", () => resolve(), { once: true });
            });
      return settleWithin(decoded, 4000);
    }),
  );
}

export function snapshotKey(width: number, height: number, scale: number, revision: number) {
  return `${width}x${height}@${scale.toFixed(3)}#${revision}`;
}

export async function captureTheme(
  theme: SiteTheme,
  { maxTextureSize }: CaptureOptions,
): Promise<PageSnapshot> {
  const width = Math.max(1, document.documentElement.clientWidth);
  const height = Math.max(document.documentElement.scrollHeight, document.documentElement.clientHeight);
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const requestedScale = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2);
  const scale = Math.max(0.1, Math.min(requestedScale, maxTextureSize / width, maxTextureSize / height));
  const { default: html2canvas } = await import("html2canvas");
  const backgroundColor = PAGE_BACKGROUNDS[theme];

  const canvas = await html2canvas(document.body, {
    width,
    height,
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0,
    windowWidth: width,
    windowHeight: document.documentElement.clientHeight,
    scale,
    useCORS: true,
    logging: false,
    imageTimeout: 5000,
    backgroundColor,
    ignoreElements: (element) => element.hasAttribute("data-html2canvas-ignore"),
    onclone(clonedDocument) {
      clonedDocument.documentElement.setAttribute("data-theme", theme);
      clonedDocument.documentElement.style.colorScheme = theme;
      clonedDocument.documentElement.classList.add("ink-snapshot");
      sanitizeClonedStylesheets(clonedDocument);
      normalizeSnapshotElements(clonedDocument, theme);
    },
  });

  return { canvas, width, height, scale, theme };
}
