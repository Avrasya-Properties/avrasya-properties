export const INK_DURATION = 2.2;
export const INK_FADE_DURATION = 0.15;
export const CAPTURE_RESIZE_DELAY = 250;
export const CAPTURE_MUTATION_DELAY = 300;
export const INK_SOFTNESS = 1.4;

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
  const radiusProgress = Math.min(1, Math.hypot(target.x - point.x, target.y - point.y) / (0.7 * maxDistance));
  return duration * (1 - Math.cbrt(1 - radiusProgress));
}
