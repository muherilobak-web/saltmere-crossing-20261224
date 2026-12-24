// The courier: weighted walking, sprint stamina and collision with the valley.
import { PLAYER_SPEED, SPRINT_SPEED, WORLD_W, WORLD_H, clamp } from "./config.js";
import { isWater, BUILDINGS, PINES, OAKS, landmarkById } from "./world-data.js";
import { moveVector, sprintHeld } from "./input.js";
import { footstep } from "./audio.js";
import { onRoad } from "./world-data.js";

const STRUCTURE_R = { lighthouse: 44, windmill: 46, ruins: 58 };

export function isBlocked(x, y, radius) {
  if (x < 60 || y < 150 || x > WORLD_W - 40 || y > WORLD_H - 40) return true;
  if (isWater(x, y)) return true;
  for (const b of BUILDINGS)
    if (Math.abs(x - b.x) < b.w / 2 + radius && Math.abs(y - b.y) < b.h / 2 + radius - 8) return true;
  for (const id of Object.keys(STRUCTURE_R)) {
    const l = landmarkById(id);
    if (Math.hypot(x - l.x, y - l.y) < STRUCTURE_R[id] + radius) return true;
  }
  for (const t of PINES) if (Math.abs(x - t.x) < 15 && Math.abs(y - t.y) < 15) return true;
  for (const t of OAKS) if (Math.abs(x - t.x) < 16 && Math.abs(y - t.y) < 16) return true;
  return false;
}

export function tryMove(body, dx, dy, radius) {
  if (!isBlocked(body.x + dx, body.y, radius)) body.x += dx;
  else body.vx = 0;
  if (!isBlocked(body.x, body.y + dy, radius)) body.y += dy;
  else body.vy = 0;
}

export function updatePlayer(state, dt) {
  const p = state.player;
  if (p.mounted) return;
  const mv = moveVector();
  const wantSprint = sprintHeld() && (mv.x || mv.y) && p.stamina > 2;
  const top = wantSprint ? SPRINT_SPEED : PLAYER_SPEED;
  p.sprinting = wantSprint;
  p.stamina = clamp(p.stamina + (wantSprint ? -26 : 17) * dt, 0, 100);
  const accel = 9;
  p.vx += (mv.x * top - p.vx) * Math.min(1, accel * dt);
  p.vy += (mv.y * top - p.vy) * Math.min(1, accel * dt);
  const beforeX = p.x, beforeY = p.y;
  tryMove(p, p.vx * dt, p.vy * dt, 13);
  const moved = Math.hypot(p.x - beforeX, p.y - beforeY);
  state.distance += moved;
  p.speed = dt > 0 ? moved / dt : 0;
  if (p.speed > 24) {
    p.face = Math.atan2(p.vy, p.vx);
    p.walkPhase += dt * (wantSprint ? 13 : 9);
    p.stepTimer -= dt;
    if (p.stepTimer <= 0) {
      p.stepTimer = wantSprint ? 0.27 : 0.38;
      footstep(onRoad(p.x, p.y));
      state.particles.push({
        x: p.x - Math.cos(p.face) * 10, y: p.y + 12, vx: -p.vx * 0.12, vy: -14,
        life: 0.55, max: 0.55, size: 5, color: "rgba(210,190,150,0.55)",
      });
    }
  } else {
    p.walkPhase *= 0.8;
  }
}

export function drawCourier(ctx, x, y, face, walkPhase, scale, carrying) {
  const bob = Math.abs(Math.sin(walkPhase)) * 3 * scale;
  const legSwing = Math.sin(walkPhase) * 8 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(30,50,40,0.28)";
  ctx.beginPath(); ctx.ellipse(0, 15 * scale, 15 * scale, 5.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -bob);
  const flip = Math.cos(face) < 0 ? -1 : 1;
  ctx.scale(flip * scale, scale);
  // legs and boots
  ctx.strokeStyle = "#4a3a5e"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(legSwing, 15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-legSwing, 15); ctx.stroke();
  // teal courier coat with gold trim
  ctx.fillStyle = "#1f7a7d";
  ctx.beginPath();
  ctx.moveTo(-9, 6); ctx.quadraticCurveTo(-11, -14, 0, -16);
  ctx.quadraticCurveTo(11, -14, 9, 6); ctx.quadraticCurveTo(0, 10, -9, 6);
  ctx.fill();
  ctx.strokeStyle = "#f4b942"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 6); ctx.stroke();
  // arms
  ctx.strokeStyle = "#1f7a7d"; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-7, -10); ctx.lineTo(-12, 2 - legSwing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -10); ctx.lineTo(12, 2 + legSwing * 0.5); ctx.stroke();
  // parcel on the back
  if (carrying) {
    ctx.fillStyle = "#c98d4b";
    ctx.fillRect(-14, -18, 13, 13);
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 1.8;
    ctx.strokeRect(-14, -18, 13, 13);
    ctx.beginPath(); ctx.moveTo(-14, -11.5); ctx.lineTo(-1, -11.5); ctx.stroke();
  }
  // head, hair and courier cap
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(0, -23, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4226";
  ctx.beginPath(); ctx.arc(-1, -26, 8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = "#b6503c";
  ctx.beginPath(); ctx.ellipse(1, -29, 9.5, 4.6, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(4, -30, 10, 3);
  ctx.fillStyle = "#20303a";
  ctx.beginPath(); ctx.arc(4.5, -23, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
