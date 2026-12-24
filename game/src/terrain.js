// Terrain and horizon: sea, beach, river, roads, fields and the far skyline.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, HORIZON_H, clamp, lerp } from "./config.js";
import { ROADS, BRIDGES, RIVER_X, shoreX, FLOWERS, GRASS_TUFTS, ROCKS } from "./world-data.js";

export function worldToScreen(state, x, y) {
  return {
    x: (x - state.cam.x) * state.cam.zoom + VIEW_W / 2,
    y: (y - state.cam.y) * state.cam.zoom + VIEW_H / 2 + 34,
  };
}
export function screenToWorld(state, sx, sy) {
  return {
    x: (sx - VIEW_W / 2) / state.cam.zoom + state.cam.x,
    y: (sy - VIEW_H / 2 - 34) / state.cam.zoom + state.cam.y,
  };
}
function visible(state, x, y, pad = 90) {
  const p = worldToScreen(state, x, y);
  return p.x > -pad && p.x < VIEW_W + pad && p.y > HORIZON_H - pad && p.y < VIEW_H + pad;
}
function poly(ctx, state, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const p = worldToScreen(state, x, y);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawTerrain(ctx, state) {
  const z = state.cam.zoom;
  const dusk = clamp((state.sunT - 0.72) / 0.28, 0, 1);
  // meadow base with mowing bands
  ctx.fillStyle = dusk > 0.5 ? "#5d8a4c" : "#79b657";
  ctx.fillRect(0, HORIZON_H, VIEW_W, VIEW_H - HORIZON_H);
  for (let i = 0; i < 14; i++) {
    const y = i * 150 - 60;
    if (!visible(state, state.cam.x, y, 300)) continue;
    const p = worldToScreen(state, 0, y);
    ctx.fillStyle = i % 2 ? "rgba(255,255,220,0.055)" : "rgba(20,80,30,0.05)";
    ctx.fillRect(0, p.y, VIEW_W, 150 * z);
  }
  // amber crop fields east
  const fields = [
    [1580, 820, 420, 300, "#e3b959"], [2020, 780, 380, 260, "#d9a441"],
    [1620, 1180, 360, 240, "#cdd06a"], [560, 880, 300, 220, "#a9c95e"],
    [1500, 300, 340, 220, "#b7cf6b"],
  ];
  for (const [x, y, w, h, c] of fields) {
    if (!visible(state, x + w / 2, y + h / 2, 420)) continue;
    const p = worldToScreen(state, x, y);
    ctx.fillStyle = c;
    ctx.fillRect(p.x, p.y, w * z, h * z);
    ctx.strokeStyle = "rgba(120,80,20,0.35)";
    ctx.lineWidth = 2;
    for (let r = 18; r < h; r += 26) {
      const q = worldToScreen(state, x, y + r);
      ctx.beginPath(); ctx.moveTo(p.x, q.y); ctx.lineTo(p.x + w * z, q.y); ctx.stroke();
    }
  }
  // sea and beach along the west shore
  const shorePts = [];
  for (let y = -80; y <= WORLD_H + 80; y += 60) shorePts.push([shoreX(y), y]);
  poly(ctx, state, [[-200, -200], ...shorePts, [-200, WORLD_H + 200]], "#1d6f8e");
  const beachPts = shorePts.map(([x, y]) => [x + 74, y]);
  ctx.beginPath();
  shorePts.forEach(([x, y], i) => { const p = worldToScreen(state, x, y); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  [...beachPts].reverse().forEach(([x, y]) => { const p = worldToScreen(state, x, y); ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.fillStyle = "#eed9a4";
  ctx.fill();
  // animated surf + wave flecks
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let y = -60; y <= WORLD_H + 60; y += 50) {
      const x = shoreX(y) - 14 - k * 30 + Math.sin(state.time * 1.6 + y * 0.02 + k) * 7;
      const p = worldToScreen(state, x, y);
      if (p.y < HORIZON_H - 40 || p.y > VIEW_H + 40) continue;
      if (y === -60) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(190,240,255,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = 40 + ((i * 173) % 300);
    const y = ((i * 389 + state.time * 26) % (WORLD_H + 120)) - 60;
    if (!visible(state, x, y, 40)) continue;
    const p = worldToScreen(state, x, y);
    ctx.beginPath(); ctx.arc(p.x, p.y, 13 * z, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // river from the falls to the south marsh
  const rp1 = worldToScreen(state, RIVER_X - 52, 210);
  const rp2 = worldToScreen(state, RIVER_X + 52, WORLD_H);
  const grad = ctx.createLinearGradient(rp1.x, 0, rp2.x, 0);
  grad.addColorStop(0, "#2b84a3"); grad.addColorStop(0.5, "#4db3c4"); grad.addColorStop(1, "#2b84a3");
  ctx.fillStyle = grad;
  ctx.fillRect(rp1.x, rp1.y, rp2.x - rp1.x, rp2.y - rp1.y);
  ctx.strokeStyle = "rgba(230,250,255,0.55)";
  for (let i = 0; i < 30; i++) {
    const y = 260 + ((i * 211 + state.time * 90) % 1600);
    const x = RIVER_X - 30 + ((i * 67) % 60);
    if (!visible(state, x, y, 30)) continue;
    const p = worldToScreen(state, x, y);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 26 * z); ctx.stroke();
  }
  // dirt roads
  for (const road of ROADS) {
    for (const [width, color] of [[46, "#b98d55"], [38, "#c9a06b"], [30, "#d6b27e"]]) {
      ctx.beginPath();
      road.forEach(([x, y], i) => {
        const p = worldToScreen(state, x, y);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = width * z;
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.setLineDash([4 * z, 16 * z]);
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      const p = worldToScreen(state, x, y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = "rgba(90,60,30,0.35)";
    ctx.lineWidth = 3 * z;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawBridges(ctx, state);
  // scatter detail
  for (const g of GRASS_TUFTS) {
    if (!visible(state, g.x, g.y, 24)) continue;
    const p = worldToScreen(state, g.x, g.y);
    ctx.strokeStyle = "rgba(40,110,50,0.65)"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4 * z, p.y - 9 * z * g.s);
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 4 * z, p.y - 11 * z * g.s);
    ctx.stroke();
  }
  const petal = ["#ffffff", "#ffd166", "#ef7aa5", "#b8a6e8"];
  for (const f of FLOWERS) {
    if (!visible(state, f.x, f.y, 20)) continue;
    const p = worldToScreen(state, f.x, f.y);
    ctx.fillStyle = petal[Math.floor(f.r * 4)];
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * z, 0, Math.PI * 2); ctx.fill();
  }
  for (const r of ROCKS) {
    if (!visible(state, r.x, r.y, 30)) continue;
    const p = worldToScreen(state, r.x, r.y);
    ctx.fillStyle = "#9aa3a8";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 13 * z * r.s, 9 * z * r.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c3ccd1";
    ctx.beginPath(); ctx.ellipse(p.x - 3 * z, p.y - 3 * z, 7 * z * r.s, 4.5 * z * r.s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // world edge vignette of hills
  ctx.fillStyle = "rgba(46,90,60,0.9)";
  const edge = worldToScreen(state, WORLD_W, 0);
  if (edge.x < VIEW_W) ctx.fillRect(edge.x, HORIZON_H, VIEW_W - edge.x, VIEW_H);
}

function drawBridges(ctx, state) {
  const z = state.cam.zoom;
  for (const b of BRIDGES) {
    const p = worldToScreen(state, b.x - b.w / 2, b.y - b.h / 2);
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(p.x, p.y, b.w * z, b.h * z);
    ctx.fillStyle = "#a8743f";
    for (let x = 6; x < b.w; x += 22) ctx.fillRect(p.x + x * z, p.y + 4 * z, 15 * z, (b.h - 8) * z);
    ctx.fillStyle = "#6e4525";
    ctx.fillRect(p.x, p.y, b.w * z, 9 * z);
    ctx.fillRect(p.x, p.y + (b.h - 9) * z, b.w * z, 9 * z);
    for (let x = 10; x < b.w; x += 34) {
      ctx.fillRect(p.x + x * z, p.y - 8 * z, 7 * z, 16 * z);
      ctx.fillRect(p.x + x * z, p.y + (b.h - 8) * z, 7 * z, 16 * z);
    }
  }
}

// Sky band with parallax mountains, sun and landmark silhouettes.
export function drawHorizon(ctx, state) {
  const t = state.sunT;
  const dusk = clamp((t - 0.68) / 0.32, 0, 1);
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_H + 30);
  sky.addColorStop(0, dusk > 0.6 ? "#3b4470" : dusk > 0.2 ? "#7d86b8" : "#6ec3e8");
  sky.addColorStop(0.65, dusk > 0.6 ? "#c65f4e" : dusk > 0.2 ? "#f2a56b" : "#bfe8f5");
  sky.addColorStop(1, dusk > 0.6 ? "#f59b5c" : "#fdf3c9");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_H + 26);
  // sun travelling west
  const sunX = lerp(170, 1110, t);
  const sunY = 88 - Math.sin(t * Math.PI) * 58;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 86);
  glow.addColorStop(0, "rgba(255,236,170,0.95)");
  glow.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
  ctx.fillStyle = dusk > 0.5 ? "#ffb35c" : "#fff3b0";
  ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();
  // drifting clouds
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 337 + state.time * (6 + i * 2) - state.cam.x * 0.05) % (VIEW_W + 260)) - 130;
    const cy = 22 + (i % 3) * 20;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 4, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // far mountains, two parallax layers
  for (const [par, base, amp, color] of [[0.06, 112, 74, "rgba(90,120,150,0.75)"], [0.12, 124, 56, "rgba(62,102,96,0.92)"]]) {
    ctx.beginPath();
    ctx.moveTo(0, HORIZON_H + 26);
    for (let sx = 0; sx <= VIEW_W; sx += 40) {
      const wx = sx + state.cam.x * par;
      const y = base - Math.abs(Math.sin(wx * 0.006)) * amp - Math.sin(wx * 0.021) * 9;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(VIEW_W, HORIZON_H + 26);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  // landmark silhouettes pull the eye: lighthouse west, windmill east
  const lhX = 150 - (state.cam.x - 470) * 0.045;
  // Anchored in the sky gap between compass (ends 790) and minimap (starts
  // 990) so the destination windmill silhouette is actually visible.
  const wmX = 892 - (state.cam.x - 1128) * 0.03;
  ctx.fillStyle = "#31424e";
  if (lhX > -40 && lhX < VIEW_W + 40) {
    ctx.fillRect(lhX - 7, 52, 14, 66);
    ctx.fillRect(lhX - 10, 42, 20, 12);
    if (dusk > 0.25) {
      const beam = ctx.createLinearGradient(lhX, 48, lhX + 330, 92);
      beam.addColorStop(0, "rgba(255,240,170,0.75)");
      beam.addColorStop(1, "rgba(255,240,170,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lhX, 44); ctx.lineTo(lhX + 340, 74); ctx.lineTo(lhX + 340, 118); ctx.lineTo(lhX, 54);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffe98a";
      ctx.beginPath(); ctx.arc(lhX, 48, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = "#31424e";
  if (wmX > -60 && wmX < VIEW_W + 60) {
    ctx.beginPath();
    ctx.moveTo(wmX - 17, 118); ctx.lineTo(wmX - 8, 56); ctx.lineTo(wmX + 8, 56); ctx.lineTo(wmX + 17, 118);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#31424e"; ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const a = state.time * 0.7 + (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(wmX, 54);
      ctx.lineTo(wmX + Math.cos(a) * 37, 54 + Math.sin(a) * 37); ctx.stroke();
    }
  }
  // soft seam into the world
  const seam = ctx.createLinearGradient(0, HORIZON_H - 8, 0, HORIZON_H + 34);
  seam.addColorStop(0, "rgba(62,102,96,0)");
  seam.addColorStop(1, "rgba(62,102,96,0)");
  ctx.fillStyle = seam;
  ctx.fillRect(0, HORIZON_H - 8, VIEW_W, 42);
}
