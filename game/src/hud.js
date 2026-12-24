// Heads-up display: task panel, compass, purse, stamina and overlays.
import { VIEW_W, VIEW_H, clamp, formatClock } from "./config.js";
import { currentQuest, objectivePoint } from "./quests.js";
import { isMuted } from "./audio.js";

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(32,48,58,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(244,185,66,0.75)"; ctx.lineWidth = 2;
  ctx.stroke();
}
function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}

export function drawHud(ctx, state) {
  const q = currentQuest(state);
  // task panel, top-left
  panel(ctx, 18, 16, 442, 122);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f4b942";
  ctx.font = "900 21px Georgia, serif";
  ctx.fillText(state.finished ? "★ DELIVERY CHAIN COMPLETE" : `TASK ${q ? q.title : ""}`, 38, 48);
  ctx.fillStyle = "#fff6df";
  ctx.font = "700 20px Georgia, serif";
  if (state.finished) wrapText(ctx, "Saltmere shines tonight. Free-roam the valley, hunt salt stars!", 38, 80, 404, 25, 2);
  else if (q) wrapText(ctx, q.objective, 38, 80, 404, 25, 2);
  const obj = objectivePoint(state);
  if (obj && !state.finished) {
    const metres = Math.round(Math.hypot(obj.x - state.player.x, obj.y - state.player.y) / 4);
    ctx.fillStyle = "#ffdf6b";
    ctx.font = "700 17px Georgia, serif";
    ctx.fillText(`Route → ${obj.name} · ${metres} m${state.carrying ? " · carrying parcel" : ""}`, 38, 126);
  }
  drawCompass(ctx, state);
  drawStatusBar(ctx, state);
  // controls hint, bottom-right
  panel(ctx, VIEW_W - 452, VIEW_H - 58, 434, 42, 0.78);
  ctx.fillStyle = "#fff6df";
  ctx.font = "600 15.5px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("WASD move · Shift sprint · E talk/cart · M map · Click waypoint", VIEW_W - 235, VIEW_H - 32);
  // toast
  if (state.toast && state.time < state.toastUntil) {
    ctx.font = "700 20px Georgia, serif";
    const w = Math.min(880, ctx.measureText(state.toast).width + 52);
    panel(ctx, (VIEW_W - w) / 2, 158, w, 46, 0.92);
    ctx.fillStyle = "#ffdf6b";
    ctx.textAlign = "center";
    ctx.fillText(state.toast, VIEW_W / 2, 188);
  }
  // dialog
  if (state.dialog && state.time < state.dialog.until) {
    // Shifted right of the status bar (ends x=448) so coins/stars stay readable.
    panel(ctx, 470, VIEW_H - 196, 700, 118, 0.94);
    ctx.fillStyle = "#f4b942";
    ctx.font = "900 20px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(state.dialog.name, 498, VIEW_H - 162);
    ctx.fillStyle = "#fff6df";
    ctx.font = "600 19px Georgia, serif";
    wrapText(ctx, state.dialog.text, 498, VIEW_H - 132, 644, 25, 3);
  }
  // interact prompt
  if (state.prompt) {
    ctx.font = "900 21px Georgia, serif";
    const w = ctx.measureText(state.prompt).width + 54;
    panel(ctx, (VIEW_W - w) / 2, VIEW_H - 268, w, 48, 0.94);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(state.prompt, VIEW_W / 2, VIEW_H - 237);
  }
}

function drawCompass(ctx, state) {
  const x = VIEW_W / 2 - 150, y = 14, w = 300, h = 40;
  panel(ctx, x, y, w, h, 0.82);
  const dirs = [["W", -Math.PI], ["NW", -Math.PI * 0.75], ["N", -Math.PI / 2], ["NE", -Math.PI * 0.25],
    ["E", 0], ["SE", Math.PI * 0.25], ["S", Math.PI / 2], ["SW", Math.PI * 0.75]];
  ctx.textAlign = "center";
  for (const [name, ang] of dirs) {
    let diff = ang - state.player.face;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    const px = clamp(VIEW_W / 2 + diff * 122, x + 22, x + w - 22);
    ctx.fillStyle = name.length === 1 ? "#ffdf6b" : "rgba(255,246,223,0.75)";
    ctx.font = name.length === 1 ? "900 19px Georgia, serif" : "700 14px Georgia, serif";
    ctx.fillText(name, px, y + 27);
  }
  ctx.fillStyle = "#e85447";
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2, y + h - 3); ctx.lineTo(VIEW_W / 2 - 7, y + h - 13); ctx.lineTo(VIEW_W / 2 + 7, y + h - 13);
  ctx.closePath(); ctx.fill();
}

function drawStatusBar(ctx, state) {
  const x = 18, y = VIEW_H - 104, w = 430, h = 86;
  panel(ctx, x, y, w, h);
  ctx.textAlign = "left";
  ctx.font = "900 21px Georgia, serif";
  ctx.fillStyle = "#f4b942";
  ctx.fillText(`◉ ${state.coins} coins`, x + 20, y + 34);
  ctx.fillStyle = "#ffdf6b";
  ctx.fillText(`★ ${state.shells}/12 salt stars`, x + 205, y + 34);
  ctx.fillStyle = "#fff6df";
  ctx.font = "700 16px Georgia, serif";
  const mode = state.player.mounted
    ? `♞ CART ${state.cart.onRoad ? "on road — fast!" : "off road"}`
    : state.player.sprinting ? "On foot · sprinting" : "On foot";
  const kmh = Math.round(state.player.speed * 0.09);
  ctx.fillText(`${mode} · ${kmh} km/h · ${formatClock(state.sunT)} ${isMuted() ? "· muted (U)" : ""}`, x + 20, y + 60);
  // stamina bar
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath(); ctx.roundRect(x + 20, y + 68, 390, 9, 5); ctx.fill();
  ctx.fillStyle = state.player.stamina > 25 ? "#7ac74f" : "#e85447";
  ctx.beginPath(); ctx.roundRect(x + 20, y + 68, 390 * clamp(state.player.stamina / 100, 0, 1), 9, 5); ctx.fill();
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(24,36,44,0.45)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 820, h = 500, x = (VIEW_W - w) / 2, y = 132;
  ctx.fillStyle = "rgba(255,246,223,0.97)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.fill();
  ctx.strokeStyle = "#b6503c"; ctx.lineWidth = 5; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#b6503c";
  ctx.font = "900 64px Georgia, serif";
  ctx.fillText("Saltmere Crossing", VIEW_W / 2, y + 92);
  ctx.fillStyle = "#20303a";
  ctx.font = "italic 700 24px Georgia, serif";
  ctx.fillText("An open-world courier ride — village, dock, windmill, ruins, lighthouse", VIEW_W / 2, y + 134);
  ctx.font = "600 21px Georgia, serif";
  const lines = [
    "Cross a living coastal valley on foot or by horse cart.",
    "Five deliveries carry you from morning to a dusk-lit lighthouse.",
    "",
    "WASD / Arrows — move        Shift — sprint (stamina)",
    "E — talk, collect, deliver, hitch the cart",
    "M / Tab — valley map        Click — set waypoint",
    "Mouse wheel — zoom          P — pause · U — mute · R — restart",
    "",
    "Follow the golden route, read the map, find 12 salt stars.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 190 + i * 33));
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(182,80,60,${pulse})`;
  ctx.font = "900 30px Georgia, serif";
  ctx.fillText("Press ENTER or click to start the crossing", VIEW_W / 2, y + h - 36);
}

export function drawPause(ctx) {
  ctx.fillStyle = "rgba(24,36,44,0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "#fff6df";
  ctx.textAlign = "center";
  ctx.font = "900 56px Georgia, serif";
  ctx.fillText("Paused", VIEW_W / 2, 360);
  ctx.font = "700 23px Georgia, serif";
  ctx.fillText("P / Esc — resume · R — restart the crossing · U — mute", VIEW_W / 2, 412);
}

export function drawFinish(ctx, state) {
  const w = 430, h = 292, x = VIEW_W - w - 24, y = 252;
  ctx.fillStyle = "rgba(255,246,223,0.96)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = "#f4b942"; ctx.lineWidth = 5; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#b6503c";
  ctx.font = "900 35px Georgia, serif";
  ctx.fillText("★ Crossing Complete ★", x + w / 2, y + 62);
  ctx.fillStyle = "#20303a";
  ctx.font = "700 21px Georgia, serif";
  const mins = Math.floor(state.finishTime / 60);
  const secs = Math.round(state.finishTime % 60);
  const rows = [
    `Time on the road:  ${mins}m ${String(secs).padStart(2, "0")}s`,
    `Distance crossed:  ${(state.distance / 4000).toFixed(2)} km`,
    `Coins earned:  ${state.coins}   ·   Salt stars:  ${state.shells}/12`,
    `Landmarks visited:  ${state.discovered.size}/9`,
    "",
    "The lens is lit. Saltmere shines tonight —",
    "keep exploring, or press R to ride again.",
  ];
  rows.forEach((row, i) => ctx.fillText(row, x + w / 2, y + 108 + i * 29));
}
