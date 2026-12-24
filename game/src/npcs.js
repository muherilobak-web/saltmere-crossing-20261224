// Villagers who wander their home patch and share route wisdom.
import { WANDERERS, QUESTS } from "./world-data.js";

export function makeNpcs() {
  return WANDERERS.map((w, i) => ({
    ...w, tx: w.x, ty: w.y, wait: i * 1.3, face: i, walkPhase: i * 2, speed: 0,
  }));
}
export function updateNpcs(state, dt) {
  for (const n of state.npcs) {
    const dx = n.tx - n.x, dy = n.ty - n.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      n.speed = 0;
      n.wait -= dt;
      if (n.wait <= 0) {
        n.wait = 2 + Math.random() * 4;
        n.tx = n.home[0] + (Math.random() - 0.5) * 260;
        n.ty = n.home[1] + (Math.random() - 0.5) * 200;
      }
    } else {
      n.speed = 52;
      n.face = Math.atan2(dy, dx);
      n.x += (dx / d) * n.speed * dt;
      n.y += (dy / d) * n.speed * dt;
      n.walkPhase += dt * 7;
    }
  }
}
export function nearestWanderer(state) {
  let best = null, bestD = 84;
  for (const n of state.npcs) {
    const d = Math.hypot(state.player.x - n.x, state.player.y - n.y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}
export function drawPerson(ctx, x, y, face, walkPhase, color, scale, label) {
  const bob = Math.abs(Math.sin(walkPhase)) * 2.4 * scale;
  const swing = Math.sin(walkPhase) * 6.5 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(30,50,40,0.26)";
  ctx.beginPath(); ctx.ellipse(0, 13 * scale, 12 * scale, 4.6 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -bob);
  ctx.scale((Math.cos(face) < 0 ? -1 : 1) * scale, scale);
  ctx.strokeStyle = "#4a4038"; ctx.lineWidth = 5.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(swing, 13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-swing, 13); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-8, 5); ctx.quadraticCurveTo(-9, -12, 0, -14);
  ctx.quadraticCurveTo(9, -12, 8, 5); ctx.quadraticCurveTo(0, 8, -8, 5);
  ctx.fill();
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(0, -20, 7.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3a2e24";
  ctx.beginPath(); ctx.arc(-0.5, -23, 7.2, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.restore();
  if (label) {
    ctx.font = `700 ${Math.round(13 * scale)}px Georgia, serif`;
    ctx.textAlign = "center";
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = "rgba(32,48,58,0.78)";
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 52 * scale, w, 20 * scale, 9 * scale); ctx.fill();
    ctx.fillStyle = "#fff6df";
    ctx.fillText(label, x, y - 52 * scale + 14.5 * scale);
  }
}
// Quest givers stand at their landmark with a golden marker overhead.
export function drawQuestGivers(ctx, state, toScreen) {
  QUESTS.forEach((q, i) => {
    const p = toScreen(q.npcX, q.npcY);
    if (p.x < -80 || p.x > 1360 || p.y < 40 || p.y > 880) return;
    const active = i === state.questStage;
    const colors = ["#b6503c", "#2b6f8e", "#c97b2d", "#6a5aa0", "#d9a441"];
    drawPerson(ctx, p.x, p.y, Math.PI / 2 + Math.sin(state.time * 0.8 + i) * 0.5,
      state.time * 2 + i, colors[i], state.cam.zoom, active ? q.npc : null);
    if (active && !state.finished) {
      const bob = Math.sin(state.time * 3.2) * 5;
      ctx.fillStyle = "#f4b942";
      ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 78 * state.cam.zoom + bob);
      ctx.lineTo(p.x - 11, p.y - 98 * state.cam.zoom + bob);
      ctx.lineTo(p.x + 11, p.y - 98 * state.cam.zoom + bob);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#20303a";
      ctx.font = "900 17px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("!", p.x, p.y - 82 * state.cam.zoom + bob);
    }
  });
}
