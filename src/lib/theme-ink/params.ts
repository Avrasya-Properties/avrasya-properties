export const INK_DURATION = 2.2;
export const INK_FADE_DURATION = 0.15;
export const CAPTURE_RESIZE_DELAY = 250;
export const CAPTURE_MUTATION_DELAY = 300;
export const INK_SOFTNESS = 1.4;

export const AVRASYA_INK_DEEP = "#163038";
export const AVRASYA_INK_EMERALD = "#10785f";
export const AVRASYA_RIM_TO_DARK = "#10785f";
export const AVRASYA_RIM_TO_LIGHT = "#163038";

export const PAGE_BACKGROUNDS = {
  light: "#f9f8f5",
  dark: "#0b161a",
} as const;

export type InkPoint = { x: number; y: number };

export function farthestCornerDistance(point: InkPoint, width: number, height: number) {
  return Math.max(
    Math.hypot(point.x, point.y),
    Math.hypot(width - point.x, point.y),
    Math.hypot(point.x, height - point.y),
    Math.hypot(width - point.x, height - point.y),
  );
}

export function arrivalDelay(point: InkPoint, target: InkPoint, duration: number) {
  const maxDistance = farthestCornerDistance(point, window.innerWidth, window.innerHeight);
  if (maxDistance <= 0) return 0;
  const radiusProgress = Math.max(
    0,
    Math.min(1, Math.hypot(target.x - point.x, target.y - point.y) / (0.7 * maxDistance)),
  );
  return duration * (1 - Math.cbrt(1 - radiusProgress));
}
