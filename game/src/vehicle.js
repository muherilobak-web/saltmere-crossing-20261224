// The horse cart: hitch up with E, fast on roads, gentle across the fields.
import { CART_ROAD_SPEED, CART_FIELD_SPEED, clamp } from "./config.js";
import { onRoad } from "./world-data.js";
import { moveVector } from "./input.js";
import { tryMove } from "./player.js";
import { hoofbeat, cartCreak } from "./audio.js";

export function updateCart(state, dt) {
  const p = state.player;
  const cart = state.cart;
  if (!p.mounted) {
    cart.speed *= Math.max(0, 1 - 6 * dt);
    return;
  }
  const mv = moveVector();
  const road = onRoad(cart.x, cart.y);
  const top = road ? CART_ROAD_SPEED : CART_FIELD_SPEED;
  cart.onRoad = road;
  if (mv.x || mv.y) {
    const want = Math.atan2(mv.y, mv.x);
    let diff = want - cart.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    cart.angle += clamp(diff, -2.6 * dt, 2.6 * dt);
    cart.speed += (top - cart.speed) * Math.min(1, 1.7 * dt);
  } else {
    cart.speed += (0 - cart.speed) * Math.min(1, 2.4 * dt);
  }
  const vx = Math.cos(cart.angle) * cart.speed;
  const vy = Math.sin(cart.angle) * cart.speed;
  const bx = cart.x, by = cart.y;
  cart.vx = vx; cart.vy = vy;
  tryMove(cart, vx * dt, vy * dt, 26);
  const moved = Math.hypot(cart.x - bx, cart.y - by);
  state.distance += moved;
  if (moved < Math.abs(cart.speed) * dt * 0.35 && cart.speed > 60) cart.speed *= 0.55;
  p.x = cart.x - Math.cos(cart.angle) * 6;
  p.y = cart.y - Math.sin(cart.angle) * 6;
  p.face = cart.angle;
  p.speed = cart.speed;
  p.stamina = clamp(p.stamina + 12 * dt, 0, 100);
  cart.wheel += (cart.speed * dt) / 17;
  cart.gallop += dt * (2 + cart.speed / 46);
  cart.hoofTimer -= dt;
  if (cart.speed > 70 && cart.hoofTimer <= 0) {
    cart.hoofTimer = clamp(120 / cart.speed, 0.24, 0.6);
    hoofbeat();
    for (let i = 0; i < 3; i++)
      state.particles.push({
        x: cart.x - Math.cos(cart.angle) * (34 + i * 9) + (Math.random() - 0.5) * 16,
        y: cart.y - Math.sin(cart.angle) * 34 + 16 + (Math.random() - 0.5) * 10,
        vx: -vx * 0.16, vy: -22 - Math.random() * 16,
        life: 0.8, max: 0.8, size: 7 + Math.random() * 6,
        color: road ? "rgba(216,190,145,0.6)" : "rgba(150,190,110,0.55)",
      });
  }
}

export function toggleCart(state) {
  const p = state.player;
  const cart = state.cart;
  if (p.mounted) {
    p.mounted = false;
    p.x = cart.x + Math.cos(cart.angle + Math.PI / 2) * 52;
    p.y = cart.y + Math.sin(cart.angle + Math.PI / 2) * 52;
    p.vx = 0; p.vy = 0;
    cartCreak();
    return "You unhitch and step down from the cart.";
  }
  if (Math.hypot(p.x - cart.x, p.y - cart.y) < 96) {
    p.mounted = true;
    cartCreak();
    return "Hitched up! The cart flies on dirt roads — steer with WASD.";
  }
  return null;
}

export function drawCart(ctx, x, y, angle, wheel, gallop, scale, carrying) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(30,50,40,0.3)";
  ctx.beginPath(); ctx.ellipse(0, 24 * scale, 62 * scale, 13 * scale, 0, 0, Math.PI * 2); ctx.fill();
  const flip = Math.cos(angle) < 0 ? -1 : 1;
  ctx.scale(flip * scale, scale);
  const tilt = Math.sin(angle) * 0.16;
  ctx.rotate(tilt * flip);
  // cart bed and rails
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(-52, -16, 62, 30);
  ctx.fillStyle = "#a8743f";
  ctx.fillRect(-52, -16, 62, 8);
  for (let i = 0; i < 5; i++) ctx.fillRect(-48 + i * 13, -16, 4, 30);
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 3;
  ctx.strokeRect(-52, -16, 62, 30);
  if (carrying) {
    ctx.fillStyle = "#c98d4b";
    ctx.fillRect(-40, -30, 26, 20);
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2;
    ctx.strokeRect(-40, -30, 26, 20);
    ctx.beginPath(); ctx.moveTo(-40, -20); ctx.lineTo(-14, -20); ctx.stroke();
  }
  // hay bale
  ctx.fillStyle = "#e8c96a";
  ctx.beginPath(); ctx.arc(-2, -8, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c9a44f"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-2, -8, 6, 0, Math.PI * 2); ctx.stroke();
  // wheels with spokes
  for (const wx of [-38, 2]) {
    ctx.save();
    ctx.translate(wx, 18);
    ctx.fillStyle = "#5e3d20";
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d6b27e"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = wheel + (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.stroke();
    }
    ctx.fillStyle = "#f4b942";
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // shafts to the horse
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(46, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 10); ctx.lineTo(46, 8); ctx.stroke();
  // horse: body, neck, head, mane, tail, galloping legs
  const legA = Math.sin(gallop) * 13;
  const legB = Math.sin(gallop + Math.PI) * 13;
  ctx.strokeStyle = "#7a4a2b"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(52, 8); ctx.lineTo(52 + legA, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(58, 8); ctx.lineTo(58 + legB, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(84, 8); ctx.lineTo(84 + legB, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(90, 8); ctx.lineTo(90 + legA, 30); ctx.stroke();
  ctx.fillStyle = "#96603a";
  ctx.beginPath(); ctx.ellipse(70, -4, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(88, -14); ctx.quadraticCurveTo(104, -30, 112, -34);
  ctx.lineTo(126, -24); ctx.quadraticCurveTo(112, -12, 98, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#4a2e18";
  ctx.beginPath();
  ctx.moveTo(90, -16); ctx.quadraticCurveTo(102, -34, 110, -38);
  ctx.quadraticCurveTo(104, -22, 96, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(42, -12); ctx.quadraticCurveTo(28, 2, 34, 24);
  ctx.quadraticCurveTo(42, 8, 48, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#20303a";
  ctx.beginPath(); ctx.arc(114, -28, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b6503c";
  ctx.fillRect(58, -18, 24, 9);
  ctx.restore();
}
