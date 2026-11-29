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

const PAGE_BACKGROUNDS: Record<SiteTheme, string> = { light: "#f9f8f5", dark: "#0b161a" };

function parseCssNumber(value: string, percentScale = 1) {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;
  return value.trim().endsWith("%") ? parsed * percentScale / 100 : parsed;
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

function toSrgbChannel(linear: number) {
  const value = linear <= 0.0031308 ? 12.92 * linear : 1.055 * Math.pow(Math.max(0, linear), 1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, value)) * 255);
}

function normalizeSnapshotColorFunction(value: string) {
  return value.replace(/\b(oklab|oklch)\(([^)]*)\)/gi, (original, space: string, body: string) => {
    const [channels = "", alphaRaw] = body.split("/");
    const parts = channels.trim().split(/[\s,]+/).filter(Boolean);
    if (parts.length < 3) return original;
    const lightnessRaw = parts[0] ?? "0";
    const secondRaw = parts[1] ?? "0";
    const thirdRaw = parts[2] ?? "0";

    const lightness = parseCssNumber(lightnessRaw, 1);
    let a = 0;
    let b = 0;
    if (space.toLowerCase() === "oklch") {
      const chroma = parseCssNumber(secondRaw, 0.4);
      const angle = thirdRaw.endsWith("turn")
        ? parseCssNumber(thirdRaw) * Math.PI * 2
        : thirdRaw.endsWith("rad")
          ? parseCssNumber(thirdRaw)
          : parseCssNumber(thirdRaw) * Math.PI / 180;
      a = chroma * Math.cos(angle);
      b = chroma * Math.sin(angle);
    } else {
      a = parseCssNumber(secondRaw, 1);
      b = parseCssNumber(thirdRaw, 1);
    }

    const lRoot = lightness + 0.3963377774 * a + 0.2158037573 * b;
    const mRoot = lightness - 0.1055613458 * a - 0.0638541728 * b;
    const sRoot = lightness - 0.0894841775 * a - 1.2914855480 * b;
    const l = lRoot * lRoot * lRoot;
    const m = mRoot * mRoot * mRoot;
    const s = sRoot * sRoot * sRoot;
    const red = toSrgbChannel(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
    const green = toSrgbChannel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
    const blue = toSrgbChannel(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
    const alpha = alphaRaw === undefined ? 1 : Math.max(0, Math.min(1, parseCssNumber(alphaRaw.trim(), 1)));
    return alpha < 1 ? `rgba(${red}, ${green}, ${blue}, ${alpha})` : `rgb(${red}, ${green}, ${blue})`;
  });
}

function normalizeSnapshotColors(document: Document) {
  const view = document.defaultView;
  if (!view) return;
  document.querySelectorAll<HTMLElement>("*").forEach((element) => {
    const computed = view.getComputedStyle(element);
    for (let index = 0; index < computed.length; index += 1) {
      const property = computed.item(index);
      const value = computed.getPropertyValue(property);
      if (!value || !/(?:oklab|oklch)\(/i.test(value)) continue;
      element.style.setProperty(property, normalizeSnapshotColorFunction(value), "important");
    }
  });
}

export async function waitForPageAssets() {
  const fontReady = "fonts" in document ? document.fonts.ready.catch(() => undefined) : Promise.resolve();
  await settleWithin(fontReady, 5000);

  const images = Array.from(document.images);
  images.forEach((image) => {
    if (!image.complete && image.loading === "lazy") image.loading = "eager";
  });

  await Promise.allSettled(images.map((image) => {
    const decoded = typeof image.decode === "function"
      ? Promise.resolve().then(() => image.decode())
      : image.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
    return settleWithin(decoded, 5000);
  }));
}

export function snapshotKey(width: number, height: number, scale: number, revision: number) {
  return `${width}x${height}@${scale.toFixed(3)}#${revision}`;
}

export async function captureTheme(theme: SiteTheme, { maxTextureSize }: CaptureOptions): Promise<PageSnapshot> {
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
    onclone(clonedDocument) {
      clonedDocument.documentElement.setAttribute("data-theme", theme);
      clonedDocument.documentElement.style.colorScheme = theme;
      clonedDocument.documentElement.classList.add("ink-snapshot");
      normalizeSnapshotColors(clonedDocument);
      clonedDocument.querySelectorAll<HTMLElement>("[data-ink-live]").forEach((element) => {
        element.style.visibility = "hidden";
      });
      clonedDocument.querySelectorAll<HTMLElement>(".ink-canvas").forEach((element) => element.remove());
      clonedDocument.querySelectorAll<HTMLElement>(".avrasya-preloader").forEach((element) => element.remove());
      clonedDocument.querySelectorAll<HTMLVideoElement>("video").forEach((video) => video.pause());
    },
  });
  return { canvas, width, height, scale, theme };
}
