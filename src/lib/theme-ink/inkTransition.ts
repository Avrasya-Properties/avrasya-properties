import gsap from "gsap";
import { CAPTURE_MUTATION_DELAY, CAPTURE_RESIZE_DELAY, INK_DURATION, INK_FADE_DURATION, type InkPoint, farthestCornerDistance } from "./params";
import { captureTheme, snapshotKey, waitForPageAssets, type PageSnapshot } from "./capture";
import { InkRenderer } from "./renderer";
import { applyTheme, currentTheme, type InkTransitionController, type SiteTheme } from "./theme";
import { animateThemeIcons, syncThemeIcons } from "./themeIcon";

const BACKGROUNDS: Record<SiteTheme, string> = { light: "#f9f8f5", dark: "#0b161a" };

function defaultPoint(): InkPoint {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function shouldUseCrossFade() {
  return !window.WebGL2RenderingContext ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    new URLSearchParams(window.location.search).get("gl") === "0";
}

function addCrossFade(theme: SiteTheme) {
  const root = document.documentElement;
  root.classList.add("theme-fade");
  applyTheme(theme);
  window.setTimeout(() => {
    root.classList.remove("theme-fade");
  }, 470);
}

export function createInkTransitionController(): InkTransitionController {
  const canvas = document.createElement("canvas");
  canvas.className = "ink-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("data-html2canvas-ignore", "true");
  canvas.dataset["inkStatus"] = "initializing";
  document.body.append(canvas);
  syncThemeIcons(currentTheme());

  let renderer: InkRenderer | null = null;
  try {
    renderer = new InkRenderer(canvas);
    canvas.dataset["inkStatus"] = "capturing";
  } catch {
    canvas.dataset["inkStatus"] = "renderer-unavailable";
    canvas.remove();
  }

  const snapshots = new Map<SiteTheme, PageSnapshot>();
  const cache = new Map<string, PageSnapshot>();
  let revision = 0;
  let timeScale = 1;
  let activeTween: gsap.core.Tween | null = null;
  let activeFade: gsap.core.Tween | null = null;
  let animating = false;
  let pendingRefresh = false;
  let captureTimer = 0;
  let mutationTimer = 0;
  let captureGeneration = 0;
  let seed = Math.random();
  let rotation = Math.random() * Math.PI * 2;
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let destroyed = false;

  const setCanvasVisible = (visible: boolean) => {
    canvas.style.visibility = visible ? "visible" : "hidden";
    canvas.style.opacity = visible ? "1" : "0";
  };

  const onContextLost = () => {
    activeTween?.kill();
    activeFade?.kill();
    activeTween = null;
    activeFade = null;
    animating = false;
    setCanvasVisible(false);
    syncThemeIcons(currentTheme());
    if (pendingRefresh) {
      pendingRefresh = false;
      scheduleCapture(0);
    }
  };

  const canAnimate = () => {
    if (!renderer || shouldUseCrossFade() || renderer.gl.isContextLost()) return false;
    return Boolean(snapshots.get("light") && snapshots.get("dark"));
  };

  const capturePair = async (requestedRevision: number) => {
    const generation = ++captureGeneration;
    canvas.dataset["inkStatus"] = "waiting-for-assets";
    await waitForPageAssets();
    canvas.dataset["inkStatus"] = "capturing-themes";
    const [light, dark] = await Promise.all([
      captureTheme("light", { maxTextureSize: renderer?.maxTextureSize ?? 4096, revision: requestedRevision }),
      captureTheme("dark", { maxTextureSize: renderer?.maxTextureSize ?? 4096, revision: requestedRevision }),
    ]);
    if (destroyed || generation !== captureGeneration || requestedRevision !== revision) return;
    snapshots.set("light", light);
    snapshots.set("dark", dark);
    canvas.dataset["inkStatus"] = "ready";
    delete canvas.dataset["inkError"];
    cache.set(snapshotKey(light.width, light.height, light.scale, requestedRevision), light);
    cache.set(snapshotKey(dark.width, dark.height, dark.scale, requestedRevision), dark);
    while (cache.size > 8) cache.delete(cache.keys().next().value as string);
  };

  const scheduleCapture = (delay = CAPTURE_RESIZE_DELAY) => {
    // Snapshotting is only needed for the WebGL ink effect. In fallback-only
    // environments, avoid cloning and rasterizing the entire page on startup.
    if (!renderer || shouldUseCrossFade()) {
      pendingRefresh = false;
      canvas.dataset["inkStatus"] = "crossfade-only";
      return;
    }
    if (animating || document.documentElement.classList.contains("theme-fade")) {
      pendingRefresh = true;
      return;
    }
    window.clearTimeout(captureTimer);
    captureTimer = window.setTimeout(() => {
      revision += 1;
      void capturePair(revision).catch((error) => {
        canvas.dataset["inkStatus"] = "capture-failed";
        canvas.dataset["inkError"] = error instanceof Error ? error.message.slice(0, 180) : String(error).slice(0, 180);
        if (import.meta.env.DEV) console.debug("[theme-ink] Snapshot capture failed", error);
      });
    }, delay);
  };

  const controller: InkTransitionController = {
    async toggle(point = defaultPoint()) {
      const next: SiteTheme = currentTheme() === "dark" ? "light" : "dark";
      await controller.setTheme(next, point);
    },
    async setTheme(theme, point = defaultPoint()) {
      if (destroyed || theme === currentTheme()) return;
      const activeRenderer = renderer;
      const fromTheme = currentTheme();
      const fromSnapshot = snapshots.get(fromTheme);
      const toSnapshot = snapshots.get(theme);
      const interruptedFrame = animating && renderer ? renderer.captureCurrentFrame() : null;
      activeTween?.kill();
      activeTween = null;
      activeFade?.kill();
      animating = false;

      if (!activeRenderer || !canAnimate() || !fromSnapshot || !toSnapshot) {
        setCanvasVisible(false);
        addCrossFade(theme);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          syncThemeIcons(theme);
        } else {
          animateThemeIcons(theme, point, Math.min(0.45, INK_DURATION * timeScale));
        }
        if (pendingRefresh) {
          pendingRefresh = false;
          scheduleCapture(0);
        }
        return;
      }

      const startSnapshot = interruptedFrame ?? fromSnapshot;
      animateThemeIcons(theme, point, INK_DURATION * timeScale);
      applyTheme(theme);
      animating = true;
      pendingRefresh = false;
      seed = Math.random();
      rotation = Math.random() * Math.PI * 2;
      activeRenderer.setSnapshots(startSnapshot, toSnapshot, Boolean(interruptedFrame));
      canvas.style.visibility = "visible";
      canvas.style.opacity = "1";
      const maxDist = farthestCornerDistance(point, window.innerWidth, window.innerHeight);
      const elapsed = { value: 0 };
      const draw = () => {
        if (!renderer) return;
        renderer.draw({
          point,
          linear: elapsed.value,
          scrollY: window.scrollY,
          documentWidth: Math.max(document.documentElement.clientWidth, window.innerWidth),
          documentHeight: Math.max(document.documentElement.scrollHeight, window.innerHeight),
          seed,
          rotation,
          rimColour: BACKGROUNDS[theme],
        });
      };
      draw();
      activeTween = gsap.to(elapsed, {
        value: 1,
        duration: INK_DURATION * timeScale,
        ease: "none",
        onUpdate: draw,
        onComplete: () => {
          activeTween = null;
          activeFade = gsap.to(canvas, {
            opacity: 0,
            duration: INK_FADE_DURATION * timeScale,
            ease: "power3.out",
            onComplete: () => {
              setCanvasVisible(false);
              animating = false;
              activeFade = null;
              if (pendingRefresh) {
                pendingRefresh = false;
                scheduleCapture(0);
              }
            },
          });
        },
      });
      if (!maxDist) draw();
    },
    refresh() {
      revision += 1;
      scheduleCapture(0);
    },
    setTimeScale(scale) {
      if (Number.isFinite(scale) && scale > 0) timeScale = scale;
    },
    destroy() {
      destroyed = true;
      window.clearTimeout(captureTimer);
      window.clearTimeout(mutationTimer);
      activeTween?.kill();
      activeFade?.kill();
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onAssetLoad, true);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      renderer?.destroy();
      canvas.remove();
    },
  };

  const onResize = () => scheduleCapture(CAPTURE_RESIZE_DELAY);
  const onAssetLoad = (event: Event) => {
    if (event.target instanceof HTMLImageElement || event.target instanceof HTMLVideoElement) {
      scheduleCapture(0);
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== "t" || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true'], [role='textbox']")) return;
    event.preventDefault();
    const button = document.querySelector<HTMLElement>("#theme-toggle");
    const rect = button?.getBoundingClientRect();
    void controller.toggle(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : defaultPoint());
  };
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("load", onAssetLoad, true);
  window.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("webglcontextlost", onContextLost);
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => scheduleCapture(CAPTURE_RESIZE_DELAY));
    resizeObserver.observe(document.body);
  }
  const main = document.querySelector("main");
  if (main && typeof MutationObserver !== "undefined") {
    mutationObserver = new MutationObserver(() => {
      window.clearTimeout(mutationTimer);
      mutationTimer = window.setTimeout(() => scheduleCapture(0), CAPTURE_MUTATION_DELAY);
    });
    mutationObserver.observe(main, { childList: true, subtree: true, characterData: true });
  }

  scheduleCapture(0);
  return controller;
}
