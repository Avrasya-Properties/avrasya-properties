import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import type { SiteTheme } from "./theme";
import type { InkPoint } from "./params";
import { arrivalDelay, INK_DURATION } from "./params";

gsap.registerPlugin(MorphSVGPlugin);

const SUN_PATH = "M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9";
const MOON_PATH = "M20.2 15.2A9 9 0 0 1 8.8 3.8A9.25 9.25 0 1 0 20.2 15.2Z";

export function syncThemeIcons(theme: SiteTheme) {
  document.querySelectorAll<SVGPathElement>("[data-theme-icon-body]").forEach((body) => {
    body.setAttribute("d", theme === "dark" ? MOON_PATH : SUN_PATH);
  });
  document.querySelectorAll<SVGGElement>("[data-theme-icon-rays]").forEach((rays) => {
    gsap.set(rays, { opacity: theme === "dark" ? 0 : 1, scale: theme === "dark" ? 0.2 : 1, rotation: theme === "dark" ? 30 : 0, transformOrigin: "50% 50%" });
  });
}

export function animateThemeIcons(theme: SiteTheme, clickPoint: InkPoint, duration = INK_DURATION) {
  const nextIsDark = theme === "dark";
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]"));
  buttons.forEach((button, index) => {
    const body = button.querySelector<SVGPathElement>("[data-theme-icon-body]");
    const rays = button.querySelector<SVGGElement>("[data-theme-icon-rays]");
    const rect = button.getBoundingClientRect();
    const localDelay = arrivalDelay(clickPoint, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, duration) + index * 0.018;
    gsap.delayedCall(localDelay, () => {
      if (body) {
        gsap.to(body, {
          duration: 0.24,
          ease: "power3.out",
          morphSVG: nextIsDark ? MOON_PATH : SUN_PATH,
        });
      }
      if (rays) {
        gsap.to(rays, {
          duration: 0.22,
          ease: "power3.in",
          opacity: nextIsDark ? 0 : 1,
          scale: nextIsDark ? 0.2 : 1,
          rotation: nextIsDark ? 30 : 0,
          transformOrigin: "50% 50%",
          stagger: 0.012,
        });
      }
      gsap.fromTo(button, {
        backgroundColor: nextIsDark ? "#ffffff" : "#12252b",
        borderColor: nextIsDark ? "#d6d9d5" : "#8f743f",
        color: nextIsDark ? "#163038" : "#e5c378",
      }, {
        duration: 0.24,
        ease: "power3.out",
        backgroundColor: nextIsDark ? "#12252b" : "#ffffff",
        borderColor: nextIsDark ? "#8f743f" : "#d6d9d5",
        color: nextIsDark ? "#e5c378" : "#163038",
        clearProps: "backgroundColor,borderColor,color",
      });
    });
  });
}
