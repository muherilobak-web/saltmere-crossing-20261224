// The valley of Saltmere: landmarks, roads, buildings, scatter and quests.
import { seededRandom } from "./config.js";

export const LANDMARKS = [
  { id: "lighthouse", name: "Saltmere Lighthouse", short: "Lighthouse", x: 470, y: 320, icon: "▲" },
  { id: "waterfall", name: "Widow's Falls", short: "Waterfall", x: 1320, y: 300, icon: "≋" },
  { id: "windmill", name: "Pell Windmill", short: "Windmill", x: 2080, y: 430, icon: "✳" },
  { id: "village", name: "Saltmere Village", short: "Village", x: 920, y: 1230, icon: "⌂" },
  { id: "market", name: "Lantern Market", short: "Market", x: 1050, y: 1110, icon: "◆" },
  { id: "stable", name: "Cart Stable", short: "Stable", x: 1010, y: 1360, icon: "♞" },
  { id: "dock", name: "Gull Dock", short: "Dock", x: 430, y: 1470, icon: "⚓" },
  { id: "ruins", name: "Ruined Watchtower", short: "Ruins", x: 2160, y: 1460, icon: "♜" },
  { id: "farm", name: "Amber Fields", short: "Fields", x: 1760, y: 980, icon: "☀" },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// Dirt roads the cart loves. Each road is a polyline of world points.
export const ROADS = [
  // coast road: dock -> village -> lighthouse
  [[430, 1470], [560, 1400], [760, 1310], [920, 1260], [820, 1020], [700, 760], [560, 520], [470, 350]],
  // east road: village -> bridge -> fields -> ruins
  [[920, 1260], [1120, 1250], [1320, 1250], [1560, 1200], [1800, 1120], [2000, 1280], [2160, 1440]],
  // north road: village -> north bridge -> windmill
  [[920, 1230], [1080, 980], [1320, 700], [1560, 600], [1840, 510], [2080, 450]],
  // market lane
  [[920, 1230], [1050, 1130], [1180, 900], [1320, 700]],
];

export const RIVER_X = 1320;
export const BRIDGES = [
  { x: 1320, y: 1250, w: 190, h: 92 },
  { x: 1320, y: 700, w: 190, h: 92 },
];

export function shoreX(y) {
  return 350 + Math.sin(y * 0.004) * 46 + Math.sin(y * 0.011) * 18;
}
export function isWater(x, y) {
  if (x < shoreX(y)) return true;
  const inRiver = Math.abs(x - RIVER_X) < 52 && y > 210;
  if (inRiver && !BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2)) return true;
  return false;
}
export function isBridge(x, y) {
  return BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2);
}
function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
export function distanceToRoad(x, y) {
  let best = 1e9;
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      best = Math.min(best, segmentDistance(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]));
  return best;
}
export function onRoad(x, y) {
  return distanceToRoad(x, y) < 34 || isBridge(x, y);
}

export const BUILDINGS = [
  { x: 840, y: 1160, w: 104, h: 78, roof: "#b6503c", label: "Post House" },
  { x: 960, y: 1140, w: 92, h: 72, roof: "#3f6d8e", label: "" },
  { x: 860, y: 1330, w: 96, h: 74, roof: "#7a5aa0", label: "" },
  { x: 1040, y: 1090, w: 118, h: 66, roof: "#c97b2d", label: "" },
  { x: 1010, y: 1370, w: 130, h: 76, roof: "#8a5a33", label: "" },
  { x: 720, y: 1240, w: 84, h: 66, roof: "#4f8a5b", label: "" },
  { x: 2050, y: 520, w: 92, h: 70, roof: "#b6503c", label: "Miller's Hut" },
  { x: 1820, y: 1040, w: 100, h: 72, roof: "#c97b2d", label: "Barn" },
  { x: 520, y: 1420, w: 96, h: 70, roof: "#3f6d8e", label: "" },
];

const rng = seededRandom(20261224);
function scatter(count, accept) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 60) {
    const x = 120 + rng() * 2380;
    const y = 180 + rng() * 1620;
    if (accept(x, y)) out.push({ x, y, s: 0.75 + rng() * 0.7, r: rng() });
  }
  return out;
}
const clearOfLife = (x, y) =>
  !isWater(x, y) && x > shoreX(y) + 60 && distanceToRoad(x, y) > 62 &&
  BUILDINGS.every((b) => Math.abs(x - b.x) > b.w || Math.abs(y - b.y) > b.h) &&
  LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > 110);

export const PINES = scatter(240, (x, y) => {
  const forest = (x > 1500 && y < 760) || (x < 900 && y < 620) || (x > 1900 && y > 1050);
  return forest && clearOfLife(x, y);
});
export const OAKS = scatter(90, clearOfLife);
export const FLOWERS = scatter(420, (x, y) => !isWater(x, y) && x > shoreX(y) + 30);
export const ROCKS = scatter(70, (x, y) => !isWater(x, y) && distanceToRoad(x, y) > 46);
export const GRASS_TUFTS = scatter(520, (x, y) => !isWater(x, y) && x > shoreX(y) + 24);

// Twelve salt stars hidden around the valley for explorers.
export const SALT_STARS = [
  [520, 640], [760, 420], [1180, 520], [1500, 360], [1960, 700], [2320, 980],
  [640, 1620], [1120, 1560], [1620, 1480], [2260, 1640], [1460, 880], [900, 860],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

export const QUESTS = [
  {
    from: "village", npc: "Mira the Postkeeper", npcX: 880, npcY: 1210,
    title: "1/5 · The Morning Parcel",
    objective: "Collect the parcel from Mira at Saltmere Village",
    say: "Morning, courier! A parcel of lamp oil for Gull Dock. The cart at the stable is yours — press E to hitch up.",
    reward: 0, parcel: "Lamp-oil parcel",
  },
  {
    from: "dock", npc: "Captain Bram", npcX: 470, npcY: 1440,
    title: "2/5 · Lamp Oil to the Dock",
    objective: "Deliver the lamp oil to Captain Bram at Gull Dock",
    say: "Lamp oil, just in time. Take this sailcloth north-east to Pell Windmill — mind the river bridge.",
    reward: 30, parcel: "Sailcloth bundle",
  },
  {
    from: "windmill", npc: "Pell the Miller", npcX: 2040, npcY: 480,
    title: "3/5 · Sailcloth to the Windmill",
    objective: "Carry the sailcloth to Pell at the Windmill",
    say: "Fine cloth! My sails will sing. Flour for old Ivo at the Ruined Watchtower, south-east past Amber Fields.",
    reward: 40, parcel: "Flour sack",
  },
  {
    from: "ruins", npc: "Sage Ivo", npcX: 2120, npcY: 1410,
    title: "4/5 · Flour to the Ruins",
    objective: "Bring the flour to Sage Ivo at the Ruined Watchtower",
    say: "You crossed the whole valley. One last run: the polished lens to the Lighthouse before dusk. Ride, courier!",
    reward: 50, parcel: "Polished lens",
  },
  {
    from: "lighthouse", npc: "Keeper Wren", npcX: 510, npcY: 360,
    title: "5/5 · The Lens at Dusk",
    objective: "Deliver the lens to Keeper Wren at the Lighthouse",
    say: "The lens! Tonight Saltmere shines from dock to tower. The valley thanks you, courier of the crossing.",
    reward: 80, parcel: "",
  },
];

export const WANDERERS = [
  { name: "Tomas", x: 940, y: 1280, home: [920, 1260], color: "#c95d4f", line: "Roads are faster for the cart, fields for your feet." },
  { name: "Ana", x: 1060, y: 1160, home: [1050, 1130], color: "#4f7fc9", line: "Salt stars hide where the view is best. Twelve in all!" },
  { name: "Finn", x: 500, y: 1500, home: [470, 1470], color: "#4fae7a", line: "Gulls say the windmill road crosses the north bridge." },
  { name: "Ruth", x: 1780, y: 1080, home: [1800, 1100], color: "#c9a44f", line: "Amber Fields glow gold when the sun leans west." },
  { name: "Odo", x: 700, y: 820, home: [700, 800], color: "#8a6fc9", line: "Widow's Falls roars after rain. Mind the spray." },
  { name: "Liv", x: 1980, y: 560, home: [2000, 540], color: "#c94f8a", line: "Pell's sails turn slowest at noon, fastest at dusk." },
];
