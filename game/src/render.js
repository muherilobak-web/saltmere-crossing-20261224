// World rendering: structures, trees, route line, labels and living detail.
import { VIEW_W, VIEW_H, HORIZON_H, clamp } from "./config.js";
import { LANDMARKS, BUILDINGS, PINES, OAKS, SALT_STARS } from "./world-data.js";
import { drawTerrain, drawHorizon, worldToScreen } from "./terrain.js";
import { drawCourier } from "./player.js";
import { drawCart } from "./vehicle.js";
import { drawPerson, drawQuestGivers } from "./npcs.js";
import { objectivePoint } from "./quests.js";

function onScreen(p, pad = 120) {
  return p.x > -pad && p.x < VIEW_W + pad && p.y > HORIZON_H - pad && p.y < VIEW_H + pad;
}
// Label pills are queued and flushed on top of the world (trees and
// buildings must never cover a name), clamped inside the viewport and
// nudged clear of the HUD corner panels (task, compass, minimap, status,
// controls hint) so no pill is cut off or hidden underneath them.
const HUD_RECTS = [
  [18, 16, 442, 122], [490, 14, 300, 40], [990, 8, 282, 241],
  [18, 696, 430, 86], [828, 742, 434, 42],
];
const pendingLabels = [];
function labelPill(ctx, x, y, text, big) {
  pendingLabels.push({ x, y, text, big });
}
function flushLabels(ctx) {
  for (const { x, y, text, big } of pendingLabels.splice(0)) {
    ctx.font = big ? "700 19px Georgia, serif" : "700 15px Georgia, serif";
    const w = ctx.measureText(text).width + 22;
    const h = big ? 30 : 25;
    let cx = clamp(x, w / 2 + 8, VIEW_W - w / 2 - 8);
    let cy = clamp(y, h / 2 + 8, VIEW_H - h / 2 - 8);
    for (let pass = 0; pass < 3; pass++) {
      for (const [rx, ry, rw, rh] of HUD_RECTS) {
        if (cx + w / 2 <= rx || cx - w / 2 >= rx + rw || cy + h / 2 <= ry || cy - h / 2 >= ry + rh) continue;
        // Shift along whichever escape (left/right/up/down) is shortest.
        const escapes = [
          [rx - w / 2 - 8 - cx, 0], [rx + rw + w / 2 + 8 - cx, 0],
          [0, ry - h / 2 - 8 - cy], [0, ry + rh + h / 2 + 8 - cy],
        ].sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
        cx = clamp(cx + escapes[0][0], w / 2 + 8, VIEW_W - w / 2 - 8);
        cy = clamp(cy + escapes[0][1], h / 2 + 8, VIEW_H - h / 2 - 8);
      }
    }
    ctx.fillStyle = "rgba(32,48,58,0.82)";
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = "rgba(244,185,66,0.85)"; ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#fff6df"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 1);
    ctx.textBaseline = "alphabetic";
  }
}

export function drawRoute(ctx, state) {
  const obj = objectivePoint(state);
  const targets = [];
  if (obj && !state.finished) targets.push({ x: obj.x, y: obj.y, color: "#ffdf6b", main: true });
  if (state.waypoint) targets.push({ x: state.waypoint.x, y: state.waypoint.y, color: "#ffffff", main: false });
  for (const t of targets) {
    const a = worldToScreen(state, state.player.x, state.player.y);
    const b = worldToScreen(state, t.x, t.y);
    ctx.save();
    ctx.setLineDash([16, 13]);
    ctx.lineDashOffset = -state.time * 46;
    ctx.strokeStyle = "rgba(32,48,58,0.55)";
    ctx.lineWidth = 9; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    // pulsing destination ring, clamped to the screen edge when far away
    const cy = clamp(b.y, HORIZON_H + 46, VIEW_H - 56);
    const cx = clamp(b.x, 56, cy < 300 ? 815 : VIEW_W - 56);
    const pulse = 15 + Math.sin(state.time * 4) * 4;
    ctx.strokeStyle = t.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = t.color;
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    if (t.main) {
      const metres = Math.round(Math.hypot(t.x - state.player.x, t.y - state.player.y) / 4);
      labelPill(ctx, cx, cy - 36, `◆ ${obj.name} · ${metres} m`, true);
    }
    ctx.restore();
  }
}

function drawBuilding(ctx, state, b) {
  const z = state.cam.zoom;
  const p = worldToScreen(state, b.x, b.y);
  if (!onScreen(p, 160)) return;
  const w = b.w * z, h = b.h * z;
  ctx.fillStyle = "rgba(30,50,40,0.25)";
  ctx.beginPath(); ctx.ellipse(p.x + 8 * z, p.y + h / 2, w * 0.56, 11 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f3e5c3";
  ctx.fillRect(p.x - w / 2, p.y - h / 2 + 16 * z, w, h - 16 * z);
  ctx.fillStyle = "#e2cda2";
  ctx.fillRect(p.x - w / 2, p.y + h / 2 - 10 * z, w, 10 * z);
  // pitched roof
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(p.x - w / 2 - 9 * z, p.y - h / 2 + 20 * z);
  ctx.lineTo(p.x, p.y - h / 2 - 22 * z);
  ctx.lineTo(p.x + w / 2 + 9 * z, p.y - h / 2 + 20 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const yy = p.y - h / 2 - 22 * z + i * 11 * z;
    ctx.beginPath();
    ctx.moveTo(p.x - (w / 2 + 9 * z) * (i / 4) - 6 * z, yy + 10 * z);
    ctx.lineTo(p.x + (w / 2 + 9 * z) * (i / 4) + 6 * z, yy + 10 * z);
    ctx.stroke();
  }
  // door and glowing windows
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(p.x - 9 * z, p.y + h / 2 - 32 * z, 18 * z, 32 * z);
  const dusk = state.sunT > 0.66;
  ctx.fillStyle = dusk ? "#ffd166" : "#9fd4e8";
  for (const dx of [-w / 3.4, w / 3.4]) {
    ctx.fillRect(p.x + dx - 8 * z, p.y - 2 * z, 16 * z, 18 * z);
    ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 2;
    ctx.strokeRect(p.x + dx - 8 * z, p.y - 2 * z, 16 * z, 18 * z);
  }
  if (b.label) labelPill(ctx, p.x, p.y - h / 2 - 40 * z, b.label, false);
}

function drawPine(ctx, state, t) {
  const z = state.cam.zoom * t.s;
  const p = worldToScreen(state, t.x, t.y);
  if (!onScreen(p, 70)) return;
  const sway = Math.sin(state.time * 1.3 + t.x * 0.05) * 2.2 * z;
  ctx.fillStyle = "rgba(30,50,40,0.24)";
  ctx.beginPath(); ctx.ellipse(p.x + 6 * z, p.y + 4 * z, 17 * z, 6 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(p.x - 3 * z, p.y - 14 * z, 6 * z, 16 * z);
  const greens = ["#2e6b4f", "#35795a", "#3f8a64"];
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * z;
    const baseY = p.y - (10 + i * 20) * z;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(p.x - w + sway * i * 0.4, baseY);
    ctx.lineTo(p.x + sway * (i + 1) * 0.4, baseY - 34 * z);
    ctx.lineTo(p.x + w + sway * i * 0.4, baseY);
    ctx.closePath(); ctx.fill();
  }
}
function drawOak(ctx, state, t) {
  const z = state.cam.zoom * t.s;
  const p = worldToScreen(state, t.x, t.y);
  if (!onScreen(p, 80)) return;
  ctx.fillStyle = "rgba(30,50,40,0.24)";
  ctx.beginPath(); ctx.ellipse(p.x + 7 * z, p.y + 4 * z, 21 * z, 7 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 7 * z; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 26 * z); ctx.stroke();
  const blobs = [[0, -44, 27], [-20, -32, 19], [20, -32, 19], [0, -60, 18]];
  const greens = ["#4f9c4a", "#5cab52", "#6fbc5e", "#86c96e"];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i];
    ctx.beginPath(); ctx.arc(p.x + dx * z, p.y + dy * z, r * z, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = "rgba(255,120,120,0.85)";
  for (let i = 0; i < 5; i++) {
    const a = t.r * 9 + i * 1.7;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * 19 * z, p.y - 42 * z + Math.sin(a) * 15 * z, 3 * z, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighthouse(ctx, state, l) {
  const z = state.cam.zoom;
  const p = worldToScreen(state, l.x, l.y);
  if (!onScreen(p, 260)) return;
  const dusk = clamp((state.sunT - 0.6) / 0.4, 0, 1);
  if (dusk > 0.15) {
    const ang = Math.sin(state.time * 0.45) * 0.5;
    const beam = ctx.createRadialGradient(p.x, p.y - 128 * z, 8, p.x, p.y - 128 * z, 380 * z);
    beam.addColorStop(0, `rgba(255,240,170,${0.5 * dusk})`);
    beam.addColorStop(1, "rgba(255,240,170,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 128 * z);
    ctx.lineTo(p.x + Math.cos(ang - 0.13) * 390 * z, p.y - 128 * z + Math.sin(ang - 0.13) * 390 * z);
    ctx.lineTo(p.x + Math.cos(ang + 0.13) * 390 * z, p.y - 128 * z + Math.sin(ang + 0.13) * 390 * z);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(30,50,40,0.28)";
  ctx.beginPath(); ctx.ellipse(p.x + 10 * z, p.y + 8 * z, 42 * z, 12 * z, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const wBot = (44 - i * 3.4) * z, wTop = (44 - (i + 1) * 3.4) * z;
    const yBot = p.y - i * 26 * z, yTop = p.y - (i + 1) * 26 * z;
    ctx.fillStyle = i % 2 ? "#c94f42" : "#f7f1e3";
    ctx.beginPath();
    ctx.moveTo(p.x - wBot / 2, yBot); ctx.lineTo(p.x - wTop / 2, yTop);
    ctx.lineTo(p.x + wTop / 2, yTop); ctx.lineTo(p.x + wBot / 2, yBot);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#31424e";
  ctx.fillRect(p.x - 19 * z, p.y - 142 * z, 38 * z, 14 * z);
  ctx.fillStyle = dusk > 0.15 ? "#ffe98a" : "#bfe8f5";
  ctx.fillRect(p.x - 12 * z, p.y - 160 * z, 24 * z, 20 * z);
  ctx.strokeStyle = "#31424e"; ctx.lineWidth = 3 * z;
  ctx.strokeRect(p.x - 12 * z, p.y - 160 * z, 24 * z, 20 * z);
  ctx.fillStyle = "#b6503c";
  ctx.beginPath();
  ctx.moveTo(p.x - 17 * z, p.y - 160 * z); ctx.lineTo(p.x, p.y - 184 * z); ctx.lineTo(p.x + 17 * z, p.y - 160 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5e3d20";
  ctx.fillRect(p.x - 8 * z, p.y - 30 * z, 16 * z, 30 * z);
}
function drawWindmill(ctx, state, l) {
  const z = state.cam.zoom;
  const p = worldToScreen(state, l.x, l.y);
  if (!onScreen(p, 260)) return;
  ctx.fillStyle = "rgba(30,50,40,0.26)";
  ctx.beginPath(); ctx.ellipse(p.x + 9 * z, p.y + 8 * z, 44 * z, 12 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8dcc0";
  ctx.beginPath();
  ctx.moveTo(p.x - 34 * z, p.y); ctx.lineTo(p.x - 20 * z, p.y - 104 * z);
  ctx.lineTo(p.x + 20 * z, p.y - 104 * z); ctx.lineTo(p.x + 34 * z, p.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(120,90,50,0.4)"; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x - (34 - i * 3.5) * z, p.y - i * 26 * z);
    ctx.lineTo(p.x + (34 - i * 3.5) * z, p.y - i * 26 * z);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath();
  ctx.moveTo(p.x - 27 * z, p.y - 104 * z); ctx.lineTo(p.x, p.y - 136 * z); ctx.lineTo(p.x + 27 * z, p.y - 104 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5e3d20";
  ctx.fillRect(p.x - 9 * z, p.y - 34 * z, 18 * z, 34 * z);
  const hubY = p.y - 112 * z;
  for (let i = 0; i < 4; i++) {
    const a = state.time * 0.85 + (i * Math.PI) / 2;
    const ex = p.x + Math.cos(a) * 74 * z, ey = hubY + Math.sin(a) * 74 * z;
    ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 5 * z; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(p.x, hubY); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = "rgba(247,241,227,0.94)";
    const px = -Math.sin(a) * 17 * z, py = Math.cos(a) * 17 * z;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * 22 * z, hubY + Math.sin(a) * 22 * z);
    ctx.lineTo(ex, ey); ctx.lineTo(ex + px, ey + py);
    ctx.lineTo(p.x + Math.cos(a) * 22 * z + px, hubY + Math.sin(a) * 22 * z + py);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#f4b942";
  ctx.beginPath(); ctx.arc(p.x, hubY, 8 * z, 0, Math.PI * 2); ctx.fill();
}
function drawRuins(ctx, state, l) {
  const z = state.cam.zoom;
  const p = worldToScreen(state, l.x, l.y);
  if (!onScreen(p, 240)) return;
  ctx.fillStyle = "rgba(30,50,40,0.26)";
  ctx.beginPath(); ctx.ellipse(p.x + 8 * z, p.y + 8 * z, 52 * z, 13 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#a8a29a";
  ctx.beginPath();
  ctx.moveTo(p.x - 38 * z, p.y); ctx.lineTo(p.x - 34 * z, p.y - 96 * z);
  ctx.lineTo(p.x - 12 * z, p.y - 78 * z); ctx.lineTo(p.x + 4 * z, p.y - 112 * z);
  ctx.lineTo(p.x + 22 * z, p.y - 84 * z); ctx.lineTo(p.x + 38 * z, p.y - 60 * z);
  ctx.lineTo(p.x + 40 * z, p.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(80,76,70,0.55)"; ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x - 37 * z, p.y - i * 20 * z);
    ctx.lineTo(p.x + 39 * z, p.y - i * 18 * z);
    ctx.stroke();
  }
  ctx.fillStyle = "#3a3f45";
  ctx.beginPath(); ctx.arc(p.x + 2 * z, p.y - 58 * z, 11 * z, Math.PI, 0); ctx.fill();
  ctx.fillRect(p.x - 9 * z, p.y - 58 * z, 22 * z, 30 * z);
  ctx.fillStyle = "#5d9c46";
  for (let i = 0; i < 7; i++) {
    const vx = p.x + (-30 + i * 10) * z;
    ctx.beginPath(); ctx.arc(vx, p.y - (30 + (i % 3) * 22) * z, 8 * z, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#8f8a82";
  ctx.save(); ctx.translate(p.x - 62 * z, p.y + 2 * z); ctx.rotate(0.5);
  ctx.fillRect(-16 * z, -8 * z, 32 * z, 16 * z); ctx.restore();
}
function drawWaterfall(ctx, state, l) {
  const z = state.cam.zoom;
  const p = worldToScreen(state, l.x, l.y);
  if (!onScreen(p, 300)) return;
  ctx.fillStyle = "#7d8a90";
  ctx.beginPath();
  ctx.moveTo(p.x - 150 * z, p.y + 30 * z); ctx.lineTo(p.x - 110 * z, p.y - 92 * z);
  ctx.lineTo(p.x - 30 * z, p.y - 118 * z); ctx.lineTo(p.x + 60 * z, p.y - 104 * z);
  ctx.lineTo(p.x + 140 * z, p.y - 70 * z); ctx.lineTo(p.x + 155 * z, p.y + 30 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#95a3a9";
  ctx.beginPath();
  ctx.moveTo(p.x - 110 * z, p.y - 92 * z); ctx.lineTo(p.x - 30 * z, p.y - 118 * z);
  ctx.lineTo(p.x - 18 * z, p.y + 30 * z); ctx.lineTo(p.x - 90 * z, p.y + 30 * z);
  ctx.closePath(); ctx.fill();
  const fall = ctx.createLinearGradient(0, p.y - 110 * z, 0, p.y + 34 * z);
  fall.addColorStop(0, "rgba(220,248,255,0.95)");
  fall.addColorStop(1, "rgba(120,205,230,0.9)");
  ctx.fillStyle = fall;
  ctx.fillRect(p.x - 34 * z, p.y - 112 * z, 68 * z, 146 * z);
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3 * z;
  for (let i = 0; i < 6; i++) {
    const x = p.x + (-26 + i * 11) * z;
    const off = (state.time * 190 + i * 47) % 130;
    ctx.beginPath();
    ctx.moveTo(x, p.y + (-108 + off) * z);
    ctx.lineTo(x, p.y + (-84 + off) * z);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 9; i++) {
    const a = i * 0.8 + state.time * 2;
    ctx.beginPath();
    ctx.ellipse(p.x + Math.cos(a) * 42 * z, p.y + 36 * z + Math.sin(a * 2) * 5 * z, 17 * z, 6 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,120,150,0.5)"; ctx.lineWidth = 6 * z;
  ctx.beginPath(); ctx.arc(p.x, p.y + 30 * z, 92 * z, Math.PI * 1.12, Math.PI * 1.72); ctx.stroke();
  ctx.strokeStyle = "rgba(255,210,90,0.5)";
  ctx.beginPath(); ctx.arc(p.x, p.y + 30 * z, 80 * z, Math.PI * 1.12, Math.PI * 1.72); ctx.stroke();
}
function drawDock(ctx, state, l) {
  const z = state.cam.zoom;
  const p = worldToScreen(state, l.x, l.y);
  if (!onScreen(p, 300)) return;
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(p.x - 170 * z, p.y - 14 * z, 210 * z, 34 * z);
  ctx.fillStyle = "#a8743f";
  for (let x = -164; x < 36; x += 24) ctx.fillRect(p.x + x * z, p.y - 10 * z, 17 * z, 26 * z);
  for (const dx of [-160, -100, -40, 24]) {
    ctx.fillStyle = "#6e4525";
    ctx.fillRect(p.x + dx * z, p.y + 14 * z, 9 * z, 26 * z);
  }
  // sailboat bobbing at the pier
  const bob = Math.sin(state.time * 1.7) * 4 * z;
  const bx = p.x - 128 * z, by = p.y + 66 * z + bob;
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath(); ctx.ellipse(bx, by + 20 * z, 58 * z, 9 * z, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a4a2b";
  ctx.beginPath();
  ctx.moveTo(bx - 56 * z, by); ctx.lineTo(bx + 58 * z, by);
  ctx.lineTo(bx + 38 * z, by + 22 * z); ctx.lineTo(bx - 36 * z, by + 22 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5e3d20"; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 92 * z); ctx.stroke();
  ctx.fillStyle = "#f7f1e3";
  ctx.beginPath();
  ctx.moveTo(bx + 4 * z, by - 90 * z); ctx.lineTo(bx + 4 * z, by - 8 * z); ctx.lineTo(bx + 50 * z, by - 8 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ef7aa5";
  ctx.beginPath();
  ctx.moveTo(bx - 4 * z, by - 82 * z); ctx.lineTo(bx - 4 * z, by - 8 * z); ctx.lineTo(bx - 40 * z, by - 8 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b6503c";
  ctx.beginPath();
  ctx.moveTo(bx, by - 92 * z); ctx.lineTo(bx + 22 * z, by - 86 * z); ctx.lineTo(bx, by - 79 * z);
  ctx.closePath(); ctx.fill();
  // crates and barrels
  for (const [dx, dy] of [[-30, -34], [2, -30], [-14, -58]]) {
    ctx.fillStyle = "#c98d4b";
    ctx.fillRect(p.x + dx * z, p.y + dy * z, 26 * z, 24 * z);
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2;
    ctx.strokeRect(p.x + dx * z, p.y + dy * z, 26 * z, 24 * z);
  }
}
function drawMarketStalls(ctx, state) {
  const z = state.cam.zoom;
  const stalls = [[970, 1040, "#c94f42"], [1060, 1030, "#3f8a9e"], [1140, 1060, "#e0a63c"], [1000, 1180, "#7a5aa0"]];
  for (const [x, y, color] of stalls) {
    const p = worldToScreen(state, x, y);
    if (!onScreen(p, 110)) continue;
    ctx.fillStyle = "rgba(30,50,40,0.22)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 24 * z, 40 * z, 9 * z, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(p.x - 34 * z, p.y, 68 * z, 22 * z);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#f7f1e3" : color;
      ctx.beginPath();
      ctx.moveTo(p.x + (-40 + i * 13.4) * z, p.y - 4 * z);
      ctx.lineTo(p.x + (-34 + i * 13.4) * z, p.y - 30 * z);
      ctx.lineTo(p.x + (-21 + i * 13.4) * z, p.y - 30 * z);
      ctx.lineTo(p.x + (-27 + i * 13.4) * z, p.y - 4 * z);
      ctx.closePath(); ctx.fill();
    }
    const goods = ["#e85447", "#f4b942", "#7ac74f", "#ef7aa5"];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = goods[i % 4];
      ctx.beginPath(); ctx.arc(p.x + (-26 + i * 7.5) * z, p.y + 8 * z, 4.6 * z, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawSaltStars(ctx, state) {
  const z = state.cam.zoom;
  for (const s of SALT_STARS) {
    if (s.taken) continue;
    const p = worldToScreen(state, s.x, s.y);
    if (!onScreen(p, 50)) continue;
    const pulse = 1 + Math.sin(state.time * 3.4 + s.id) * 0.18;
    ctx.save();
    ctx.translate(p.x, p.y - 12 * z + Math.sin(state.time * 2.2 + s.id) * 4 * z);
    ctx.rotate(state.time * 1.4 + s.id);
    ctx.scale(z * pulse, z * pulse);
    ctx.fillStyle = "#ffdf6b";
    ctx.strokeStyle = "#b97f10"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 7 : 16;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
function drawBirds(ctx, state) {
  ctx.strokeStyle = "rgba(32,48,58,0.75)";
  ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 431 + state.time * (34 + i * 4)) % (VIEW_W + 220)) - 110;
    const by = 150 + ((i * 97) % 210) + Math.sin(state.time * 2 + i) * 9;
    const flap = Math.sin(state.time * 9 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}
function drawParticles(ctx, state) {
  const z = state.cam.zoom;
  for (const pt of state.particles) {
    const p = worldToScreen(state, pt.x, pt.y);
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, pt.size * z, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, state) {
  drawHorizon(ctx, state);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HORIZON_H, VIEW_W, VIEW_H - HORIZON_H);
  ctx.clip();
  drawTerrain(ctx, state);
  drawRoute(ctx, state);
  drawSaltStars(ctx, state);
  drawMarketStalls(ctx, state);

  const drawables = [];
  for (const b of BUILDINGS) drawables.push({ y: b.y + 30, fn: () => drawBuilding(ctx, state, b) });
  for (const t of PINES) drawables.push({ y: t.y, fn: () => drawPine(ctx, state, t) });
  for (const t of OAKS) drawables.push({ y: t.y, fn: () => drawOak(ctx, state, t) });
  for (const l of LANDMARKS) {
    if (l.id === "lighthouse") drawables.push({ y: l.y + 10, fn: () => drawLighthouse(ctx, state, l) });
    if (l.id === "windmill") drawables.push({ y: l.y + 10, fn: () => drawWindmill(ctx, state, l) });
    if (l.id === "ruins") drawables.push({ y: l.y + 10, fn: () => drawRuins(ctx, state, l) });
    if (l.id === "waterfall") drawables.push({ y: l.y - 60, fn: () => drawWaterfall(ctx, state, l) });
    if (l.id === "dock") drawables.push({ y: l.y + 20, fn: () => drawDock(ctx, state, l) });
  }
  const cartP = worldToScreen(state, state.cart.x, state.cart.y);
  drawables.push({
    y: state.cart.y + 16,
    fn: () => drawCart(ctx, cartP.x, cartP.y, state.cart.angle, state.cart.wheel, state.cart.gallop, state.cam.zoom, state.carrying),
  });
  for (const n of state.npcs) {
    const p = worldToScreen(state, n.x, n.y);
    if (onScreen(p, 70))
      drawables.push({ y: n.y, fn: () => drawPerson(ctx, p.x, p.y, n.face, n.walkPhase, n.color, state.cam.zoom, null) });
  }
  if (!state.player.mounted) {
    const pp = worldToScreen(state, state.player.x, state.player.y);
    drawables.push({
      y: state.player.y + 4,
      fn: () => drawCourier(ctx, pp.x, pp.y, state.player.face, state.player.walkPhase, state.cam.zoom, state.carrying),
    });
  } else {
    const pp = worldToScreen(state, state.player.x, state.player.y - 26);
    drawables.push({
      y: state.cart.y + 18,
      fn: () => drawCourier(ctx, pp.x, pp.y, state.player.face, 0, state.cam.zoom * 0.92, false),
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawQuestGivers(ctx, state, (x, y) => worldToScreen(state, x, y));
  drawParticles(ctx, state);
  // landmark name plates for whatever is in view
  for (const l of LANDMARKS) {
    const p = worldToScreen(state, l.x, l.y);
    if (!onScreen(p, -30)) continue;
    const lift = l.id === "lighthouse" ? 212 : l.id === "windmill" ? 196 : l.id === "ruins" ? 140 : 84;
    const ly = p.y - lift * state.cam.zoom;
    labelPill(ctx, clamp(p.x, 132, ly < 300 ? 800 : VIEW_W - 172), ly, `${l.icon} ${l.name}`, true);
  }
  flushLabels(ctx);
  drawBirds(ctx, state);
  // dusk wash over the world
  const dusk = clamp((state.sunT - 0.7) / 0.3, 0, 1);
  if (dusk > 0) {
    ctx.fillStyle = `rgba(70,50,110,${dusk * 0.22})`;
    ctx.fillRect(0, HORIZON_H, VIEW_W, VIEW_H - HORIZON_H);
    ctx.fillStyle = `rgba(255,140,70,${dusk * 0.1})`;
    ctx.fillRect(0, HORIZON_H, VIEW_W, 190);
  }
  ctx.restore();
}
