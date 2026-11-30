import gsap from "gsap";
import {
  AVRASYA_RIM_TO_DARK,
  AVRASYA_RIM_TO_LIGHT,
  CAPTURE_MUTATION_DELAY,
  CAPTURE_RESIZE_DELAY,
  INK_DURATION,
  INK_FADE_DURATION,
  type InkPoint,
  farthestCornerDistance,
} from "./params";
import { captureTheme, snapshotKey, waitForPreloaderAndAssets, type PageSnapshot } from "./capture";
import { InkRenderer } from "./renderer";
import { applyTheme, currentTheme, type InkTransitionController, type SiteTheme } from "./theme";
import { animateThemeIcons, setThemeIconTimeScale, syncThemeIcons } from "./themeIcon";

function defaultPoint(): InkPoint {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function shouldUseCrossFade() {
  return (
    !window.WebGL2RenderingContext ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    new URLSearchParams(window.location.search).get("gl") === "0"
  );
}

function addCrossFade(theme: SiteTheme) {
  const root = document.documentElement;
  root.classList.add("theme-fade");
  applyTheme(theme);
  window.setTimeout(() => {
    root.classList.remove("theme-fade");
  }, 470);
}

function isIgnorableMutationTarget(node: Node | null): boolean {
  if (!node) return true;
  const el = node instanceof Element ? node : node.parentElement;
  if (!el) return true;
  return Boolean(
    el.closest(".ink-canvas, [data-html2canvas-ignore], .avrasya-preloader, .marquee-track") ||
    el.tagName === "CANVAS",
  );
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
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
  } catch (err) {
    canvas.dataset["inkStatus"] = "renderer-unavailable";
    canvas.dataset["inkError"] = err instanceof Error ? err.message.slice(0, 180) : String(err).slice(0, 180);
    canvas.remove();
  }

  const snapshots = new Map<SiteTheme, PageSnapshot>();
  const cache = new Map<string, PageSnapshot>();
  let revision = 0;
  let timeScale = 1;
  let activeTween: gsap.core.Tween | null = null;
  let activeFade: gsap.core.Tween | null = null;
  let animating = false;
  let isCapturing = false;
  let pendingRefresh = false;
  let captureTimer = 0;
  let mutationTimer = 0;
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
      scheduleCapture(200);
    }
  };

  const canAnimate = () => {
    if (!renderer || shouldUseCrossFade() || renderer.gl.isContextLost()) return false;
    return Boolean(snapshots.get("light") && snapshots.get("dark"));
  };

  const capturePair = async (requestedRevision: number) => {
    if (destroyed || isCapturing || animating) {
      pendingRefresh = true;
      return;
    }
    isCapturing = true;
    try {
      canvas.dataset["inkStatus"] = "waiting-for-assets";
      await waitForPreloaderAndAssets();
      if (destroyed || animating) {
        pendingRefresh = true;
        return;
      }

      const maxTex = renderer?.maxTextureSize ?? 4096;
      const firstTheme = currentTheme();
      const secondTheme: SiteTheme = firstTheme === "dark" ? "light" : "dark";

      canvas.dataset["inkStatus"] = `capturing-${firstTheme}`;
      const firstSnap = await captureTheme(firstTheme, { maxTextureSize: maxTex, revision: requestedRevision });
      if (destroyed) return;
      snapshots.set(firstTheme, firstSnap);
      cache.set(snapshotKey(firstSnap.width, firstSnap.height, firstSnap.scale, requestedRevision), firstSnap);

      await nextPaint();
      if (destroyed || animating) {
        pendingRefresh = true;
        return;
      }

      canvas.dataset["inkStatus"] = `capturing-${secondTheme}`;
      const secondSnap = await captureTheme(secondTheme, { maxTextureSize: maxTex, revision: requestedRevision });
      if (destroyed) return;
      snapshots.set(secondTheme, secondSnap);
      cache.set(snapshotKey(secondSnap.width, secondSnap.height, secondSnap.scale, requestedRevision), secondSnap);

      while (cache.size > 8) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey === undefined) break;
        cache.delete(oldestKey);
      }

      canvas.dataset["inkStatus"] = "ready";
      delete canvas.dataset["inkError"];
    } catch (error) {
      canvas.dataset["inkStatus"] = "capture-failed";
      canvas.dataset["inkError"] =
        error instanceof Error ? error.message.slice(0, 180) : String(error).slice(0, 180);
      if (import.meta.env.DEV) console.debug("[theme-ink] Snapshot capture failed", error);
    } finally {
      isCapturing = false;
      if (pendingRefresh && !destroyed && !animating) {
        pendingRefresh = false;
        scheduleCapture(350);
      }
    }
  };

  const scheduleCapture = (delay = CAPTURE_RESIZE_DELAY) => {
    if (destroyed) return;
    if (!renderer || shouldUseCrossFade()) {
      pendingRefresh = false;
      canvas.dataset["inkStatus"] = "crossfade-only";
      return;
    }
    if (isCapturing || animating || document.documentElement.classList.contains("theme-fade")) {
      pendingRefresh = true;
      return;
    }
    window.clearTimeout(captureTimer);
    captureTimer = window.setTimeout(() => {
      revision += 1;
      void capturePair(revision);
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
      activeFade = null;
      animating = false;

      if (!activeRenderer || !canAnimate() || !fromSnapshot || !toSnapshot) {
        setCanvasVisible(false);
        addCrossFade(theme);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          syncThemeIcons(theme);
        } else {
          animateThemeIcons(theme, point, Math.max(timeScale, 2.2 / 0.45));
        }
        if (pendingRefresh) {
          pendingRefresh = false;
          scheduleCapture(300);
        }
        return;
      }

      const startSnapshot = interruptedFrame ?? fromSnapshot;
      animateThemeIcons(theme, point, timeScale);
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
      const rimColour = theme === "dark" ? AVRASYA_RIM_TO_DARK : AVRASYA_RIM_TO_LIGHT;

      const draw = () => {
        if (!renderer) return;
        renderer.draw({
          point,
          linear: elapsed.value,
          scrollX: window.scrollX,
          scrollY: window.scrollY,
          seed,
          rotation,
          rimColour,
        });
      };
      draw();

      activeTween = gsap.to(elapsed, {
        value: 1,
        duration: INK_DURATION,
        ease: "none",
        onUpdate: draw,
        onComplete: () => {
          activeTween = null;
          activeFade = gsap.to(canvas, {
            opacity: 0,
            duration: INK_FADE_DURATION,
            ease: "power3.out",
            onComplete: () => {
              setCanvasVisible(false);
              animating = false;
              activeFade = null;
              if (pendingRefresh) {
                pendingRefresh = false;
                scheduleCapture(250);
              }
            },
          });
          activeFade.timeScale(timeScale);
        },
      });
      activeTween.timeScale(timeScale);

      if (!maxDist) draw();
    },
    refresh() {
      revision += 1;
      scheduleCapture(120);
    },
    setTimeScale(scale) {
      if (Number.isFinite(scale) && scale > 0) {
        timeScale = scale;
        activeTween?.timeScale(scale);
        activeFade?.timeScale(scale);
        setThemeIconTimeScale(scale);
      }
    },
    exportSnapshots() {
      const light = snapshots.get("light");
      const dark = snapshots.get("dark");
      return {
        light: light?.canvas.toDataURL("image/png"),
        dark: dark?.canvas.toDataURL("image/png"),
        lightWidth: light?.width,
        lightHeight: light?.height,
        darkWidth: dark?.width,
        darkHeight: dark?.height,
        status: canvas.dataset["inkStatus"] ?? "unknown",
        error: canvas.dataset["inkError"],
      };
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
      scheduleCapture(300);
    }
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
    mutationObserver = new MutationObserver((records) => {
      const hasMeaningfulChange = records.some((r) => !isIgnorableMutationTarget(r.target));
      if (!hasMeaningfulChange) return;
      window.clearTimeout(mutationTimer);
      mutationTimer = window.setTimeout(() => scheduleCapture(200), CAPTURE_MUTATION_DELAY);
    });
    mutationObserver.observe(main, { childList: true, subtree: true, characterData: true });
  }

  scheduleCapture(60);
  return controller;
}
