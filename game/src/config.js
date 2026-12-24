// Saltmere Crossing — shared constants for the whole valley.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WORLD_W = 2600;
export const WORLD_H = 1900;
export const HORIZON_H = 118;

export const PLAYER_SPEED = 196;
export const SPRINT_SPEED = 308;
export const CART_ROAD_SPEED = 402;
export const CART_FIELD_SPEED = 248;
export const INTERACT_RADIUS = 86;

export const COLORS = {
  ink: "#20303a",
  paper: "#fff6df",
  gold: "#f4b942",
  route: "#ffdf6b",
  seaDeep: "#1d6f8e",
  seaShallow: "#3fa7b8",
  sand: "#eed9a4",
  grass: "#79b657",
  grassDark: "#5d9c46",
  pine: "#2e6b4f",
  road: "#c9a06b",
  roofRed: "#b6503c",
  roofBlue: "#3f6d8e",
};

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
// Deterministic scatter so every visit grows the same valley.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function formatClock(sunT) {
  const mins = Math.round(360 + sunT * 780);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}
