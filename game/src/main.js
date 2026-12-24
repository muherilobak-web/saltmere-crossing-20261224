// Saltmere Crossing — game state, main loop and mode flow.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp, lerp } from "./config.js";
import { SALT_STARS, LANDMARKS } from "./world-data.js";
import { attachInput } from "./input.js";
import { updatePlayer } from "./player.js";
import { updateCart, toggleCart } from "./vehicle.js";
import { talkToQuestNpc, nearQuestNpc, checkSaltStars, currentQuest } from "./quests.js";
import { makeNpcs, updateNpcs, nearestWanderer } from "./npcs.js";
import { drawWorld } from "./render.js";
import { drawMinimap, drawBigMap } from "./minimap.js";
import { drawHud, drawTitle, drawPause, drawFinish } from "./hud.js";
import { screenToWorld } from "./terrain.js";
import { initAudio, toggleMute, updatePad } from "./audio.js";
import { applyShotStaging } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function freshState() {
  for (const s of SALT_STARS) s.taken = false;
  return {
    mode: "title",
    time: 0,
    elapsed: 0,
    sunT: 0.18,
    sunTarget: 0.18,
    questStage: 0,
    carrying: false,
    finished: false,
    finishTime: 0,
    coins: 0,
    shells: 0,
    distance: 0,
    discovered: new Set(["village"]),
    waypoint: null,
    showMap: false,
    dialog: null,
    toast: "",
    toastUntil: 0,
    prompt: "",
    particles: [],
    npcs: makeNpcs(),
    player: {
      x: 920, y: 1272, vx: 0, vy: 0, face: -Math.PI / 2, speed: 0,
      walkPhase: 0, stamina: 100, sprinting: false, mounted: false, stepTimer: 0,
    },
    cart: {
      x: 985, y: 1448, vx: 0, vy: 0, angle: -0.4, speed: 0,
      wheel: 0, gallop: 0, hoofTimer: 0, onRoad: true,
    },
    cam: { x: 950, y: 1240, zoom: 0.92 },
  };
}

let state = freshState();
const shot = new URLSearchParams(location.search).get("shot");
applyShotStaging(state, shot);

function restart() {
  const keepShot = shot;
  state = freshState();
  state.mode = "play";
  if (keepShot) applyShotStaging(state, keepShot);
  expose();
}
function expose() {
  window.__saltmere = {
    get state() { return state; },
    restart,
    talk: () => talkToQuestNpc(state),
    toggleCart: () => toggleCart(state),
  };
}
expose();

function startPlay() {
  if (state.mode === "title") {
    state.mode = "play";
    state.toast = "Talk to Mira at the Post House — follow the golden route!";
    state.toastUntil = state.time + 5;
  }
  initAudio();
}

function interact() {
  if (state.mode !== "play") return;
  if (talkToQuestNpc(state)) return;
  const nearCart = Math.hypot(state.player.x - state.cart.x, state.player.y - state.cart.y) < 96;
  if (state.player.mounted || nearCart) {
    const msg = toggleCart(state);
    if (msg) {
      state.toast = msg;
      state.toastUntil = state.time + 4;
    }
    return;
  }
  const wanderer = nearestWanderer(state);
  if (wanderer) {
    state.dialog = { name: wanderer.name, text: wanderer.line, until: state.time + 5 };
  }
}

attachInput(canvas, {
  onKey(k) {
    initAudio();
    if (state.mode === "title" && (k === "enter" || k === " ")) { startPlay(); return; }
    if (k === "m" || k === "tab") state.showMap = !state.showMap;
    else if (k === "escape") {
      if (state.showMap) state.showMap = false;
      else if (state.mode === "play") state.mode = "pause";
      else if (state.mode === "pause") state.mode = "play";
    } else if (k === "p") {
      if (state.mode === "play") state.mode = "pause";
      else if (state.mode === "pause") state.mode = "play";
    } else if (k === "e" || k === "f") interact();
    else if (k === "u") {
      const muted = toggleMute();
      state.toast = muted ? "Sound off (U to unmute)" : "Sound on";
      state.toastUntil = state.time + 2.5;
    } else if (k === "r" && state.mode !== "title") restart();
    else if (k === "c") state.waypoint = null;
  },
  onClick(sx, sy) {
    initAudio();
    if (state.mode === "title") { startPlay(); return; }
    if (state.mode !== "play" || state.showMap) return;
    const w = screenToWorld(state, sx, sy);
    state.waypoint = { x: clamp(w.x, 60, WORLD_W - 40), y: clamp(w.y, 160, WORLD_H - 40) };
    state.toast = "Waypoint marked — white route on the map (C clears)";
    state.toastUntil = state.time + 2.6;
  },
  onZoom(dir) {
    state.cam.zoom = clamp(state.cam.zoom + dir * 0.09, 0.68, 1.42);
  },
});

function updatePrompt() {
  state.prompt = "";
  if (state.mode !== "play" || state.showMap || state.finished) return;
  if (state.player.mounted && state.player.speed > 60) return;
  const q = currentQuest(state);
  if (q && nearQuestNpc(state)) {
    state.prompt = state.questStage === 0
      ? `E — Collect the parcel from ${q.npc}`
      : `E — Deliver to ${q.npc}`;
    return;
  }
  const dCart = Math.hypot(state.player.x - state.cart.x, state.player.y - state.cart.y);
  if (state.player.mounted) { state.prompt = "E — Step down from the cart"; return; }
  if (dCart < 96) { state.prompt = "E — Hitch up the horse cart ♞"; return; }
  const wanderer = nearestWanderer(state);
  if (wanderer) state.prompt = `E — Chat with ${wanderer.name}`;
}

function update(dt) {
  state.time += dt;
  if (state.mode !== "play") return;
  if (!state.finished) state.elapsed += dt;
  state.sunT += (state.sunTarget - state.sunT) * Math.min(1, dt * 0.14);
  if (!state.showMap && !state.staged) {
    updatePlayer(state, dt);
    updateCart(state, dt);
    updateNpcs(state, dt);
    checkSaltStars(state, SALT_STARS);
  }
  for (const l of LANDMARKS)
    if (Math.hypot(state.player.x - l.x, state.player.y - l.y) < 240 && !state.discovered.has(l.id)) {
      state.discovered.add(l.id);
      state.toast = `Discovered: ${l.icon} ${l.name} (${state.discovered.size}/9)`;
      state.toastUntil = state.time + 3.4;
    }
  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
  // camera: smooth follow with a look-ahead toward travel
  const lookX = state.player.x + Math.cos(state.player.face) * clamp(state.player.speed * 0.32, 0, 120);
  const lookY = state.player.y + Math.sin(state.player.face) * clamp(state.player.speed * 0.22, 0, 80);
  if (!state.staged) {
    state.cam.x = lerp(state.cam.x, clamp(lookX, 420, WORLD_W - 420), Math.min(1, dt * 3.2));
    state.cam.y = lerp(state.cam.y, clamp(lookY, 330, WORLD_H - 300), Math.min(1, dt * 3.2));
  }
  updatePrompt();
  updatePad(dt);
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state);
  if (state.mode !== "title") {
    drawMinimap(ctx, state);
    drawHud(ctx, state);
  }
  if (state.finished && state.mode === "play") drawFinish(ctx, state);
  if (state.showMap) drawBigMap(ctx, state);
  if (state.mode === "title") drawTitle(ctx, state);
  if (state.mode === "pause") drawPause(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
