// Minimap and the full valley map — both drawn from the same world data.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp } from "./config.js";
import { LANDMARKS, ROADS, RIVER_X, shoreX } from "./world-data.js";
import { objectivePoint } from "./quests.js";

function drawMapBase(ctx, x, y, w, h, state, labels) {
  const sx = (wx) => x + (wx / WORLD_W) * w;
  const sy = (wy) => y + (wy / WORLD_H) * h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
  ctx.fillStyle = "#79b657";
  ctx.fillRect(x, y, w, h);
  // fields
  ctx.fillStyle = "#e3b959";
  ctx.fillRect(sx(1580), sy(820), (420 / WORLD_W) * w, (300 / WORLD_H) * h);
  ctx.fillRect(sx(2020), sy(780), (380 / WORLD_W) * w, (260 / WORLD_H) * h);
  ctx.fillStyle = "#a9c95e";
  ctx.fillRect(sx(560), sy(880), (300 / WORLD_W) * w, (220 / WORLD_H) * h);
  // forests
  ctx.fillStyle = "rgba(46,107,79,0.75)";
  for (const [fx, fy, fw, fh] of [[1520, 190, 980, 540], [430, 180, 460, 420], [1980, 1080, 520, 640]]) {
    ctx.beginPath();
    ctx.ellipse(sx(fx + fw / 2), sy(fy + fh / 2), (fw / WORLD_W) * w * 0.52, (fh / WORLD_H) * h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // sea + beach
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let wy = 0; wy <= WORLD_H; wy += 80) ctx.lineTo(sx(shoreX(wy)), sy(wy));
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = "#1d6f8e";
  ctx.fill();
  ctx.strokeStyle = "#eed9a4";
  ctx.lineWidth = Math.max(3, w * 0.012);
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 80) {
    if (wy === 0) ctx.moveTo(sx(shoreX(wy) + 40), sy(wy));
    else ctx.lineTo(sx(shoreX(wy) + 40), sy(wy));
  }
  ctx.stroke();
  // river
  ctx.strokeStyle = "#3fa7b8";
  ctx.lineWidth = Math.max(3, w * 0.016);
  ctx.beginPath(); ctx.moveTo(sx(RIVER_X), sy(230)); ctx.lineTo(sx(RIVER_X), sy(WORLD_H)); ctx.stroke();
  // roads
  ctx.strokeStyle = "#c9a06b";
  ctx.lineWidth = Math.max(2.4, w * 0.009);
  ctx.lineJoin = "round";
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => (i === 0 ? ctx.moveTo(sx(rx), sy(ry)) : ctx.lineTo(sx(rx), sy(ry))));
    ctx.stroke();
  }
  // route to the objective
  const obj = objectivePoint(state);
  if (obj && !state.finished) {
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -state.time * 30;
    ctx.strokeStyle = "#20303a";
    ctx.lineWidth = Math.max(4, w * 0.012);
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y)); ctx.lineTo(sx(obj.x), sy(obj.y)); ctx.stroke();
    ctx.strokeStyle = "#ffdf6b";
    ctx.lineWidth = Math.max(2.6, w * 0.008);
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y)); ctx.lineTo(sx(obj.x), sy(obj.y)); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 7 + Math.sin(state.time * 4) * 2.4;
    ctx.strokeStyle = "#ffdf6b"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(sx(obj.x), sy(obj.y), pulse * (w / 260), 0, Math.PI * 2); ctx.stroke();
  }
  if (state.waypoint) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(sx(state.waypoint.x), sy(state.waypoint.y), Math.max(3.4, w * 0.011), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#20303a"; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // landmark pins
  for (const l of LANDMARKS) {
    const px = sx(l.x), py = sy(l.y);
    ctx.fillStyle = "#fff6df";
    ctx.strokeStyle = "#20303a";
    ctx.lineWidth = 1.8;
    const r = labels ? 13 : 9.5;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#20303a";
    ctx.font = `${labels ? 15 : 11}px Georgia, serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(l.icon, px, py + 0.5);
    if (labels) {
      ctx.font = "700 19px Georgia, serif";
      const tw = ctx.measureText(l.name).width + 18;
      // The village/market/stable cluster gets hand-spread label offsets
      // (dx, dy from the pin) so the three pills stop crowding each other.
      const off = { village: [-124, -4], market: [46, -46], stable: [110, 28] }[l.id] || [0, -42];
      const lx = clamp(px + off[0], x + tw / 2 + 4, x + w - tw / 2 - 4);
      const ly = clamp(py + off[1], y + 16, y + h - 16);
      ctx.fillStyle = "rgba(32,48,58,0.86)";
      ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly - 14, tw, 27, 13); ctx.fill();
      ctx.fillStyle = "#fff6df";
      ctx.fillText(l.name, lx, ly);
    }
  }
  ctx.textBaseline = "alphabetic";
  // cart and player markers — the brown square is big enough that its
  // corners stay visible around the red dot when the cart is hitched
  const cs = labels ? 21 : 15;
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(sx(state.cart.x) - cs / 2, sy(state.cart.y) - cs / 2, cs, cs);
  ctx.strokeStyle = "#5e3d20"; ctx.lineWidth = 2;
  ctx.strokeRect(sx(state.cart.x) - cs / 2, sy(state.cart.y) - cs / 2, cs, cs);
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.fillStyle = "#e85447";
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(px, py, labels ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const fa = state.player.face;
  ctx.strokeStyle = "#e85447"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(fa) * 17, py + Math.sin(fa) * 17); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "rgba(32,48,58,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}

export function drawMinimap(ctx, state) {
  const w = 264, h = 193, x = VIEW_W - w - 18, y = 16;
  ctx.fillStyle = "rgba(32,48,58,0.88)";
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, w + 16, h + 40, 18); ctx.fill();
  drawMapBase(ctx, x, y, w, h, state, false);
  ctx.fillStyle = "#fff6df";
  ctx.font = "700 16px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("MAP · Saltmere Valley", x + 2, y + h + 24);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffdf6b";
  ctx.fillText("M = big map", x + w - 2, y + h + 24);
}

export function drawBigMap(ctx, state) {
  ctx.fillStyle = "rgba(24,36,44,0.72)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 1010, h = 660, x = (VIEW_W - w) / 2, y = 86;
  ctx.fillStyle = "#f3e5c3";
  ctx.beginPath(); ctx.roundRect(x - 18, y - 58, w + 36, h + 104, 22); ctx.fill();
  ctx.fillStyle = "#20303a";
  ctx.font = "900 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Saltmere Valley — Courier's Map", VIEW_W / 2, y - 18);
  drawMapBase(ctx, x, y, w, h, state, true);
  ctx.fillStyle = "#20303a";
  ctx.font = "700 18px Georgia, serif";
  const obj = objectivePoint(state);
  const line = state.finished
    ? "All five deliveries complete. The lighthouse shines tonight."
    : `Route: you → ${obj ? obj.name : ""}   ·   red dot = you   ·   brown square = cart   ·   M / Tab / Esc = close`;
  ctx.fillText(line, VIEW_W / 2, y + h + 34);
  // compass rose
  const cx = x + w - 52, cy = y + 54;
  ctx.strokeStyle = "#20303a"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#b6503c";
  ctx.beginPath(); ctx.moveTo(cx, cy - 28); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#20303a";
  ctx.font = "900 17px Georgia, serif";
  ctx.fillText("N", cx, cy - 36);
}
