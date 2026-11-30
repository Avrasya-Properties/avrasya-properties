import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import type { SiteTheme } from "./theme";
import type { InkPoint } from "./params";
import { arrivalDelay, INK_DURATION } from "./params";

gsap.registerPlugin(MorphSVGPlugin);

const SUN_PATH = "M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9";
const MOON_PATH = "M20.2 15.2A9 9 0 0 1 8.8 3.8A9.25 9.25 0 1 0 20.2 15.2Z";

const activeIconTimelines: gsap.core.Timeline[] = [];

export function cancelThemeIconAnimations() {
  while (activeIconTimelines.length > 0) {
    activeIconTimelines.pop()?.kill();
  }
}

export function syncThemeIcons(theme: SiteTheme) {
  cancelThemeIconAnimations();
  const isDark = theme === "dark";
  document.querySelectorAll<SVGPathElement>("[data-theme-icon-body]").forEach((body) => {
    body.setAttribute("d", isDark ? MOON_PATH : SUN_PATH);
  });
  document.querySelectorAll<SVGGElement>("[data-theme-icon-rays]").forEach((raysGroup) => {
    const lines = raysGroup.querySelectorAll<SVGLineElement>("line");
    const targets = lines.length > 0 ? lines : raysGroup;
    gsap.set(targets, {
      opacity: isDark ? 0 : 1,
      scale: isDark ? 0.15 : 1,
      rotation: isDark ? 45 : 0,
      svgOrigin: "12 12",
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((button) => {
    gsap.set(button, { clearProps: "backgroundColor,borderColor,color" });
  });
}

export function animateThemeIcons(
  theme: SiteTheme,
  clickPoint: InkPoint,
  timeScale = 1,
) {
  cancelThemeIconAnimations();
  const nextIsDark = theme === "dark";
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]"));

  buttons.forEach((button, index) => {
    const body = button.querySelector<SVGPathElement>("[data-theme-icon-body]");
    const rayLines = Array.from(
      button.querySelectorAll<SVGLineElement>("[data-theme-icon-rays] line"),
    );
    const rect = button.getBoundingClientRect();
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const localDelay =
      Math.max(0, arrivalDelay(clickPoint, center, INK_DURATION) * 0.85) + index * 0.015;

    const tl = gsap.timeline({ delay: localDelay });
    tl.timeScale(timeScale);

    if (body) {
      tl.to(
        body,
        {
          duration: 0.44,
          ease: "power3.out",
          morphSVG: nextIsDark ? MOON_PATH : SUN_PATH,
        },
        0,
      );
    }

    if (rayLines.length > 0) {
      tl.to(
        rayLines,
        {
          duration: 0.34,
          ease: nextIsDark ? "power3.in" : "power3.out",
          opacity: nextIsDark ? 0 : 1,
          scale: nextIsDark ? 0.15 : 1,
          rotation: nextIsDark ? 45 : 0,
          svgOrigin: "12 12",
          stagger: 0.016,
        },
        0,
      );
    }

    tl.fromTo(
      button,
      {
        backgroundColor: nextIsDark ? "#ffffff" : "#12252b",
        borderColor: nextIsDark ? "#d6d9d5" : "#10785f",
        color: nextIsDark ? "#163038" : "#e5c378",
      },
      {
        duration: 0.44,
        ease: "power3.out",
        backgroundColor: nextIsDark ? "#12252b" : "#ffffff",
        borderColor: nextIsDark ? "#10785f" : "#d6d9d5",
        color: nextIsDark ? "#e5c378" : "#163038",
        clearProps: "backgroundColor,borderColor,color",
      },
      0,
    );

    activeIconTimelines.push(tl);
  });
}

export function setThemeIconTimeScale(scale: number) {
  activeIconTimelines.forEach((tl) => tl.timeScale(scale));
}
